// Minimal helper to drive headless Chrome over CDP, with no dependencies.
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { measureSpacing, lacksSpacing, MIN_SPACING } from './spacing-common.mjs';
import { measureOverlap } from './spacing-common.mjs';
import { measureMargins } from './margins-common.mjs';
import { isFolder as isFolder } from './output.mjs';
import { checkSiteOnce } from './same-tree.mjs';
import { slim } from './chrome-profile.mjs';
// CHROME: another path to the browser (Linux, a cloud session)
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
import { snapshot, held } from '../agents/flags-snapshot.mjs';
import { database, liveSite, pageShim, toEmulator, FLAGS_URLS, PROD_HOST } from './db.mjs';
// The snapshot of Firebase (D-578), then the flags the tests hold at a state of their own (flags-held.json).
// The README's screenshots (README_SHOTS) show what a player sees instead: only what is on for all is on, and
// nothing held off or in the lab, which localhost would show with its lab key. Held states had kept the README's
// cover on the old home page for a month after home-carousels and profile were launched (2026-12-29).
export const playerView = (snap, hold) => Object.fromEntries(Object.keys({ ...hold, ...snap }).sort()
  .map(id => [id, { state: snap[id]?.state === 'all' ? 'all' : 'off' }]));
const SNAPSHOT = process.env.README_SHOTS ? playerView(snapshot(), held()) : { ...snapshot(), ...held() };
export const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * Chrome's ports are chosen by the system (D-213): nobody picks them by hand. Chrome opens with
 * `--remote-debugging-port=0`, takes a free one and writes it to `<dir>/DevToolsActivePort`, which
 * `launch` reads. No race between sessions: Chrome itself reserves the port, not a probe beforehand.
 * The `port` each script passes is only the name of its Chrome and is no longer used.
 *
 * With CDP_PORT, as before (D-135): the first distinct port a script asks for becomes CDP_PORT,
 * the second CDP_PORT + 1, and so on; asking for the same port again gives the same one. It is
 * read at launch, so a script can set it first (`look.mjs --cdp`). PUERTO_CDP, its old name,
 * still works (D-316).
 */
const assigned = new Map();
const fixedPort = port => {
  const base = Number(process.env.CDP_PORT || process.env.PUERTO_CDP) || 0;
  if (!base) return 0;
  if (!assigned.has(port)) assigned.set(port, base + assigned.size);
  return assigned.get(port);
};

/**
 * Each Chrome dies with its script, however it ends (fine, with an error, with Ctrl-C or with a
 * `kill`): so no zombie Chromes are left and nobody needs `pkill`. Only a SIGKILL to the script
 * skips this; then the Chrome is found by its profile (README).
 */
const alive = new Set();
/**
 * And each profile is slimmed when its Chrome closes (D-636): the components Chrome downloads into
 * it and the page caches, 100 to 200 MB a run that nothing read again, filled the Mac mini's disk.
 * The stored data stays (chrome-profile.mjs). E2E_KEEP_PROFILE=1 leaves a profile whole, to look inside it.
 */
const profiles = new Map();
const slimProfile = chrome => {
  const p = profiles.get(chrome);
  profiles.delete(chrome);
  // A script that closes a phone and opens it again with the same profile: the new Chrome is using it
  const reopened = p && [...profiles.values()].some(q => q.dir === p.dir);
  if (p && !reopened && !process.env.E2E_KEEP_PROFILE) slim(p.dir, p.out);
};
const killAll = () => {
  for (const c of alive) { try { c.kill('SIGKILL'); } catch (_) {} }
  alive.clear();
  for (const c of [...profiles.keys()]) slimProfile(c);
};
process.on('exit', killAll);
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
  process.on(signal, () => { killAll(); process.exit(code); });
}
process.on('uncaughtException', e => { console.error(e); killAll(); process.exit(1); });
process.on('unhandledRejection', e => { console.error(e); killAll(); process.exit(1); });

/** The port Chrome wrote in its profile, or 0 while it hasn't written it. */
const writtenPort = dir => {
  try { const n = Number(readFileSync(`${dir}/DevToolsActivePort`, 'utf8').split('\n')[0]); return n > 0 ? n : 0; } catch { return 0; }
};

/**
 * The day an e2e page lives on (D-589): pages whose content follows today (the home page's ✨ New
 * games and their order, /today/, a `?today` link, the seasons, /records/, La Copa's create screen) are
 * opened on this day, so a script passes or fails the same whatever day CI runs. A Wednesday in the
 * middle of a month, outside every season, with three games carrying ✨ New (the busiest home rows).
 * Moved only on purpose, in a PR of its own; never set from the real date.
 */
export const E2E_DAY = '2026-11-18';

/**
 * Page code that moves the clock to noon (local time) of `at` ('YYYY-MM-DD', or a time in ms) and
 * keeps it running from there, from each new document on: `Date()`, `new Date()` and `Date.now()`.
 * A script's own clock installed after it (daily.mjs, landing-fold.mjs) moves it again from there.
 */
/** The live-site browser's lab key, when SITE is not this machine and the key file exists; else null. */
export function liveLabKey(site = process.env.SITE, file = `${process.env.HOME}/.config/juegos-de-salon/lab-key`) {
  if (!site || /^https?:\/\/(localhost|127\.0\.0\.1)/.test(site)) return null;
  try { return readFileSync(file, 'utf8').trim() || null; } catch (_) { return null; }
}

export function clockAt(at = E2E_DAY) {
  const t = typeof at === 'number' ? String(at) : (() => {
    const [y, m, d] = String(at).split('-').map(Number);
    if (!y || !m || !d) throw new Error(`clockAt: "${at}" is not YYYY-MM-DD`);
    return `new R(${y}, ${m - 1}, ${d}, 12, 0, 0).getTime()`;
  })();
  return `(()=>{ const R = Date, off = ${t} - R.now();
  class D extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + off); } static now() { return R.now() + off; } }
  globalThis.Date = new Proxy(D, { apply: () => new D().toString() }); })()`;
}

/** How a page's own Content Security Policy refusal reads among its errors. */
const CSP_REFUSED = 'The Content Security Policy refused:';

/**
 * `clock`: true for E2E_DAY, a 'YYYY-MM-DD' or a time in ms, to pin every page's clock there
 * (clockAt); a script that opens a page that follows today must pass it (real-date.test.mjs).
 */
export async function launch({ port: requested, dir, out, width = 390, height = 844, clock = null, ownSite = false }) {
  // A profile in `undefined/p` or `--part/p` stayed inside the worktree and blocked its cleanup (D-315)
  for (const [k, v] of [['dir', dir], ['out', out]]) if (v != null && !isFolder(String(v))) throw new Error(`launch: ${k} = "${v}" is not an output folder (use output() from tools/e2e/output.mjs)`);
  // A SITE on this machine must serve this tree, not a leftover server from another worktree. `ownSite`: a
  // tool that never opens SITE (it serves its own copy or opens a file: og.mjs, icons.mjs, weekly.mjs) skips
  // it; on 2026-12-08 og.mjs images stopped because nothing served the 8765 it never uses
  if (!ownSite) await checkSiteOnce();
  const fixed = fixedPort(requested);
  mkdirSync(dir, { recursive: true });
  // The one from an earlier run with the same profile would name a port that is gone
  rmSync(`${dir}/DevToolsActivePort`, { force: true });
  // Files cached by an earlier run with the same profile (the HTTP cache, compiled scripts, the service
  // worker's copies) would serve the page as it was then, not this tree: a script reused on another branch
  // failed on a cover it did not have (2026-12-02). Stored data (localStorage) is kept.
  for (const d of ['Cache', 'Code Cache', 'Service Worker']) rmSync(`${dir}/Default/${d}`, { recursive: true, force: true });
  // The browser in Spanish, like a player in Chile: with the flag browser-lang on, a first visit follows
  // navigator.languages (D-536); `--accept-lang` sets it from the first page, `--lang` does not on Linux
  // WebGL on a machine with no GPU (the GitHub runner): Chrome no longer falls back to its software renderer by
  // itself, so the 3D dice (dado3d.js) showed a flat icon and labs/welcome.mjs's roll failed on CI only (#2356).
  // With a GPU (the Mac mini) the flag changes nothing
  const chrome = spawn(CHROME, ['--headless=new', '--enable-unsafe-swiftshader', '--accept-lang=es-CL,es', `--remote-debugging-port=${fixed}`, `--window-size=${width},${height + 60}`, '--hide-scrollbars', '--no-first-run', `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
  alive.add(chrome);
  profiles.set(chrome, { dir, out });
  let exited = false;
  chrome.on('exit', () => { exited = true; alive.delete(chrome); slimProfile(chrome); });
  let port = fixed;
  let targets;
  // Up to 60 s: the first Chrome on a freshly booted machine (a GitHub runner, D-193) takes more
  // than 20 to open its port, and waiting longer costs nothing when it opens fast
  for (let i = 0; i < 120 && !exited; i++) {
    if (!port) port = writtenPort(dir);
    if (port) { try { targets = await (await fetch(`http://localhost:${port}/json`)).json(); break; } catch {} }
    await sleep(500);
  }
  if (!targets) {
    try { chrome.kill('SIGKILL'); } catch (_) {}
    throw new Error(exited
      ? `Chrome closed while opening (CHROME=${CHROME}). Is another Chrome still using the profile ${dir}?`
      : `Chrome didn't open ${port ? `port ${port}` : 'its port'} in 60 s (CHROME=${CHROME})`);
  }
  // The tests' own Realtime Database (D-631), or null for production (db.mjs). A check of the live site keeps
  // production: its requests went to the emulator too, so the live Derrape board read empty (2026-12-06)
  const db = liveSite() ? null : await database();
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  const flagOverrides = {};
  let id = 0; const pending = new Map(); const errors = []; const logs = [];
  let loads = 0; const onLoad = new Set(); // Page.loadEventFired: how many so far, and who waits for the next one
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.method === 'Page.loadEventFired') { loads++; for (const r of onLoad) r(); onLoad.clear(); }
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    // The flags the page asks Firebase for come from the snapshot (D-578), plus what the script set
    if (m.method === 'Fetch.requestPaused') {
      const url = new URL(m.params.request.url);
      if (url.pathname === '/flags.json') {
        const serve = base => send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }], body: Buffer.from(JSON.stringify({ ...base, ...flagOverrides })).toString('base64') });
        // Against the live site the page sees production's flags (plus what the script set), never the
        // tests' snapshot and held states: live-look.mjs reported Derrape's lab gauge missing on the live
        // site because flags-held.json holds it off (#2211, 2026-12-07), and a making-of shot showed the
        // old home page the same way (2026-12-03)
        if (liveSite()) fetch(url.href, { cache: 'no-store' }).then(r => r.json()).then(v => serve(v || {})).catch(() => send('Fetch.continueRequest', { requestId: m.params.requestId }));
        else serve(SNAPSHOT);
      } else {
        // With the tests' own database (D-631), what the page script cannot see (the SDK's long-polling
        // <script> tags) goes to the emulator here, never to production
        send('Fetch.continueRequest', { requestId: m.params.requestId, url: toEmulator(url.href, db) }).then(r => {
          if (!r.error) return;
          logs.push(`e2e: cut a request to the production Firebase (D-631): ${url.origin}${url.pathname}`);
          send('Fetch.failRequest', { requestId: m.params.requestId, errorReason: 'BlockedByClient' });
        });
      }
    }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) {
      const said = m.params.args.map(a => a.value ?? a.description).join(' ');
      (said.startsWith(CSP_REFUSED) ? errors : logs).push(said);
    }
  };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  // A page lists its first 250 downloads and drops the rest, so a script that reads them (getEntriesByType('resource')) saw
  // none of the late ones once a page passed 250: La Copa's, with Doblete's files (cup/tournament.mjs, 2026-12-25)
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'performance.setResourceTimingBufferSize(5000);' });
  // On the live site the lab opens only with a key (D-395): the browser's own key, `e2e-live`, kept off
  // git in ~/.config/juegos-de-salon/lab-key (D-281), so a session sees a lab game working before saying it is live
  // What the page's Content Security Policy refuses is an error of the page (tools/release/csp.py; GitHub serves the site with it)
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('securitypolicyviolation', e => console.error(${JSON.stringify(CSP_REFUSED)}, e.effectiveDirective, e.blockedURI, (e.sourceFile || '').split('/').slice(3).join('/') + ':' + e.lineNumber));` });
  const labKey = liveLabKey();
  if (labKey) await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('juegos-de-salon:labs-llave', ${JSON.stringify(labKey)}); } catch (_) {}` });
  if (clock) await send('Page.addScriptToEvaluateOnNewDocument', { source: clockAt(clock === true ? E2E_DAY : clock) });
  // The tests' own Realtime Database (D-631): the page's requests for production go to the emulator,
  // and anything that still reaches production is cut (the pattern below)
  if (db) await send('Page.addScriptToEvaluateOnNewDocument', { source: pageShim(db) });
  await send('Fetch.enable', { patterns: [...FLAGS_URLS, ...(db ? [`*${PROD_HOST}/*`] : [])].map(urlPattern => ({ urlPattern })) });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  const api = {
    errors, logs,
    db, // the tests' database the pages use (D-631), or null when they use production
    port, // the Chrome port actually used (the one the system chose, or CDP_PORT's)
    dir,
    /** Sets flag states for this browser on top of the snapshot (D-578): `flags({ 'my-flag': 'all' })`; the next load sees them. */
    flags: states => { for (const [id, state] of Object.entries(states)) flagOverrides[id] = { state }; },
    send, // raw CDP, for what has no helper (for example cutting Firebase off the network)
    evaluate: async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text + ' ' + (r.result.exceptionDetails.exception?.description || '')); return r.result?.result?.value; },
    // Changes the screen size mid-run (a measure that needs a taller phone), then back with the launch's own size
    resize: async (w = width, h = height) => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await sleep(300); },
    go: async (url, wait = 1800) => { await send('Page.navigate', { url }); await sleep(wait); },
    /**
     * Like `go`, but without a fixed pause: waits for the new page's `load` and for it to settle
     * (`settle`). `cap` is what `go` used to wait: it never takes longer than that, and almost
     * always much less. Meant for the scripts that open many pages (the language ones, D-307).
     */
    open: async (url, cap = 1500) => {
      const t0 = Date.now();
      const loaded = new Promise(r => onLoad.add(r));
      await send('Page.navigate', { url });
      await Promise.race([loaded, sleep(cap)]);
      await api.settle(Math.max(0, cap - (Date.now() - t0)));
    },
    /** Waits until `expr` (in the page) is truthy, checking every `every` ms; `cap` at most. Returns whether it happened. */
    until: async (expr, cap = 3000, every = 100) => {
      const t0 = Date.now();
      for (;;) {
        try { if (await api.evaluate(`!!(${expr})`)) return true; } catch (_) { /* in the middle of a navigation */ }
        if (Date.now() - t0 >= cap) return false;
        await sleep(every);
      }
    },
    /**
     * Waits for the screen to stop changing: no DOM mutation for `calm` ms (infinite animations
     * don't mutate the DOM) and finite animations finished, with `cap` at most. Replaces the fixed
     * pauses between steps: if the screen is already still, it moves on right away; if something
     * arrives late (a timer, a load), it waits for it, up to the cap.
     */
    settle: async (cap = 700, calm = 150) => {
      if (cap <= 0) return;
      const t0 = Date.now();
      try {
        await api.evaluate(`new Promise(done => {
          let timer; const end = () => { obs.disconnect(); clearTimeout(timer); clearTimeout(cap); done(1); };
          const obs = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(end, ${calm}); });
          obs.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
          timer = setTimeout(end, ${calm});
          const cap = setTimeout(end, ${cap});
        })`);
      } catch (_) { /* the page went away midway (a navigation): what's left, as a pause */ await sleep(Math.max(0, cap - (Date.now() - t0))); return; }
      await api.still(Math.max(0, Math.min(900, cap - (Date.now() - t0))));
    },
    // Before shooting, wait for the entrance animations to stand still: a screenshot taken in the
    // middle of a `pop` freezes the rows at different scales and in the README they look
    // misaligned, as if the CSS were wrong (D-76). Infinite animations (bubbles, wiggle, shimmer)
    // are never waited for: they don't end. The cap is short on purpose: several screens move on
    // by themselves at 1.8 s, and a long wait would change the shot.
    still: async (cap = 900) => api.evaluate(`(async()=>{
      const finite = () => document.getAnimations().filter(a => {
        const t = a.effect && a.effect.getComputedTiming();
        return a.playState === 'running' && t && t.iterations !== Infinity;
      });
      await Promise.race([
        Promise.all(finite().map(a => a.finished.catch(() => {}))),
        new Promise(r => setTimeout(r, ${cap})),
      ]);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return 1;
    })()`),
    shot: async name => {
      await api.still();
      // The README shows what a player sees: localhost counts as the lab, so the tester tab (T)
      // would sit on every screenshot, covering the top bar's last button. Hidden only for the photo.
      const readme = !!process.env.README_SHOTS;
      if (readme) await api.evaluate(`(()=>{const t=document.getElementById('tester-ribbon');if(t)t.style.visibility='hidden';return 1})()`).catch(() => {});
      const r = await send('Page.captureScreenshot', { format: 'png' });
      if (readme) await api.evaluate(`(()=>{const t=document.getElementById('tester-ribbon');if(t)t.style.visibility='';return 1})()`).catch(() => {});
      writeFileSync(`${out}/${name}.png`, Buffer.from(r.result.data, 'base64'));
      // Every screenshot checks the space between the board and its buttons (D-309, U-11): that
      // way every script watches it, on every screen it photographs, without separate paths
      try {
        const rows = JSON.parse(await api.evaluate(measureSpacing));
        if ((process.env.SPACING_REPORT || process.env.AIRE_INFORMAR) && rows.length) console.log(`  spacing ${name}: ${rows.map(f => `${f.board} ${f.spacing}px`).join(', ')}`);
        const bad = lacksSpacing(rows);
        if (bad.length) console.log(`✗ ${name}: button without space below the board (U-11, ${MIN_SPACING} px or more): ${bad.join(', ')}`);
      } catch (_) { /* a page without the app (about:blank) has no boards */ }
      // And that no two buttons cover each other (U-12, D-520)
      try {
        // Measured twice, 600 ms apart: a sheet still sliding in is not an overlap, one that stays is
        const first = JSON.parse(await api.evaluate(measureOverlap));
        let pairs = [];
        if (first.length) {
          await sleep(600);
          const who = p => p.replace(/ \(\d+×\d+ px\)$/, '');
          const again = new Set(JSON.parse(await api.evaluate(measureOverlap)).map(who));
          pairs = first.filter(p => again.has(who(p)));
        }
        if (pairs.length) console.log(`✗ ${name}: buttons on top of each other (U-12): ${pairs.join(', ')}`);
      } catch (_) { /* no page */ }
      // And the design system's key margins (DESIGN.md §3 rule 7, M-1…M-5): centered column, even padding, even media, nothing covering the next block
      try {
        const off = JSON.parse(await api.evaluate(measureMargins));
        if (off.length) console.log(`✗ ${name}: uneven margins (DESIGN.md rule 7): ${off.join(', ')}`);
      } catch (_) { /* no page */ }
    },
    close: () => { ws.close(); chrome.kill(); },
    /**
     * Real input, through the browser and not through `.click()`.
     *
     * It exists because of a bug no `.click()` could see (D-90): capturing the pointer when the
     * finger touches down changes the target of the `click` Chrome builds afterwards, and tapping
     * a ship stopped selecting it. An `element.click()` skips that whole kitchen and passed green.
     *
     * `tap(x, y)` (tap) and `drag(x0, y0, x1, y1)` (drag) take page pixels (those of
     * `getBoundingClientRect`), which is how the script measures them.
     */
    tap: async (x, y) => {
      const p = { x, y, button: 'left', clickCount: 1, buttons: 1, pointerType: 'mouse' };
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...p });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...p, buttons: 0 });
      await sleep(120);
    },
    drag: async (x0, y0, x1, y1, steps = 6) => {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', clickCount: 1, buttons: 1 });
      for (let i = 1; i <= steps; i++) {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x0 + (x1 - x0) * i / steps), y: Math.round(y0 + (y1 - y0) * i / steps), button: 'left', buttons: 1 });
        await sleep(25);
      }
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', clickCount: 1, buttons: 0 });
      await sleep(180);
    },
  };
  // Helpers for Toque y Fama (bulls and cows)
  api.press = d => api.evaluate(`(()=>{const b=[...document.querySelectorAll('.screen.active .keypad button')].find(x=>x.textContent==='${d}');if(!b||b.disabled)return 'no';b.click();return 'ok'})()`);
  api.typeNum = async n => { for (const d of n) { const r = await api.press(d); if (r !== 'ok') return 'fail ' + d; } return api.evaluate(`(()=>{const b=document.querySelector('.screen.active .keypad .ok');if(!b)return 'no-ok';if(b.disabled)return 'ok-disabled';b.click();return 'ok'})()`); };
  api.active = () => api.evaluate(`document.querySelector('.screen.active').id`);
  api.view = () => api.evaluate(`JSON.stringify(window.__tyf ? window.__tyf.view() : null)`).then(JSON.parse);
  api.handoff = async () => { await api.evaluate(`document.getElementById('handoff').click(); 1`); await sleep(150); await api.evaluate(`document.querySelector('#handoff .btn')?.click(); 1`); await sleep(400); };
  api.cover = async () => { await api.evaluate(`document.querySelector('#cover .btn')?.click(); 1`); await sleep(200); };
  api.hasPad = () => api.evaluate(`!!document.querySelector('.screen.active #play-entry .keypad')`);
  return api;
}
