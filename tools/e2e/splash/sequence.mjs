// A game's own launch sequence (`look: 'sequence'` in splash.js, 💫 Fotón's `photon-ya` the first) played on the
// home page, its beats short: it covers the screen and the page behind takes no tap; the page's pieces go into
// the hole and the board comes out; it reaches its last screen with Play pointing at the game and counts as seen;
// ✕ gives the page back as it was (every card where it stood, the page taking taps again); Not now in the middle
// of the fall too; the panel's still preview (`&paused`) shows the last screen at once.
// Usage: node tools/e2e/splash/sequence.mjs <output-folder>
import { mkdirSync } from 'node:fs';
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { CAMPAIGNS, SEEN_KEY, REACH_KEY } from '../../../public/assets/js/splash.js';

const SITE = process.env.SITE || process.env.SITIO || 'http://localhost:8765';
const OUT = output('/tmp/splash-sequence');
mkdirSync(OUT, { recursive: true });
const ids = Object.keys(CAMPAIGNS).filter(id => CAMPAIGNS[id].look === 'sequence');

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
// The beats, short (a fifth): what is checked is what shows and what is given back, not the pace
const open = (b, id) => b.evaluate(`import('/assets/js/splash.js').then(m => import(m.CAMPAIGNS['${id}'].module).then(s => { for (const k of Object.keys(s.T)) s.T[k] = Math.max(1, Math.round(s.T[k] / 5)); return m; }))
  .then(m => { window.__done = false; m.showSplash('${id}', { record: true }).then(() => { window.__done = true; }); return 1; })`);
const state = b => b.evaluate(`JSON.stringify({
  seen: JSON.parse(localStorage.getItem('${SEEN_KEY}') || '[]'),
  layer: !!document.querySelector('.seq'),
  won: !!document.querySelector('.seq.won'),
  inert: !!document.querySelector('main')?.closest('[inert]'),
})`).then(JSON.parse);
// Where the home page's cards and tiles stand, and whether they are shown: given back, it must be the same
const layout = b => b.evaluate(`JSON.stringify([...document.querySelectorAll('.game-card, .shelf-tile, h1')].map(n => { const r = n.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), getComputedStyle(n).opacity, n.style.overflow]; }))`);
/** The layout once the page rests: cards still sliding in, or a late image, on a slow runner gave a «before» that never came back (PR 2409, and five flaky passes the week before). */
const settled = async b => { let last = await layout(b); for (let i = 0; i < 20; i++) { await sleep(400); const now = await layout(b); if (now === last) return now; last = now; } return last; };
/** What differs between two layouts, for the ✗: the first piece, as [left, top, opacity, overflow]. */
const moved = (a, z) => { const A = JSON.parse(a), Z = JSON.parse(z), k = A.findIndex((x, n) => JSON.stringify(x) !== JSON.stringify(Z[n])); return a === z ? '' : ` — ${A.length} pieces before, ${Z.length} after; the ${k + 1}th: ${JSON.stringify(A[k])} → ${JSON.stringify(Z[k])}`; };
const reset = b => b.evaluate(`localStorage.removeItem('${SEEN_KEY}'); 1`);

const b = await launch({ port: 9496, dir: `${OUT}/profile`, out: OUT, width: 390, height: 844, clock: true });
for (const id of ids) {
  const c = CAMPAIGNS[id];
  b.flags(Object.fromEntries((c.requires || []).map(f => [f, 'all'])));
  // 1. Whole, then ✕
  await b.open(`${SITE}/?test`, 1500);
  await reset(b);
  const before = await settled(b);
  await open(b, id);
  ok(await b.until(`!!document.querySelector('.seq')`, 6000), `${id}: opens over the home page`);
  ok(await b.evaluate(`(() => { const l = document.querySelector('.seq').getBoundingClientRect(); return l.width >= innerWidth - 1 && l.height >= innerHeight - 1; })()`), `${id}: covers the whole screen`);
  ok((await state(b)).inert, `${id}: the page behind takes no tap`);
  ok(await b.until(`getComputedStyle(document.querySelector('.seq-back')).opacity === '1'`, 8000), `${id}: the page is gone behind it`);
  await b.shot(`${id}-space`);
  ok(await b.until(`!!document.querySelector('.seq.won')`, 15000), `${id}: it reaches its last screen`);
  await sleep(700);
  await b.shot(`${id}-whole`);
  ok(await b.evaluate(`document.querySelector('.seq-play').href === new URL(${JSON.stringify(c.href)}, location.origin + '/').href`), `${id}: Play opens ${c.href}`);
  ok(await b.evaluate(`(() => { const f = document.querySelector('.seq-later').getBoundingClientRect(); return f.bottom <= innerHeight; })()`), `${id}: Play and Not now in the first screen at 390 × 844`);
  await b.evaluate(`document.querySelector('.seq-x').click(); 1`);
  await b.until('window.__done === true', 4000);
  await sleep(500);
  const gone = await state(b);
  ok(!gone.layer && !gone.inert, `${id}: ✕ closes it and the page takes taps again`);
  ok(gone.seen.includes(id), `${id}: shown, it counts as seen`);
  const after = await settled(b);
  ok(after === before, `${id}: the page is given back as it was (every card in its place)${moved(before, after)}`);

  // 2. Not now in the middle of the fall
  await b.open(`${SITE}/?test`, 1500);
  await reset(b);
  const before2 = await settled(b);
  await open(b, id);
  await b.until(`!!document.querySelector('.seq-line.on')`, 6000);
  await sleep(500);
  await b.evaluate(`document.querySelector('.seq-later').click(); 1`);
  await b.until('window.__done === true', 4000);
  await sleep(500);
  const mid = await state(b);
  ok(!mid.layer && !mid.inert && (await layout(b)) === before2, `${id}: Not now in the middle gives it back as it was`);

  // 3. The panel's preview: the last screen at once
  await b.open(`${SITE}/?splash=${id}&paused`, 1500);
  ok(await b.until(`!!document.querySelector('.seq.won')`, 6000), `${id}: the still preview shows the last screen at once`);
  await b.shot(`${id}-still`);
}
// A preview (the panel's 👁, a shared ?splash= link) leaves no mark on the phone, in any look: it took the first reach, and the
// real showing then counted as a repeat, with no row in the panel's timeline (Doblete's launch day, 2026-12-27)
const looks = [['a window', Object.keys(CAMPAIGNS).find(id => !CAMPAIGNS[id].look)], ['a launch', Object.keys(CAMPAIGNS).find(id => CAMPAIGNS[id].look === 'launch')], ['a sequence', ids[0]]];
for (const [look, id] of looks) {
  b.flags(Object.fromEntries((CAMPAIGNS[id].requires || []).map(f => [f, 'all'])));
  await b.open(`${SITE}/?test`, 1200);
  await b.evaluate(`localStorage.removeItem('${REACH_KEY}'); localStorage.removeItem('${SEEN_KEY}'); 1`);
  await b.open(`${SITE}/?splash=${id}`, 1500);
  ok(await b.until(`!!document.querySelector('.splash, .launch, .seq')`, 8000), `${id}: the preview of ${look} opens`);
  await sleep(600);
  ok(!(await b.evaluate(`localStorage.getItem('${REACH_KEY}') || ''`)).includes(id), `${id}: and leaves no mark, so the real one is this phone's first`);
}
await b.open(`${SITE}/?test`, 1200);
await open(b, ids[0]);
ok(await b.until(`(localStorage.getItem('${REACH_KEY}') || '').includes('${ids[0]}')`, 5000), `${ids[0]}: shown for real after its preview, it counts as the first reach`);
b.close?.();
console.log(failures ? `✗ ${failures} failed` : `✓ ${ids.length} launch sequence${ids.length > 1 ? 's' : ''} play, close and give the page back as they should`);
process.exit(failures ? 1 : 0);
