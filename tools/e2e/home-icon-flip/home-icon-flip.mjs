// The icon view's tiles turning over (lab flag home-icon-flip): a tile in sight turns, its animation tunes in, it turns back.
// SITE=http://localhost:87xx node tools/e2e/home-icon-flip/home-icon-flip.mjs [out]
import { launch, sleep } from '../cdp.mjs';
import { output } from '../output.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
const b = await launch({ dir: `${OUT}/p`, out: OUT, width: 390, height: 844, clock: true });
// As players have it: a tap opens the game's cover (the sheet is a parked lab flag)
b.flags({ 'home-carousels': 'all', 'home-carousels-sheet': 'off', 'home-icon-flip': 'lab' });
await b.go(`${SITE}/?lang=es`, 2500);
// The promo splash, if any, is closed as a player would
await b.evaluate(`document.querySelector('.splash [data-close], .splash .cerrar, #splash-close')?.click(), 1`).catch(() => {});
await b.evaluate(`window.scrollTo(0, document.getElementById('shelves').getBoundingClientRect().top + scrollY - 40), 1`);
// Where each name sits before anything turns: it must not move nor change size when its tile turns (the owner, 2026-12-12)
const NAMES = `JSON.stringify(Object.fromEntries([...document.querySelectorAll('.shelf-tile')].map(t => { const r = t.querySelector('.name').getBoundingClientRect(); return [t.dataset.id, [r.left, r.top + scrollY, r.width, r.height, getComputedStyle(t.querySelector('.name')).fontSize].map(v => typeof v === 'number' ? Math.round(v) : v)]; })))`;
const before = JSON.parse(await b.evaluate(NAMES));
// The first tile turns about three seconds in; its animation loads first
const flipped = await b.until(`!!document.querySelector('.shelf-tile.flipped')`, 12000);
if (!flipped) throw new Error('no tile turned over in 12 s');
// …not before three seconds from the page's start (the owner, 2026-12-12)
const at = await b.evaluate(`performance.now()`);
if (at < 3000) throw new Error(`a tile turned at ${Math.round(at)} ms, before 3 s`);
console.log(`first turn seen at ${(at / 1000).toFixed(1)} s`);
await b.shot('1-static');
await sleep(1800);
await b.shot('2-tuned');
const id = await b.evaluate(`document.querySelector('.shelf-tile.flipped').dataset.id`);
const during = JSON.parse(await b.evaluate(NAMES));
if (JSON.stringify(during[id]) !== JSON.stringify(before[id])) throw new Error(`${id}'s name moved: ${before[id]} → ${during[id]}`);
if (!(await b.evaluate(`!!document.querySelector('.shelf-tile.flipped video') && getComputedStyle(document.querySelector('.shelf-tile.flipped .name')).visibility === 'visible'`))) throw new Error('no clip behind the name');
const r = await b.evaluate(`(() => { const t = document.querySelector('.shelf-tile.flipped').getBoundingClientRect(); return t.top >= 0 && t.bottom <= innerHeight; })()`);
if (!r) throw new Error('the turned tile was not fully in sight');
// …and back to its icon
const back = await b.until(`!document.querySelector('.shelf-tile.flipped')`, 9000);
if (!back) throw new Error(`${id} never turned back`);
if (b.errors.length) throw new Error(b.errors.join('\n'));
// A finger on a turned tile still opens its game, as on its icon: the clip behind the name takes no tap
if (!(await b.until(`!!document.querySelector('.flip-back.tuned')`, 15000))) throw new Error('no second tile turned over');
const [x, y, path] = JSON.parse(await b.evaluate(`(() => { const t = document.querySelector('.shelf-tile.flipped'), r = t.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 3, t.dataset.id]); })()`));
await b.tap(x, y);
if (!(await b.until(`!document.getElementById('shelves')`, 6000))) throw new Error(`a tap on turned ${path} did not open its game`);
console.log(`ok: ${id} turned over and back; a tap on turned ${path} opened ${await b.evaluate('location.pathname')} (${OUT})`);
b.close();
