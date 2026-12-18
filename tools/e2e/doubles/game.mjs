// Dobles (lab, inspired by 2048): plays today's board and a free game to the result, swipes with the finger
// (pointer events on the board) and the keys, resumes a game after a reload, and measures the result (C-22).
// Usage: node tools/e2e/doubles/game.mjs <output-folder>
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { checkResult } from '../anatomy.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
const b = await launch({ port: 0, dir: OUT + '/p', out: OUT });
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };
const board = () => b.evaluate('JSON.stringify(window.__doubles.state().cells.map(t => t ? t.v : 0))');
const tilesOnScreen = () => b.evaluate("document.querySelectorAll('#tiles .tile').length");

await b.go(SITE + '/labs/doubles/'); await b.evaluate('localStorage.clear(); 1'); await b.go(SITE + '/labs/doubles/');
ok(await b.evaluate("!!document.querySelector('#credit a[href=\"https://play2048.co/\"]')"), 'the cover credits 2048 with its link');

// Today's board: the same for everyone, so the same twice
await b.evaluate("document.getElementById('mode-today').click(); 1"); await sleep(300);
ok(await b.active() === 'screen-play', 'today\'s board starts');
const today1 = await board();
ok(JSON.parse(today1).filter(Boolean).length === 2 && await tilesOnScreen() === 2, 'it starts with two tiles, drawn');
await b.shot('play');

// A swipe with the finger: pointer events across the board
const swipeFinger = (dx, dy) => b.evaluate(`(() => {
  const r = document.getElementById('board').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const at = (t, cx, cy) => document.getElementById('board').dispatchEvent(new PointerEvent(t, { clientX: cx, clientY: cy, pointerId: 7, bubbles: true }));
  at('pointerdown', x, y); at('pointerup', x + ${dx}, y + ${dy}); return 1; })()`);
let moved = 0;
for (const [dx, dy] of [[-120, 0], [0, 120], [120, 0], [0, -120]]) {
  const before = await b.evaluate('window.__doubles.state().moves');
  await swipeFinger(dx, dy); await sleep(250);
  moved += (await b.evaluate('window.__doubles.state().moves')) - before;
}
ok(moved >= 1, `swipes with the finger move the tiles (${moved} of 4 moved)`);
const keyBefore = await b.evaluate('window.__doubles.state().moves');
for (const k of ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp']) { await b.evaluate(`dispatchEvent(new KeyboardEvent('keydown', { key: '${k}' })); 1`); await sleep(200); }
ok((await b.evaluate('window.__doubles.state().moves')) > keyBefore, 'the arrow keys move the tiles');
ok(await tilesOnScreen() === JSON.parse(await board()).filter(Boolean).length, 'the screen shows every tile of the state');

// Resume (C-6): a reload offers to go on, with the same board
const saved = await board();
await b.go(SITE + '/labs/doubles/'); await sleep(300);
ok(await b.evaluate("!!document.getElementById('btn-resume')"), 'a game left halfway offers to go on');
await b.evaluate("document.getElementById('btn-resume').click(); 1"); await sleep(300);
ok(await board() === saved, 'it goes on with the same board');

// Played out to the end: the swipes the hook takes until no move is left
await b.evaluate(`(() => { for (let i = 0; i < 4000 && !window.__doubles.state().over; i++)
  ['left', 'down', 'right', 'up'].some(d => window.__doubles.swipe(d)); return 1; })()`);
await sleep(1200);
ok(await b.active() === 'screen-result', 'a full board with no moves ends on the result');
ok(await b.evaluate("document.getElementById('result-title').textContent") !== '', 'the result names how it ended');
ok(await b.evaluate("!!document.querySelector('#fin-salidas a[href$=\"labs/\"]')"), 'the result goes back to the lab (C-19)');
await b.shot('result');
// The result's anatomy (C-22): hero → save → actions (one yellow) → exits → ranking → feedback
failures += await checkResult(b, 'doubles');

// Today's board again: the same first tiles
await b.go(SITE + '/labs/doubles/'); await sleep(300);
await b.evaluate("document.getElementById('mode-today').click(); 1"); await sleep(300);
ok(await board() === today1, 'today\'s board is the same every time');

// Free play: a new board every time, ended by hand (two taps)
// Two boards can open alike by chance (two tiles in 16 cells): five deals are never all the same
const deals = new Set();
for (let i = 0; i < 5; i++) { await b.evaluate("window.__doubles.start('free'); 1"); await sleep(150); deals.add(await board()); }
ok(deals.size > 1, `free play deals a new board (${deals.size} different of 5)`);
await b.evaluate("document.getElementById('btn-give-up').click(); 1"); await sleep(100);
ok(await b.active() === 'screen-play', 'the first tap on «Terminar» only asks');
await b.evaluate("document.getElementById('btn-give-up').click(); 1"); await sleep(400);
ok(await b.active() === 'screen-result', 'the second ends the game');
ok(await b.evaluate("!!document.getElementById('btn-today')"), 'a free game\'s result offers today\'s board');
await b.shot('result-free');
failures += await checkResult(b, 'doubles');

ok(!b.errors.length, 'no console errors' + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
b.close();
process.exit(failures ? 1 : 0);
