// The home page on a weak but live signal (a friend's phone, 2026-12-17): the carousels' stylesheet
// (home-carousels.css, added by its module) was cut while the page was not offline at all, and the games
// were drawn as bare buttons in a column. Now a cut sheet is tried again (load-css.js), and a sheet that
// never arrives leaves the home page's list in place of the rows, never the rows unstyled.
// At 390 px, flag home-carousels on. Prints ✗ if something fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
const OUT = output('/tmp/home-weak-signal');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };

const b = await launch({ dir: `${OUT}/p`, out: OUT, width: 390, height: 844, clock: true });
const ev = e => b.evaluate(e);
// Right after b.go(…, 0) the new document may have no <html> yet: an expression that throws then is a
// "not yet", never a failure (flaky 38aabee52d, run 50317018282: reading 'classList' of null)
const waitFor = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr).catch(() => false)) return true; await sleep(100); } return false; };
const SHEET = '*home-carousels.css*';
const styled = `(() => { const t = document.querySelector('.shelf-tile'); const r = document.querySelector('.shelf-row'); return !!t && !!r && getComputedStyle(r).display === 'grid'; })()`;
const list = `(() => { const c = document.querySelector('#games .game-slot > .game-card[href]'); return !!document.documentElement && !document.documentElement.classList.contains('carousels') && !document.querySelector('.shelves') && !!c && c.getClientRects().length > 0; })()`;
b.flags({ 'home-carousels': 'all' });
await b.send('Network.enable');

// The sheet cut once: the second try brings it, and the rows are drawn with their look
await b.send('Network.setBlockedURLs', { urls: [SHEET] });
await b.go(`${SITE}/?test&lang=es`, 0);
await waitFor(`performance.getEntriesByType('resource').some(e => e.name.includes('home-carousels.js'))`);
await sleep(400);
await b.send('Network.setBlockedURLs', { urls: [] });
ok(await waitFor(styled), 'cut once: tried again, the rows are drawn with their sheet');
await b.shot('weak-signal-retried');

// The sheet never arrives: the list, as without the flag, never the rows unstyled
await b.send('Network.setBlockedURLs', { urls: [SHEET] });
await b.go(`${SITE}/?test&lang=es`, 0);
ok(await waitFor(list, 12000), 'never arrives: the home page shows its list, no bare rows');
ok(await ev(`!document.querySelector('.shelf-tile')`), 'never arrives: no carousel tile on the page');
await b.shot('weak-signal-list');

b.close();
if (failures) { console.log(`✗ ${failures} failed`); process.exit(1); }
console.log('✓ weak signal');
process.exit(0);
