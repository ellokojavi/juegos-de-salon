// Doblete (at /double-up/, out of the lab behind flags/double-up; inspired by 2048): one start on the cover, the day's board first (once), then a new board each game;
// sixty moves and more at each checkpoint; La Copa's ?seed= deals the same board to all; plays a game to the result, swipes with the finger
// (pointer events on the board) and the keys, resumes a game after a reload, and measures the result (C-22).
// Usage: node tools/e2e/double-up/game.mjs <output-folder>
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { checkResult } from '../anatomy.mjs';
import { GRANTS, START } from '../../../public/double-up/engine.js';   // so tuning them breaks nothing here

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
// The fixed test day (D-589): ?today deals the same board on any real date
const b = await launch({ port: 0, dir: OUT + '/p', out: OUT, clock: true });
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };
const board = () => b.evaluate('JSON.stringify(window.__doubleUp.state().cells.map(t => t ? t.v : 0))');
const tilesOnScreen = () => b.evaluate("document.querySelectorAll('#tiles .tile').length");

// Its card in the lab points at the page, ready to launch
await b.go(SITE + '/labs/'); await sleep(300);
ok(await b.evaluate("document.querySelector('#seccion-double-up #btn-double-up')?.getAttribute('href') === '../double-up/'"), 'the lab\'s card points at /double-up/');
await b.go(SITE + '/double-up/'); await b.evaluate('localStorage.clear(); 1'); await b.go(SITE + '/double-up/');
ok(await b.evaluate("!!document.querySelector('#credit a[href=\"https://play2048.co/\"]')"), 'the cover credits 2048 with its link');

// Its first name's link and phone keys (C-20): /labs/doubles/ opens Doblete, and a best kept under «doubles» comes along
await b.evaluate("localStorage.setItem('juegos-de-salon:doubles:record-solo', JSON.stringify({ score: 4321 })); 1");
await b.go(SITE + '/labs/doubles/?lang=es'); await sleep(600);
ok(await b.evaluate('location.pathname').then(p => p.endsWith('/double-up/')), 'the old /labs/doubles/ link opens Doblete');
ok(await b.evaluate("JSON.parse(localStorage.getItem('juegos-de-salon:double-up:record-solo') || '{}').score === 4321 && localStorage.getItem('juegos-de-salon:doubles:record-solo') === null"), 'a best kept under the old id comes along');
await b.evaluate('localStorage.clear(); 1'); await b.go(SITE + '/double-up/'); await sleep(300);

// The cover (the owner, 2026-12-22): one way to play, one yellow «Jugar hoy» with the game's drawing, and the line that
// says the board is everyone's and that the checkpoints give moves
ok(await b.evaluate("document.querySelectorAll('#screen-intro .btn--yellow').length === 1 && document.getElementById('btn-start').textContent === 'Jugar hoy' && !!document.querySelector('#btn-start img.du-icon')"), 'the cover has one yellow start, «Jugar hoy» with the game\'s drawing');
ok(await b.evaluate("/^📅 El tablero de hoy, el mismo para todos/.test(document.getElementById('shared-line').textContent) && !document.getElementById('shared-line').hidden"), 'the line over it says the board is everyone\'s');
ok(await b.evaluate("!document.getElementById('btn-free') && !/en 60|libre/i.test(document.getElementById('screen-intro').textContent)"), 'no second mode on the cover');
ok(await b.evaluate("/Ranking de Doblete/.test(document.querySelector('#rk-slot').textContent)"), 'the cover\'s ranking is Doblete\'s');
// The stage plays itself: the board above the title moves on its own (C-22), silent and never tapped
const demoA = await b.evaluate("[...document.querySelectorAll('#demo-tiles .tile')].map(x => x.textContent + x.style.cssText).join()");
await sleep(2000);
ok(demoA !== await b.evaluate("[...document.querySelectorAll('#demo-tiles .tile')].map(x => x.textContent + x.style.cssText).join()") && await b.evaluate("document.querySelector('.du-demo').getAttribute('aria-hidden') === 'true' && getComputedStyle(document.querySelector('.du-demo')).pointerEvents === 'none'"), 'the cover\'s board plays itself, hidden from screen readers and taps');
await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(300);
ok(await b.active() === 'screen-play' && await b.evaluate('window.__doubleUp.mode() === "day" && window.__doubleUp.state().limit === 60'), '«Jugar hoy» deals the day\'s board with 60 moves');
ok(await b.evaluate(`document.getElementById('moves-left').textContent === '60' && document.getElementById('goal').textContent === 'Con 64: +${GRANTS[64]}' && document.getElementById('record').hidden`), 'the box counts the moves left and says what the next checkpoint gives');
const today1 = await board();
ok(JSON.parse(today1).filter(Boolean).length === 2 && await tilesOnScreen() === 2, 'it starts with two tiles, drawn');
ok(await b.evaluate("document.querySelectorAll('#board .board-cells > span').length === 16 && document.querySelectorAll('.du-demo .board-cells > span').length === 16"), 'the play board draws its 16 cells, and the cover\'s stage keeps its own');
ok(await b.evaluate("!document.getElementById('ghost').hidden"), 'a first game on this phone shows the finger swiping');
await b.shot('play');

// A swipe with the finger: pointer events across the board
const swipeFinger = (dx, dy) => b.evaluate(`(() => {
  const r = document.getElementById('board').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const at = (t, cx, cy) => document.getElementById('board').dispatchEvent(new PointerEvent(t, { clientX: cx, clientY: cy, pointerId: 7, bubbles: true }));
  at('pointerdown', x, y); at('pointerup', x + ${dx}, y + ${dy}); return 1; })()`);
let moved = 0;
for (const [dx, dy] of [[-120, 0], [0, 120], [120, 0], [0, -120]]) {
  const before = await b.evaluate('window.__doubleUp.state().moves');
  await swipeFinger(dx, dy); await sleep(250);
  moved += (await b.evaluate('window.__doubleUp.state().moves')) - before;
}
ok(moved >= 1, `swipes with the finger move the tiles (${moved} of 4 moved)`);
// The hint leaves after the first move; the swipe is read on the way, anywhere on the play screen, never on a slant
ok(await b.evaluate("document.querySelector('.swipe-hint').classList.contains('gone')"), 'the hint leaves after the first move');
ok(await b.evaluate("document.getElementById('ghost').hidden"), 'the finger leaves after the first move');
ok(await b.evaluate(`(() => { const r = window.__doubleUp.readSwipe;
  return r(10, 0) === null && r(30, 0) === 'right' && r(0, -30) === 'up' && r(30, 28) === null && r(40, 20) === 'right' && r(80, 75, true) === null; })()`),
  'a swipe is read once it travels, and a near-diagonal one is ignored');
const belowBoard = await b.evaluate(`(() => { const s = document.getElementById('screen-play'), r = document.getElementById('board').getBoundingClientRect();
  const before = window.__doubleUp.state().moves, x = r.left + r.width / 2, y = r.bottom + 30;
  for (const [dx, dy] of [[-90, 0], [0, 90], [90, 0], [0, -90]]) {
    s.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, pointerId: 9, bubbles: true }));
    s.dispatchEvent(new PointerEvent('pointermove', { clientX: x + dx, clientY: y + dy, pointerId: 9, bubbles: true }));
    s.dispatchEvent(new PointerEvent('pointerup', { clientX: x + dx, clientY: y + dy, pointerId: 9, bubbles: true }));
    if (window.__doubleUp.state().moves > before) return true;
  }
  return false; })()`);
ok(belowBoard, 'a swipe under the board moves the tiles too, as soon as the finger travels');
await sleep(300);
const keyBefore = await b.evaluate('window.__doubleUp.state().moves');
for (const k of ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp']) { await b.evaluate(`dispatchEvent(new KeyboardEvent('keydown', { key: '${k}' })); 1`); await sleep(200); }
ok((await b.evaluate('window.__doubleUp.state().moves')) > keyBefore, 'the arrow keys move the tiles');
ok(await tilesOnScreen() === JSON.parse(await board()).filter(Boolean).length, 'the screen shows every tile of the state');
const keepToday0 = await b.evaluate('JSON.stringify(window.__doubleUp.state())');

// The board reads: a 2 stands out from an empty cell (it measured 1.4:1), and a blocked swipe leans the board
await b.evaluate(`(() => { let id = 1; const cells = [[2,4,8,16],[0,0,0,0],[0,0,0,0],[0,0,0,0]].flat().map(v => v ? { id: id++, v } : null);
  window.__doubleUp.set({ seed: 'look', cells, luck: 5, nextId: id, score: 0, moves: 3, top: 16, reached: false, over: false }); return 1; })()`);
ok(await b.evaluate(`(() => { const lum = c => { const [r, g, b] = c.match(/[\\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const t = lum(getComputedStyle(document.querySelector('#tiles .tile[data-v="2"]')).backgroundColor), c = lum(getComputedStyle(document.querySelector('.board-cells span')).backgroundColor);
  return (Math.max(t, c) + 0.05) / (Math.min(t, c) + 0.05) >= 3; })()`), 'a 2 stands out from an empty cell (3:1 or more)');
ok(await b.evaluate("window.__doubleUp.swipe('up') === false && document.getElementById('board').classList.contains('nudge')"), 'a swipe that moves nothing leans the board');
ok(await b.evaluate("[...document.querySelectorAll('.season-deco')].every(d => getComputedStyle(d).display === 'none')"), 'no season touch falls over the board in play');
await b.evaluate(`window.__doubleUp.set(${keepToday0}); 1`);
await sleep(300);

// A goal in every game: the ladder lights to the highest tile and outlines the next; the first 128 of the game gives its
// moves and says so; the record waits under the points, and once beaten the box turns gold
await b.evaluate(`localStorage.setItem('juegos-de-salon:double-up:record-solo', JSON.stringify({ best: 500, tile: 64, taught: 1 })); 1`);
const goalBoard = (moves) => b.evaluate(`(() => { let id = 1; const cells = [[64,64,4,2],[0,0,0,0],[0,0,0,0],[0,0,0,0]].flat().map(v => v ? { id: id++, v } : null);
  window.__doubleUp.set({ seed: 'goal', cells, luck: 5, nextId: id, score: 400, moves: ${moves}, limit: 100, top: 64, reached: false, over: false }); return 1; })()`);
await goalBoard(92);
ok(await b.evaluate("document.querySelectorAll('#ladder i.lit').length === 6 && document.querySelector('#ladder i.next')?.dataset.v === '128' && /128/.test(document.querySelector('#ladder b').textContent)"),
  'the ladder lights 2 to 64 and outlines 128');
ok(await b.evaluate(`document.getElementById('moves-left').textContent === '8' && document.getElementById('moves-box').classList.contains('low') && document.getElementById('goal').textContent === 'Con 128: +${GRANTS[128]}' && document.getElementById('record').textContent === 'Récord: 500'`), 'the last ten moves turn pink; the record waits under the points');
await b.evaluate("window.__doubleUp.swipe('left'); 1");
ok(await b.until(`document.getElementById('combo').textContent === '128: ¡+${GRANTS[128]} jugadas!' && +getComputedStyle(document.getElementById('combo')).opacity > 0.5`, 3000), 'reaching 128 says the moves it gives');
ok(await b.evaluate(`document.getElementById('moves-left').textContent === '${7 + GRANTS[128]}' && !document.getElementById('moves-box').classList.contains('low') && document.getElementById('goal').textContent === 'Con 256: +${GRANTS[256]}'`), 'the moves are added to those left, and the next checkpoint shows');
await b.shot('grant');
ok(await b.evaluate("JSON.parse(localStorage.getItem('juegos-de-salon:double-up:record-solo')).best === 500 && document.getElementById('score-box').classList.contains('beaten') && document.getElementById('score-label').textContent === 'Nuevo récord' && document.getElementById('record').hidden"), 'past the record, the box turns gold and says so');
await goalBoard(99);
await b.evaluate("window.__doubleUp.swipe('left'); 1"); await sleep(300);
ok(await b.evaluate(`!window.__doubleUp.state().over && document.getElementById('moves-left').textContent === '${GRANTS[128]}'`), 'a checkpoint reached on the last move keeps the game going');
// The longest one fits the board at the narrowest phone
ok(await b.evaluate(`(() => { const c = document.getElementById('combo'), old = c.textContent; c.textContent = '1024: ¡+${GRANTS[1024]} jugadas!'; c.classList.add('show-grant');
  const r = document.createRange(); r.selectNodeContents(c); const w = r.getBoundingClientRect().width, size = parseFloat(getComputedStyle(c).fontSize); c.textContent = old; c.classList.remove('show-grant');
  return size > 0 && w <= document.getElementById('board').clientWidth; })()`), 'the longest message fits the board');
// The ladder's widest text on the narrowest phone (284 px of room at 320): it ran off the page
await b.evaluate(`(() => { window.__doubleUp.set({ seed: 'wide', cells: [{ id: 1, v: 65536 }, ...Array(15).fill(null)], luck: 5, nextId: 2, score: 9, moves: 5, top: 65536, reached: true, over: false }); return 1; })()`);
ok(await b.evaluate("(() => { const l = document.getElementById('ladder'), n = l.parentElement; n.style.width = '284px'; const r = l.lastChild.getBoundingClientRect().right <= n.getBoundingClientRect().right + 0.5 && l.scrollWidth <= l.clientWidth; n.style.width = ''; return r; })()"), 'the ladder fits a 320 px phone');
await b.until("document.querySelectorAll('#fx > *').length === 0", 4000);
await b.evaluate(`localStorage.setItem('juegos-de-salon:double-up:record-solo', JSON.stringify({ taught: 1 })); window.__doubleUp.set(${keepToday0}); 1`);
await sleep(300);

// A merge throws off its effects (the owner, 2026-12-18): a ring, sparks, «+N», and with three merges a combo;
// 1024 + 1024 celebrates 2048 over the board without moving it; the effects clean themselves up
await sleep(1200);   // the earlier swipes' effects are gone
const keepToday = await b.evaluate('JSON.stringify(window.__doubleUp.state())');
await b.evaluate(`(() => { let id = 1; const cells = [[1024,1024,64,64],[128,128,8,8],[2,0,0,0],[0,0,4,0]].flat().map(v => v ? { id: id++, v } : null);
  window.__doubleUp.set({ seed: 'fx', cells, luck: 5, nextId: id, score: 9000, moves: 300, top: 1024, reached: false, over: false }); return 1; })()`);
// The layout position, not the painted one: the 2048 quake shakes the board on purpose (translate/rotate),
// which getBoundingClientRect would read as the board moving; offsetTop ignores transforms
const layoutTop = "(() => { let n = document.getElementById('board'), t = 0; while (n) { t += n.offsetTop; n = n.offsetParent; } return t; })()";
const boardTop = await b.evaluate(layoutTop);
await b.evaluate("window.__doubleUp.swipe('left'); 1");
// Polled, never a fixed wait: on a loaded runner the slide's 110 ms timer fires late (a fixed 160 ms flaked)
await b.until("document.querySelectorAll('#fx .plus').length === 4", 3000);
const fx = JSON.parse(await b.evaluate(`JSON.stringify({ rings: document.querySelectorAll('#fx .ring').length, sparks: document.querySelectorAll('#fx .spark').length,
  plus: [...document.querySelectorAll('#fx .plus')].map(x => x.textContent), combo: document.getElementById('combo').textContent,
  fused: document.querySelectorAll('#tiles .tile.fuse').length })`));
ok(fx.rings >= 4 && fx.sparks >= 40, `each merge bursts: ${fx.rings} rings, ${fx.sparks} sparks`);
ok(fx.plus.includes('+2048') && fx.plus.length === 4, `the points rise from each merged tile (${fx.plus.join(' ')})`);
ok(fx.fused === 4, 'the four merged tiles land with the squash');
ok(/2048/.test(fx.combo), 'reaching 2048 is celebrated over the board');
ok(await b.evaluate(layoutTop) === boardTop, 'the celebration does not move the board');
ok(await b.until("document.querySelectorAll('#fx > *').length === 0", 4000), 'the effects clean themselves up');
// The plaque and the combo share one element: each must really show after the other (a tester's 2048 came with
// confetti and no message, because a combo had shown before), read by its painted opacity, not its text
const lay = (rows, reached) => b.evaluate(`(() => { let id = 1; const cells = ${JSON.stringify(rows)}.flat().map(v => v ? { id: id++, v } : null);
  window.__doubleUp.set({ seed: 'fx', cells, luck: 5, nextId: id, score: 9000, moves: 300, top: 1024, reached: ${reached}, over: false }); return 1; })()`);
const shown = "+getComputedStyle(document.getElementById('combo')).opacity > 0.9";
await lay([[256, 256, 64, 64], [32, 32, 8, 8], [2, 0, 0, 0], [0, 0, 4, 0]], true);
await b.evaluate("window.__doubleUp.swipe('left'); 1");
ok(await b.until(shown + " && /Combo/.test(document.getElementById('combo').textContent)", 3000), 'a combo shows after the 2048 plaque');
await b.until("document.querySelectorAll('#fx > *').length === 0", 4000);
await lay([[1024, 1024, 64, 32], [128, 16, 8, 4], [2, 0, 0, 0], [0, 0, 4, 0]], false);
await b.evaluate("window.__doubleUp.swipe('left'); 1");
ok(await b.until(shown + " && /2048/.test(document.getElementById('combo').textContent)", 3000), 'the 2048 plaque shows after a combo');
await lay([[131072, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 2, 0]], true);
ok(await b.evaluate("(() => { const t = document.querySelector('#tiles .tile'), r = document.createRange(); r.selectNodeContents(t); return r.getBoundingClientRect().width <= t.getBoundingClientRect().width; })()"), 'the biggest tile there can be (131072) fits its cell');
await b.until("document.querySelectorAll('#fx > *').length === 0", 4000);
await b.evaluate(`window.__doubleUp.set(${keepToday}); 1`);

// A tight board pulses; the last move holds on the dimmed board under how it ended before the result
// Full, and only the 8s can merge (left or right): two ways out
await b.evaluate(`(() => { let id = 1; const cells = [[2,4,2,4],[4,2,4,2],[2,4,2,4],[4,2,8,8]].flat().map(v => ({ id: id++, v }));
  window.__doubleUp.set({ seed: 'tight', cells, luck: 7, nextId: id, score: 600, moves: 80, top: 8, reached: false, over: false }); return 1; })()`);
ok(await b.evaluate("document.getElementById('board').classList.contains('danger')"), 'a full board with two ways out pulses');
await b.evaluate(`(() => { let id = 1; const cells = [[2,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,4]].flat().map(v => v ? { id: id++, v } : null);
  window.__doubleUp.set({ seed: 'open', cells, luck: 7, nextId: id, score: 0, moves: 1, top: 4, reached: false, over: false }); return 1; })()`);
ok(await b.evaluate("!document.getElementById('board').classList.contains('danger')"), 'an open board does not');
await b.evaluate(`window.__doubleUp.set(${keepToday0}); 1`);
await sleep(300);

// Undo, rationed: two to start, one more for each new tile from 128; it brings back the board, the score
// and the luck, so the same swipe draws the same tile; it calls off the ending during the last move's hold
await b.evaluate(`(() => { let id = 1; const cells = [[64,64,4,2],[2,0,0,0],[0,0,0,0],[0,0,0,0]].flat().map(v => v ? { id: id++, v } : null);
  window.__doubleUp.set({ seed: 'undo', cells, luck: 11, nextId: id, score: 300, moves: 40, top: 64, reached: false, over: false }); return 1; })()`);
const before = await b.evaluate('JSON.stringify(window.__doubleUp.state())');
const u0 = JSON.parse(await b.evaluate('JSON.stringify(window.__doubleUp.undo())'));
await b.evaluate("window.__doubleUp.swipe('left'); 1"); await sleep(300);
const after = await b.evaluate('JSON.stringify(window.__doubleUp.state())');
ok(await b.evaluate("window.__doubleUp.undo().left") === u0.left + 1, `a first 128 in the game earns one more undo (${u0.left} → ${u0.left + 1})`);
ok(/Deshacer · \d/.test(await b.evaluate("document.getElementById('btn-undo').textContent")), 'the button says how many are left');
await b.evaluate("document.getElementById('btn-undo').click(); 1"); await sleep(200);
ok(await b.evaluate('JSON.stringify(window.__doubleUp.state())') === before, 'undo brings back the board, the score and the luck');
await b.evaluate("window.__doubleUp.swipe('left'); 1"); await sleep(300);
ok(await b.evaluate('JSON.stringify(window.__doubleUp.state())') === after, 'the same swipe draws the same tile: no reroll');
// One empty cell; with this luck the new tile after «right» is a 4 and nothing can move (found with engine.js)
await b.evaluate(`(() => { let id = 1; const cells = [[2,4,2,4],[4,2,4,2],[2,4,2,4],[8,16,32,0]].flat().map(v => v ? { id: id++, v } : null);
  window.__doubleUp.set({ seed: 'last', cells, luck: 1, nextId: id, score: 600, moves: 80, top: 32, reached: false, over: false }); return 1; })()`);
await b.evaluate("window.__doubleUp.swipe('right'); 1"); await sleep(400);
ok(await b.evaluate('window.__doubleUp.state().over'), 'that move leaves the board stuck');
await b.evaluate("document.getElementById('btn-undo').click(); 1"); await sleep(1800);
ok(await b.active() === 'screen-play' && !(await b.evaluate('window.__doubleUp.state().over')), 'undo during the last move\'s hold calls the ending off');
await b.evaluate(`window.__doubleUp.set(${keepToday0}); 1`);
await sleep(300);

// Two merges of the same value in one swipe say «¡Dos de un tiro!», three «¡Tres de un tiro!»
for (const [rows, word] of [[[[8,8,0,0],[8,8,0,0],[0,0,0,0],[0,0,2,0]], '¡Dos de un tiro!'], [[[8,8,0,0],[8,8,0,0],[8,8,0,0],[0,0,2,0]], '¡Tres de un tiro!']]) {
  await b.until("document.querySelectorAll('#fx > *').length === 0", 4000);
  await b.evaluate(`(() => { let id = 1; const cells = ${JSON.stringify(rows)}.flat().map(v => v ? { id: id++, v } : null);
    window.__doubleUp.set({ seed: 'calls', cells, luck: 5, nextId: id, score: 100, moves: 20, top: 8, reached: false, over: false }); window.__doubleUp.swipe('left'); return 1; })()`);
  ok(await b.until(`document.getElementById('combo').textContent === '${word}' && +getComputedStyle(document.getElementById('combo')).opacity > 0.5`, 3000), `same-value merges in one swipe say «${word}»`);
}
await b.evaluate(`window.__doubleUp.set(${keepToday0}); 1`);
await sleep(300);

// Resume (C-6): the day's board left halfway is offered, never to be deleted (it would be dealt again, already seen),
// and «Jugar hoy» opens it where it was
const saved = await board();
await b.go(SITE + '/double-up/'); await sleep(300);
ok(await b.evaluate("!!document.getElementById('btn-resume') && !document.querySelector('#resume-slot .btn--ghost')"), 'the day\'s board left halfway offers to go on, not to delete it');
await b.shot('cover-open');
await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(300);
ok(await b.active() === 'screen-play' && await board() === saved, '«Jugar hoy» opens it where it was');
await b.go(SITE + '/double-up/'); await sleep(300);
await b.evaluate("document.getElementById('btn-resume').click(); 1"); await sleep(300);
ok(await board() === saved, 'it goes on with the same board');

// A game left open for an hour: the pause counts 30 s at most, and the time goes on from there
await b.evaluate("(() => { const real = Date.now; Date.now = () => real() + 3600000; return 1; })()");
// Played out to the end: the swipes the hook takes until no move is left
await b.evaluate(`(() => { for (let i = 0; i < 4000 && !window.__doubleUp.state().over; i++)
  ['left', 'down', 'right', 'up'].some(d => window.__doubleUp.swipe(d)); return 1; })()`);
ok(await b.until("document.getElementById('board').classList.contains('stuck') && /Tablero lleno|Se acabaron las jugadas/.test(document.getElementById('combo').textContent)", 3000), 'the last move holds on the dimmed board under how it ended');
await b.until("document.getElementById('screen-result').classList.contains('active')", 4000);
ok(await b.active() === 'screen-result', 'the last move ends on the result');
ok(/^¡Llegaste a \d+!$/.test(await b.evaluate("document.getElementById('result-title').textContent")), 'the result says the tile reached («¡Llegaste a N!»)');
ok(await b.evaluate("document.querySelectorAll('.result-hero #final-board > span').length === 16 && document.querySelector('.result-hero #final-board .tile-mini') !== null"), 'the hero shows the final board, in its colours');
ok(await b.evaluate("/(Tablero lleno|Se acabaron las jugadas)\\. \\d+ jugadas en [0-1]:\\d\\d\\./.test(document.querySelector('.result-hero p.muted').textContent)"), 'an hour left open counts as 30 s, not an hour');
ok(await b.evaluate("document.getElementById('btn-fin-menu')?.getAttribute('href') === '../'"), 'the result goes back to the menu (C-19)');
await b.shot('result');
// The result's anatomy (C-22): hero → save → actions (one yellow) → exits → ranking → feedback
failures += await checkResult(b, 'double-up');

// A seed gives everyone the same board: the day's (an old link's ?today opens the plain cover, the same one), a shared link's ?seed=
// Cleared once the page is open: leaving a game in play saves it (the page hidden), so a clear before leaving is undone
const seeded = async q => { await b.go(SITE + '/double-up/' + q); await b.evaluate('localStorage.clear(); 1'); await b.go(SITE + '/double-up/' + q); await sleep(300); await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(300); return board(); };
await b.evaluate('localStorage.clear(); 1'); await b.go(SITE + '/double-up/?today'); await sleep(300);
ok(await b.evaluate("document.getElementById('btn-start').textContent === 'Jugar hoy' && /^📅/.test(document.getElementById('shared-line').textContent)"), 'an old ?today link: «Jugar hoy», the day\'s board');
ok(await seeded('?today') === await seeded('?today'), 'the day\'s board is the same every time');
ok(await seeded('?seed=cup-42') === await seeded('?seed=cup-42'), 'a cup\'s seed deals the same board every time');
await b.go(SITE + '/double-up/?seed=cup-42'); await sleep(300);
ok(await b.evaluate("document.getElementById('shared-line').textContent === '🔗 Todos juegan este mismo tablero.' && document.getElementById('btn-start').textContent === 'Empezar'"), 'a cup\'s seed says the board is everyone\'s, never «hoy»');
ok(await seeded('?seed=cup-42') !== await seeded('?seed=cup-43'), 'another seed, another board');
ok(await b.evaluate('window.__doubleUp.mode() === "seed" && window.__doubleUp.state().limit === 60'), 'a cup\'s board has the same rules');

// The day's board is played once: after it the cover says how it went and the one button deals another, ranked
// too; a second day puts «Tu semana» on the result
await b.go(SITE + '/double-up/'); await b.evaluate('localStorage.clear(); 1'); await b.go(SITE + '/double-up/'); await sleep(300);
await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(300);
const ago = +(await b.evaluate("(() => { const d = new Date(Date.now() - 864e5); const k = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); localStorage.setItem('juegos-de-salon:double-up:record-solo', JSON.stringify({ taught: 1, days: { [k]: 256, '2020-01-01': 2048 } })); return 1; })()"));
const playAll = `(() => { const D = window.__doubleUp; for (let i = 0; i < 4000 && !D.state().over; i++) ['left', 'down', 'right', 'up'].some(d => D.swipe(d)); return 1; })()`;
await b.evaluate(playAll);
ok(ago === 1 && await b.evaluate(`(() => { const s = window.__doubleUp.state(); return s.moves <= s.limit && s.limit === ${START} + ${JSON.stringify(Object.entries(GRANTS))}.filter(g => s.top >= g[0]).reduce((n, g) => n + g[1], 0); })()`), 'a whole game got exactly the moves of the checkpoints it reached');
await b.until("document.getElementById('screen-result').classList.contains('active')", 5000);
ok(await b.evaluate("/^Tu semana: 256 · hoy \\d+$/.test(document.getElementById('week').textContent)"), 'the day\'s result shows the week, without what is older');
ok(await b.evaluate("document.getElementById('btn-again').textContent === '🔁 Otra partida' && /Ranking de Doblete/.test(document.getElementById('screen-result').textContent)"), 'it offers another game and shows the ranking');
await b.shot('result-day');
failures += await checkResult(b, 'double-up');
await b.go(SITE + '/double-up/'); await sleep(300);
ok(await b.evaluate("/^✅ Tablero de hoy: \\d+\\. Juega nuevamente para mejorar tu ranking\\.$/.test(document.getElementById('shared-line').textContent) && document.getElementById('btn-start').textContent === 'Otra partida'"), 'after the day\'s board the cover says how it went and offers another');
await b.shot('cover-done');
await b.evaluate("window.__doubleUp.start('day'); 1"); await sleep(200);
ok(await b.evaluate("window.__doubleUp.mode() === 'other' && window.__doubleUp.state().limit === 60 && !!document.getElementById('btn-undo')"), 'the day\'s board cannot be started twice; the other game has the same rules');

// Played alone: a new board every game, ended by hand (two taps)
// Two boards can open alike by chance (two tiles in 16 cells): five deals are never all the same
await b.go(SITE + '/double-up/'); await sleep(300);
await b.evaluate("document.querySelector('#resume-slot .btn--ghost')?.click(); 1");   // the seeded game left in play
const deals = new Set();
for (let i = 0; i < 5; i++) { await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(150); deals.add(await board()); await b.go(SITE + '/double-up/'); await sleep(250); await b.evaluate("document.querySelector('#resume-slot .btn--ghost')?.click(); 1"); }
ok(deals.size > 1, `every game deals a new board (${deals.size} different of 5)`);
// Over a game left halfway, «Empezar» asks first and the second tap starts over
await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(200);
await b.evaluate("window.__doubleUp.swipe('left') || window.__doubleUp.swipe('right') || window.__doubleUp.swipe('up') || window.__doubleUp.swipe('down'); 1"); await sleep(300);
await b.go(SITE + '/double-up/'); await sleep(300);
await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(150);
ok(await b.active() === 'screen-intro' && await b.evaluate("document.getElementById('btn-start').textContent === '¿Empezar otra partida?'"), 'over another game left halfway, the first tap only asks');
await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(300);
ok(await b.active() === 'screen-play' && await b.evaluate('window.__doubleUp.state().moves === 0'), 'the second tap starts a new game');
await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(300);
await b.evaluate("document.getElementById('btn-give-up').click(); 1"); await sleep(100);
ok(await b.active() === 'screen-play', 'the first tap on «Terminar» only asks');
// (the feedback link comes from the third game on, once a day: a phone due for it)
await b.evaluate("localStorage.setItem('juegos-de-salon:buzon', JSON.stringify({ partidas: 5 })); 1");
await b.evaluate("document.getElementById('btn-give-up').click(); 1"); await sleep(400);
ok(await b.active() === 'screen-result', 'the second ends the game');
ok(await b.evaluate("!!document.querySelector('#screen-result .rk-resultado') && !!document.querySelector('#screen-result #btn-again')"), 'a game after the day\'s offers the ranking too');
ok(await b.until("!!document.querySelector('#screen-result #buzon-pie')", 6000), 'and keeps the feedback link');
ok(await b.evaluate("!document.getElementById('btn-today') && !!document.getElementById('btn-again')"), 'the result offers another game, and no «today» of its own');
ok(await b.evaluate("document.getElementById('result-title').textContent === 'Partida terminada'"), 'a game ended before a 16 says how it ended, not «¡Llegaste a 4!»');
await b.shot('result-other');
failures += await checkResult(b, 'double-up');

// Musical merges: each merge plays its tile's note, up a pentatonic from C4 (a 4 is C4, an 8 is D4); recorded through a
// stand-in AudioContext set before the first sound, so no audio device is needed
await b.go(SITE + '/double-up/'); await sleep(300);
await b.evaluate(`(() => { window.__freqs = [];
  class P { connect(n) { return n; } }
  class Osc extends P { constructor() { super(); this.frequency = { setValueAtTime: v => window.__freqs.push(Math.round(v * 10) / 10), exponentialRampToValueAtTime() {} }; } start() {} stop() {} }
  class Gain extends P { constructor() { super(); this.gain = { setValueAtTime() {}, exponentialRampToValueAtTime() {} }; } }
  window.AudioContext = class { constructor() { this.currentTime = 0; this.state = 'running'; this.sampleRate = 8000; this.destination = {}; }
    createOscillator() { return new Osc(); } createGain() { return new Gain(); } resume() { return Promise.resolve(); }
    createBuffer() { return { getChannelData: () => new Float32Array(8000) }; } createBufferSource() { return Object.assign(new P(), { start() {}, stop() {} }); }
    createBiquadFilter() { return Object.assign(new P(), { Q: {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } }); } };
  document.querySelector('#resume-slot .btn--ghost')?.click(); return 1; })()`);
await b.evaluate("document.getElementById('btn-start').click(); 1"); await sleep(300);
await b.evaluate(`(() => { let id = 1; const cells = [[2,2,4,4],[0,0,0,0],[0,0,0,0],[0,0,0,0]].flat().map(v => v ? { id: id++, v } : null);
  window.__doubleUp.set({ seed: 'notes', cells, luck: 5, nextId: id, score: 0, moves: 5, top: 4, reached: false, over: false }); window.__freqs = []; window.__doubleUp.swipe('left'); return 1; })()`);
const freqs = JSON.parse(await b.evaluate('JSON.stringify(window.__freqs)'));
ok(freqs.includes(261.6) && freqs.includes(293.7), `a merge into 4 plays C4 and into 8 plays D4 (${freqs.join(', ')})`);
ok(!freqs.includes(160), 'small merges do not play the explosion');

// Signed in, the record is said once, by the ranking, whose table already has this game (C-19, the owner 2026-12-24)
await b.go(SITE + '/double-up/?seed=once'); await b.evaluate("localStorage.clear(); 1"); await b.go(SITE + '/double-up/?seed=once'); await sleep(400);
await b.evaluate("import('/assets/js/jugador.js').then(m => m.jugador()).then(J => J.crear('Doble', '4321')).then(() => 1)");
for (const [mode, score] of [['seed', 500], ['other', 640]]) {   // the second is an «Otra partida»: it ranks like any other (2026-12-29)
  await b.evaluate(`(() => { window.__doubleUp.start('${mode}'); window.__doubleUp.set({ ...window.__doubleUp.state(), score: ${score}, moves: 30 }); window.__doubleUp.finish('ended'); return 1; })()`);
  await b.until("!!document.querySelector('#screen-result .rk-resultado p')", 8000);
}
ok(await b.evaluate("!document.getElementById('new-best') && /🏆/.test(document.querySelector('#screen-result .rk-resultado').textContent)"), 'signed in, only the ranking says the record');
ok(await b.until("/640/.test(document.querySelector('#screen-result .rk-ranking').textContent) && !/500/.test(document.querySelector('#screen-result .rk-ranking').textContent)", 8000), 'and its table already has this game');

// …from its first drawing: every text the result's table ever shows is written down, and the score just beaten (640)
// is never the player's, nor does «Cargando…» come back over a table already drawn (the owner, 2026-12-29)
await b.evaluate(`(() => { window.__drawn = [];
  const look = () => { const l = document.querySelector('#screen-result .rk-ranking .rk-lista'); if (l) { const t = l.textContent; if (t !== window.__drawn.at(-1)) window.__drawn.push(t); } };
  window.__doubleUp.start('seed'); document.getElementById('screen-result').replaceChildren();
  new MutationObserver(look).observe(document.getElementById('screen-result'), { childList: true, subtree: true });
  window.__doubleUp.set({ ...window.__doubleUp.state(), score: 720, moves: 30 }); window.__doubleUp.finish('ended'); return 1; })()`);
await b.until("window.__drawn.some(t => /720/.test(t))", 8000); await sleep(1200);
const drawn = JSON.parse(await b.evaluate('JSON.stringify(window.__drawn)'));
ok(drawn.findIndex(t => /Doble/.test(t)) >= 0 && !drawn.some(t => /640/.test(t)), `the table never shows the score just beaten (${drawn.map(t => t.slice(0, 40)).join(' → ')})`);
ok(!drawn.slice(drawn.findIndex(t => /720/.test(t))).some(t => !/720/.test(t)), 'nor goes back to «Cargando…» once drawn');

ok(!b.errors.length, 'no console errors' + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
b.close();
process.exit(failures ? 1 : 0);
