// Opens a page of the live site and sees the change working there, before a session says it is live
// (the owner, 2026-12-03: «cuando dices "no abrí el juego publicado" … ¿por qué no puedes hacerlo?»;
// the rule since 2026-11-09: never say a change is live until it was opened and seen working).
// A merged PR is not live yet (publish.yml tests again first), and a file on the server is not a page
// that works: this waits for the release that holds the PR, then opens the page in the e2e browser with
// its own lab key (`e2e-live`, D-629: a lab game opens), runs a check and takes a screenshot.
//
//   node tools/agents/live-look.mjs <path> [--pr <n>] [--text "<words>" | --until "<js>"] [--do "<js>"] [--shot <name>]
//                                          [--width 390] [--height <px>] [--wait <minutes>] [--within <seconds>]
//
//   <path>     the page, from the site's root: /drift/, /?splash=x …
//   --pr n     first wait (up to --wait minutes, default 25) until the live site's release holds PR n's merge
//   --text     the words that show the change, waited for in the page's text (the plain way to give --until)
//   --until    a page expression that must turn true within --within seconds (default 20; the page has loaded); with --pr
//              the release already proves the code is there: never re-fetch a file here, only what the player sees
//              a page without its own release mark (a bridge that only redirects) is compared by the home page's
//   --within   how long --until may take, s (default 20): a sequence that plays before what shows the change, as a
//              launch splash's last screen (~25 s), needs more; 20 s cut Fotón's splash short on 2026-12-12
//   --do       a page expression run after it (awaited), its value printed: drive to where the change shows
//   --shot     the screenshot's name: /tmp/live-look/<name>.png (default: the path's)
//   --height   the window's height, px (default: a phone upright, 2.16 × the width); `--width 844 --height 390`
//              sees a page sideways (a landscape layout is seen live as the upright one is)
//
// A page behind a sign-in (the owner's /panel/) is seen with its own seeded data, which runs the live code:
//   --until '!!window.__panel' --do "<a SEED_PANEL step of tools/e2e/paths.mjs, then read the change>"
//
// Prints `✓ live: <url> …` and exits 0, or `✗ …` and exits 1. Look at the screenshot before saying so.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { launch, sleep } from '../e2e/cdp.mjs';

export const SITE = 'https://juegosdesalon.cl';

/** The arguments: the path and the options (`--x value`). */
export function parse(argv) {
  const o = { path: null, pr: null, until: "document.readyState === 'complete'", do: null, shot: null, width: 390, height: null, wait: 25, within: 20 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2), v = argv[++i]; o[k] = ['pr', 'width', 'height', 'wait', 'within'].includes(k) ? Number(v) : v; } else o.path = a;
  }
  if (o.path && !o.path.startsWith('/')) o.path = '/' + o.path;
  // --text: the plain words that show the change, waited for in the page's text. --until is JavaScript,
  // and words passed to it never turned true (Espejos 2026-12-08, the panel's Timeline 2026-12-11)
  // Whatever the case: innerText gives a title as it is drawn, in capitals («LA NOCHE DE HOY», Farolitos 2026-12-28)
  if (o.text) o.until = `document.body.innerText.toLowerCase().includes(${JSON.stringify(o.text.toLowerCase())})`;
  delete o.text;
  return o;
}

/** The commit a page's `<meta name="release" content="X.Y.Z-<sha7>">` names, or null. */
export const releaseSha = html => html.match(/<meta name="release" content="[^"]*-([0-9a-f]{7,40})"/)?.[1] || null;

const git = (...a) => { try { return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (_) { return null; } };

/**
 * The release a page shows: its own mark, or, for a page without one (a bridge that only redirects, as
 * /labs/mirrors/ after Fotón's rename: live-look waited 25 minutes in silence on it, 2026-12-08), the home
 * page's, which is published with it.
 */
export const releaseOf = (pageHtml, homeHtml = '') => releaseSha(pageHtml) || releaseSha(homeHtml);
const fresh = u => fetch(`${u}${u.includes('?') ? '&' : '?'}fresh=${Date.now()}`, { cache: 'no-store' }).then(r => r.text()).catch(() => '');

/** Whether the live site's release holds `merge` (the commit itself or one after it on main). */
async function holds(url, merge) {
  const html = await fresh(url);
  const live = releaseOf(html, releaseSha(html) ? '' : await fresh(`${SITE}/`));
  if (!live) return { ok: false, live };
  if (merge.startsWith(live) || live.startsWith(merge.slice(0, live.length))) return { ok: true, live };
  git('fetch', '-q', 'origin', 'main');
  return { ok: git('merge-base', '--is-ancestor', merge, live) !== null, live };
}

async function main() {
  const o = parse(process.argv.slice(2));
  if (!o.path) { console.error('usage: node tools/agents/live-look.mjs <path> [--pr <n>] [--text "<words>" | --until "<js>"] [--do "<js>"] [--shot <name>]'); process.exit(2); }
  const url = SITE + o.path;
  if (o.pr) {
    const merge = (() => { try { return JSON.parse(execFileSync('gh', ['pr', 'view', String(o.pr), '--json', 'mergeCommit', '-q', '.mergeCommit'], { encoding: 'utf8' }) || 'null')?.oid; } catch (_) { return null; } })();
    if (!merge) { console.log(`✗ #${o.pr} is not merged: nothing of it can be live`); process.exit(1); }
    const end = Date.now() + o.wait * 60000;
    for (;;) {
      const h = await holds(url, merge);
      if (h.ok) { console.error(`live-look: the site's release ${h.live} holds #${o.pr}`); break; }
      if (Date.now() > end) { console.log(`✗ after ${o.wait} min the site still shows ${h.live || 'no release'}, without #${o.pr} (publish.yml may have failed)`); process.exit(1); }
      // never a silent wait: say once what it waits for
      if (!o.said) { o.said = true; console.error(`live-look: waiting for the release that holds #${o.pr} (the site shows ${h.live || 'no release mark'}); up to ${o.wait} min`); }
      await sleep(30000);
    }
  }
  const out = '/tmp/live-look';
  mkdirSync(out, { recursive: true });
  // (SITE is the live site: launch() puts the browser's lab key in, so a lab page opens)
  process.env.SITE = SITE;
  const b = await launch({ port: 0, dir: `${out}/profile`, out, width: o.width, height: o.height || Math.round(o.width * 2.16) });
  let ok = false, said = '';
  try {
    await b.go(url);
    ok = await b.until(o.until, o.within * 1000);
    // --until given a text instead of a page expression never turns true and never says why (Espejos, 2026-12-08)
    if (!ok) {
      const why = await b.evaluate(`(() => { try { new Function('return (' + ${JSON.stringify(o.until)} + ')')(); return ''; } catch (e) { return /^(Syntax|Reference)Error$/.test(e.name) ? e.name + ': ' + e.message : ''; } })()`).catch(() => '');
      if (why) console.log(`✗ --until is a page expression (JavaScript), not a text to find: ${why}. For words, use --text "…"`);
    }
    if (ok && o.do) said = JSON.stringify(await b.evaluate(o.do));
    // (a page that loads but throws is not a page that works: its console errors fail the look)
    const errs = b.errors || [];
    if (errs.length) { ok = false; console.log(`✗ console errors on the page: ${errs[0].slice(0, 200)}`); }
    const name = o.shot || o.path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home';
    await b.shot(name);
    console.log(`${ok ? '✓ live' : '✗ not seen'}: ${url} — ${o.until}${said ? ` — ${said}` : ''} — shot ${out}/${name}.png`);
  } finally { await b.close(); }
  process.exit(ok ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
