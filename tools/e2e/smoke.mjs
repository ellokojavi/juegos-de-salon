// Every page of the site opens: no uncaught error and something on screen (D-346). The floor of
// every PR that changes the browser: a lab game with no script of its own was still left blank by a
// broken comment (#482) and nothing failed. It builds its routes from the pages in public/, so it
// runs whenever any page is affected (affected.mjs), and it checks them all: about a minute.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { output } from './output.mjs';
import { launch, sleep } from './cdp.mjs';

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '../../public');
const SITE = process.env.SITE || process.env.SITIO || 'http://localhost:8765';
const OUT = output();
/** How long more a page that is still blank after its first look may take to show something. */
const GRACE = 4000;
const bad = msg => { console.log(`✗ ${msg}`); process.exitCode = 1; };

/** The site's pages, minus the bridge pages that only redirect (D-192). */
const pages = [];
const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f === 'index.html' && !/Bridge page|Página puente/.test(readFileSync(p, 'utf8'))) pages.push(relative(PUBLIC, dirname(p)).split('\\').join('/')); } };
walk(PUBLIC);
pages.sort();
/** Pages with no screen of their own (`<meta name="screen" content="none">`, like /cup/recap/, D-423): they must open without errors, not show text. */
const noScreen = new Set(pages.filter(p => /<meta name="screen" content="none">/.test(readFileSync(join(PUBLIC, p, 'index.html'), 'utf8'))));

const b = await launch({ dir: `${OUT}/p`, out: OUT });
let ok = 0;
// Served with its Content Security Policy (GitHub does, tools/release/csp.py), the policy does its job: a script
// that got into the page as text is refused, inline or in an attribute. Without it here, there is nothing to check
await b.go(`${SITE}/privacy/`, 1500);
if (await b.evaluate(`!!document.querySelector('meta[http-equiv="Content-Security-Policy"]')`)) {
  await b.evaluate(`(() => { window.__got = 0; const s = document.createElement('script'); s.textContent = 'window.__got = 1'; document.body.append(s);
    const d = document.createElement('div'); d.innerHTML = '<img src="data:," onerror="window.__got = 2">'; document.body.append(d); return 1 })()`);
  await sleep(500);
  const got = await b.evaluate('window.__got');
  if (got || b.errors.length < 2) bad(`the Content Security Policy let an injected script run (${got}, ${b.errors.length} refusals)`);
  else console.log('✓ an injected script is refused by the Content Security Policy');
  b.errors.length = 0;
} else if (process.env.CI) bad('GitHub serves the site without its Content Security Policy (e2e.yml, Serve the site)');
for (const page of pages) {
  const before = b.errors.length;
  await b.go(`${SITE}/${page ? `${page}/` : ''}`, 1500);
  const look = () => b.evaluate(`JSON.stringify({ text: (document.body?.innerText || '').trim().length, hidden: getComputedStyle(document.documentElement).visibility === 'hidden', at: location.pathname })`).then(JSON.parse).catch(() => ({ text: 0 }));
  let seen = await look();
  // A page may draw a moment after it opens (a lab prototype waits for the page it plays over, slower on
  // CI): it is blank only if nothing shows within GRACE ms more, so one fixed look is never a race.
  for (let waited = 0; !noScreen.has(page) && (seen.hidden || seen.text < 20) && waited < GRACE; waited += 250) { await sleep(250); seen = await look(); }
  const errors = b.errors.slice(before);
  if (errors.length) bad(`/${page} throws: ${errors[0].slice(0, 160)}`);
  else if (!noScreen.has(page) && (seen.hidden || seen.text < 20)) bad(`/${page} is blank (${seen.text} characters of text${seen.hidden ? ', hidden' : ''})`);
  else ok++;
}
// As a phone's browser: there Firebase's sign-in code may ask for more than on a computer (player-auth.js)
await b.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });
for (const page of ['cup/', 'hangman/']) {
  const before = b.errors.length;
  await b.go(`${SITE}/${page}`, 1500);
  await b.evaluate(`import(new URL('../assets/js/jugador.js', location.href).href).then(m => m.jugador()).then(J => J.almacen.listo?.()).then(() => 1, () => 0)`);
  await sleep(1500);
  const asked = await b.evaluate(`performance.getEntriesByType('resource').map(r => r.name).filter(u => /apis\\.google\\.com/.test(u)).length`);
  const errors = b.errors.slice(before);
  if (asked || errors.length) bad(`/${page} on a phone: ${asked ? "it asks for Google's sign-in script" : errors[0].slice(0, 200)}`);
}
await sleep(100);
b.close?.();
console.log(`${ok === pages.length ? '✓' : '✗'} smoke: ${ok} of ${pages.length} pages open with something on screen and no error`);
process.exit(process.exitCode || 0);
