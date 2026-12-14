// Fotón (Photon; Espejos until 2026-12-08) end to end at /photon/ (out of the lab, behind flags/photon): its card, launched, sits in La Bodega; the cover has the
// tagline, three steps, the language toggle and a yellow Jugar in the first screen; Jugar starts stage 1
// with its difficulty, the tray and the clock running from 2:30; Encender with no mirrors
// leaves stars dark, says so and costs 10 s, keeping the beam faint; mirrors are dragged from the tray onto the board
// (a ghost over green or red cells, a cell above a finger), a tap turns one, a drag moves it and dragging
// it off removes it; Deshacer undoes; Borrar todo empties the board in one step Deshacer brings back; a fixed cell takes none, and neither does a full tray; a hint
// costs 20 s; stages are lit with their answers, placed by real taps: a summary per stage that stops
// the clock and gives time back (+1:00 at once, +0:45 after), then the next, harder up to Maestro above
// Experto; skipping asks first, costs 30 s and brings another board as hard; at 0:00 the result: the stages
// lit, a row per board, «Jugar otra vez», the share and the way back to the menu; the best is kept; the
// boards left dark show how they lit; a started game resumes after a reload; in English the cover is in English;
// at 320 px nothing scrolls sideways and the help fits one line; a clock that runs out ends the game; the prism tried as a
// prism with lit tips (flag photon-prism) opens on its board from the lab card's link.
// Prints ✗ if anything fails.
import fs from 'node:fs';
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { checkResult } from '../anatomy.mjs';
import { LOCALES } from '../../../public/photon/rules.js';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output('/tmp/photon-game');
fs.rmSync(`${OUT}/p`, { recursive: true, force: true }); fs.rmSync(`${OUT}/p320`, { recursive: true, force: true });   // a fresh phone: no best, Spanish
const b = await launch({ port: 0, dir: `${OUT}/p`, out: OUT, width: 390, height: 844 });
const ev = e => b.evaluate(e);
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const waitFor = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr)) return true; await sleep(100); } return false; };
const M = 'window.__photon';
// A tap in the middle of a cell, as a finger would (the canvas has the frame's room round the 6 × 8 cells)
const TAP = (c, r) => `(() => { const k = document.getElementById('canvas'), b = k.getBoundingClientRect(), u = b.width / 6.8;
  const o = { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', clientX: b.left + (${c} + 0.4 + 0.5) * u, clientY: b.top + (${r} + 0.4 + 0.5) * u };
  k.dispatchEvent(new PointerEvent('pointerdown', o)); k.dispatchEvent(new PointerEvent('pointerup', o)); return 1; })()`;
// Real drags, as Artefactos' script makes them: press on a mirror of the tray (a selector) or a cell of the
// board, a few moves, let go on a cell (null: off the board, below it); `hold` keeps the press for RELEASE
const AT = `(p => { const b = document.getElementById('canvas').getBoundingClientRect(), u = b.width / 6.8;
  return p ? [b.left + (p[0] + 0.4 + 0.5) * u, b.top + (p[1] + 0.4 + 0.5) * u] : [b.left + b.width / 2, b.bottom + 160]; })`;
const DRAG = (from, to, { hold = false, touch = false } = {}) => `(async () => {
  const at = ${AT}, w = t => new Promise(r => setTimeout(r, t)), k = document.getElementById('canvas');
  const src = typeof ${JSON.stringify(from)} === 'string' ? document.querySelector(${JSON.stringify(from)}) : k;
  const [x0, y0] = typeof ${JSON.stringify(from)} === 'string' ? (r => [r.left + r.width / 2, r.top + r.height / 2])(src.getBoundingClientRect()) : at(${JSON.stringify(from)});
  const [x1, y1] = at(${JSON.stringify(to)}), o = { bubbles: true, cancelable: true, pointerId: 7, pointerType: '${touch ? 'touch' : 'mouse'}' };
  src.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x0, clientY: y0 }));
  for (let i = 1; i <= 8; i++) { (document.elementFromPoint(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8) || document.body).dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x0 + (x1 - x0) * i / 8, clientY: y0 + (y1 - y0) * i / 8 })); await w(16); }
  ${hold ? '' : "document.body.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: x1, clientY: y1 }));"}
  return 1; })()`;
const RELEASE = to => `(() => { const [x, y] = ${AT}(${JSON.stringify(to)}); document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'mouse', clientX: x, clientY: y })); return 1; })()`;
const text = id => ev(`document.getElementById('${id}').textContent`);
const level = async () => JSON.parse(await ev(`JSON.stringify(${M}.level)`));
const mirrors = async () => JSON.parse(await ev(`JSON.stringify(${M}.mirrors)`));
/** Places a level's answer by taps: one for «/», two for «\». */
async function placeAnswer(L) { for (const [c, r, d] of L.solution) { await ev(TAP(c, r)); if (d) await ev(TAP(c, r)); await sleep(60); } }
const fire = () => ev(`document.getElementById('btn-fire').click(); 1`);
const summary = () => waitFor(`!document.getElementById('summary').hidden`, 9000);

await b.go(`${SITE}/labs/`);
// Launched for all (2026-12-12): its lab card moved to La Bodega, still pointing at the game (D-510)
ok(await waitFor(`document.querySelector('#bodega-mejoras #seccion-photon #btn-photon')?.getAttribute('href') === '../photon/'`, 6000), 'the launched card sits in La Bodega and points at /photon/');

await b.go(`${SITE}/photon/?test`, 1000);
ok(await waitFor(`!!document.getElementById('btn-play')?.textContent`), 'the cover has Jugar');
ok(await text('title') === '💫 Fotón' && await ev(`document.querySelectorAll('#title .titulo-icono').length`) === 1 && /^Fotón/.test(await ev(`document.title`)), 'the title: Fotón, its icon beside it once (C-22)');
ok(await text('tagline') === LOCALES.es.tagline, 'the tagline');
ok(await ev(`document.querySelectorAll('#steps li').length`) === 3, 'three steps under «Cómo se juega» (U-18)');
ok(await ev(`!!(document.getElementById('lang-slot').compareDocumentPosition(document.getElementById('btn-play')) & Node.DOCUMENT_POSITION_FOLLOWING)`), 'the language toggle comes before Jugar (C-5)');
ok(await ev(`document.getElementById('btn-play').getBoundingClientRect().bottom <= innerHeight`), 'Jugar in the first screen');
await sleep(2500);
ok(await ev(`(() => { const c = document.getElementById('demo'); return c.width > 0 && c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] > 0; })()`), 'the cover shows a board lighting itself');
// The expanded cover (the owner, 2026-12-09): the stage takes the room above the fold, and its demo stumbles and fixes it
// (within 16 px of the column: the room round the title, 2026-12-11, leaves it 8 to 10 px short, and fonts move it 2 px)
const stage = JSON.parse(await ev(`JSON.stringify({ w: Math.round(document.getElementById('demo').getBoundingClientRect().width), col: document.getElementById('s-cover').clientWidth, row: Math.round(document.querySelector('#s-cover .portada-acciones').getBoundingClientRect().bottom), vh: innerHeight })`));
ok(stage.w >= stage.col - 16 && stage.row <= stage.vh, `the cover's stage fills the column (${stage.w} of ${stage.col} px) with Empezar and Instrucciones · Entrar in the first screen (${stage.row} of ${stage.vh} px)`);
ok(await waitFor(`window.__photon.demo.beam?.ghost === true`, 30000), "the demo's last mirror goes in the wrong way and the light misses a star");
ok(await waitFor(`window.__photon.demo.beam?.done && window.__photon.demo.beam.tr.won`, 20000), 'then the hand turns it and every star lights');
ok(await ev(`(document.querySelector('#rk-slot .rk-seg') && [...document.querySelectorAll('#s-cover h2, #s-cover h3, #s-cover p')].some(e => e.textContent === 'Ranking de Fotón'))`), 'the cover shows Fotón\'s ranking, Semana · Siempre · Amigos (D-212)');
ok(await ev(`/Entrar/.test(document.getElementById('btn-cuenta')?.textContent || '') && !!document.getElementById('btn-instrucciones')`), 'and beside «📖 Instrucciones», «👤 Entrar» (C-8, cover-dialogs)');
// The instructions show themselves: three pictures, the first two drawn by the game's scene, moving
await ev(`document.getElementById('btn-instrucciones').click(); 1`); await sleep(700);
const howShot = `[...document.querySelectorAll('canvas.how-pic')].map(c => c.toDataURL().length).join()`;
const how0 = await ev(howShot); await sleep(900);
ok(await ev(`document.querySelectorAll('.how-pic').length`) === 3 && await ev(howShot) !== how0, 'the instructions\' three steps each have a picture, and they move');
await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.querySelector('dialog[open] .cerrar, dialog[open] button[aria-label]')?.click(); 1`); await sleep(400);
await b.shot('01-cover');

await ev(`document.getElementById('btn-play').click(); 1`);
ok(await waitFor(`document.getElementById('s-play').classList.contains('active')`), 'Jugar opens the board');
let L = await level();
ok(await text('stage') === 'Etapa 1' && await text('difficulty') === 'Fácil', 'stage 1, Fácil');
ok(await text('dots') === '' && /^2:(30|29)$/.test(await text('clock')), 'nothing lit yet, and the clock starts at 2:30');
ok(await ev(`document.querySelectorAll('#tray .tray-mirror').length`) === L.mirrors, `the tray shows the stage's mirrors (${L.mirrors})`);
ok(await ev(`document.getElementById('tray').getAttribute('aria-label')`) === `Espejos por poner: ${L.mirrors}`, 'and says how many are left');
const c0 = await text('clock');
ok(await waitFor(`document.getElementById('clock').textContent !== '${c0}'`, 5000), 'the clock runs');
ok(await text('message') === LOCALES.es.sayStart, 'the help says to drag a mirror onto the board');
await b.shot('02-stage-1');

// Encender with nothing placed: stars stay dark, the beam is left faint, and Encender only counts once on a double tap (C-14)
await ev(`document.getElementById('btn-fire').click(); document.getElementById('btn-fire').click(); 1`);
ok(await ev(`${M}.firing && document.getElementById('btn-fire').disabled`), 'while the light runs, Encender waits');
ok(await waitFor(`!${M}.firing && ${M}.beam?.ghost === true`, 9000), 'the light ran and its beam stays faint');
ok(await ev(`${M}.tries`) === 1, 'a double tap on Encender is one try (C-14)');
ok(await text('clock-delta') === '−0:10' && await ev(`${M}.game.left`) < 150000 - 10000, 'a miss costs 10 s, said by the clock (−0:10)');
ok(/^Falt(ó 1 estrella|aron \d estrellas)\. Mueve un espejo\.$/.test(await text('message')), `it says how many stars were left dark («${await text('message')}»)`);
await b.shot('03-missed');

// Placing by dragging, as Artefactos': from the tray onto the board, over a green cell where it fits and
// a red one where it does not; one tap turns it; dragged to another cell it moves; dragged off it goes
// back to the tray; Deshacer undoes each; on a touch screen the mirror floats a cell above the finger
const taken = [[L.emitter[0], L.emitter[1]], ...L.stars, ...L.rocks, ...L.solution.map(s => [s[0], s[1]])].map(x => x.join());
const frees = [];
for (let r = 7; r >= 0; r--) for (let c = 0; c < 6; c++) if (!taken.includes([c, r].join())) frees.push([c, r]);
const [free, free2] = [frees[0], frees.find(([c, r]) => r < frees[0][1] - 1)];
ok(await ev(`document.querySelectorAll('#tray .tray-mirror:not(:disabled)').length`) === L.mirrors, 'each mirror of the tray is there to drag');
await ev(DRAG('#tray .tray-mirror:not(:disabled)', free, { hold: true }));
ok(await ev(`${M}.dragging`) && await text('message') === LOCALES.es.sayDrop, 'dragged over a free cell, it says to let go');
await sleep(150); await b.shot('04-drag');
await ev(RELEASE(free));
ok(JSON.stringify(await mirrors()) === JSON.stringify([[...free, 0]]) && await ev(`${M}.beam === null`), 'let go, the mirror is placed «/» where it was let go, and the old beam goes');
ok(await text('message') === LOCALES.es.sayPlaced && !await ev(`${M}.dragging`), 'the help says a tap turns it');
ok(await ev(`document.getElementById('tray').getAttribute('aria-label')`) === `Espejos por poner: ${L.mirrors - 1}`, 'the tray has one less');
await ev(TAP(...free));
ok((await mirrors())[0][2] === 1 && await text('message') === LOCALES.es.sayTurned, 'a tap turns it to «\\», and the help says it can be dragged');
await ev(TAP(...free));
ok((await mirrors())[0][2] === 0, 'another tap turns it back');
await ev(TAP(...free));
await ev(DRAG(free, free2));
ok(JSON.stringify(await mirrors()) === JSON.stringify([[...free2, 1]]), 'dragged, it moves to the cell it is let go on, turned as it was');
await ev(DRAG(free2, [L.emitter[0], L.emitter[1]], { hold: true }));
ok(await text('message') === LOCALES.es.sayTaken, "over the lantern's cell it says it does not fit");
await ev(RELEASE([L.emitter[0], L.emitter[1]]));
ok(JSON.stringify(await mirrors()) === JSON.stringify([[...free2, 1]]), 'let go there, it stays where it was');
await ev(DRAG(free2, null, { hold: true }));
ok(await text('message') === LOCALES.es.sayDropOff, 'dragged off the board, it says letting go removes it');
await sleep(150); await b.shot('05-drag-off');
await ev(RELEASE(null));
ok((await mirrors()).length === 0 && await text('message') === LOCALES.es.sayRemoved, 'let go off the board, it goes back to the tray');
await ev(`document.getElementById('btn-undo').click(); 1`);
ok(JSON.stringify(await mirrors()) === JSON.stringify([[...free2, 1]]), 'Deshacer brings it back');
for (let i = 0; i < 6; i++) await ev(`document.getElementById('btn-undo').click(); 1`);
ok((await mirrors()).length === 0 && await ev(`document.getElementById('btn-undo').disabled`), 'undone to the empty board, Deshacer has nothing left');
await ev(DRAG('#tray .tray-mirror:not(:disabled)', [free[0], free[1] + 1], { touch: true }));
ok(JSON.stringify(await mirrors()) === JSON.stringify([[...free, 0]]), 'with a finger, the mirror floats a cell above it: let go one cell below, it lands on the cell above');
await ev(`document.getElementById('btn-undo').click(); 1`);
await ev(DRAG('#tray .tray-mirror:not(:disabled)', null));
ok((await mirrors()).length === 0, 'a mirror of the tray let go off the board places nothing');
await ev(TAP(L.emitter[0], L.emitter[1]));
ok((await mirrors()).length === 0 && await text('message') === LOCALES.es.sayTaken, 'the lantern\'s cell takes no mirror');
await placeAnswer(L);
await ev(TAP(...free));
ok((await mirrors()).length === L.mirrors && await text('message') === LOCALES.es.sayNoneLeft, 'with the tray empty, a tap on a free cell places nothing more');
// 🧹 Borrar todo: every mirror back to the tray in one step, and Deshacer brings them all back
ok(await text('btn-clear') === LOCALES.es.clearAll && !await ev(`document.getElementById('btn-clear').disabled`), 'with mirrors on the board, «🧹 Borrar todo» is on');
const before = JSON.stringify(await mirrors());
await ev(`document.getElementById('btn-clear').click(); 1`);
ok((await mirrors()).length === 0 && await text('message') === LOCALES.es.sayCleared && await ev(`document.getElementById('btn-clear').disabled`), 'Borrar todo empties the board, says Deshacer brings them back, and turns itself off');
ok(await ev(`document.querySelectorAll('#tray .tray-mirror:not(.used)').length`) === L.mirrors, 'every mirror is back in the tray');
await b.shot('05b-cleared');
await ev(`document.getElementById('btn-undo').click(); 1`);
ok(JSON.stringify(await mirrors()) === before, 'one Deshacer puts every mirror back where it was');
ok(await ev(`document.getElementById('tray').getAttribute('aria-label')`) === 'Espejos por poner: 0' && await ev(`document.querySelectorAll('#tray .tray-mirror:not(:disabled)').length`) === 0, 'the tray says none are left, and has none to drag');

// Stage 1 lit on the second try: 45 s back, the clock stops under the summary
const left1 = await ev(`${M}.game.left`);
await fire();
await sleep(500); await b.shot('05-beam');
ok(await summary(), 'the answer lights the stage: its summary opens');
ok(await text('summary-title') === '¡Etapa 1 iluminada!' && await text('summary-stars') === '+0:45', 'stage 1 lit on the second try: +0:45');
ok(await ev(`${M}.game.left`) > left1 + 40000 && await text('clock-delta') === '+0:45', 'and the clock takes the 45 s (+0:45 by it)');
ok(/^En 2 intentos\. En \d:\d\d\.$/.test(await text('summary-line')), `its line: tries and time («${await text('summary-line')}»)`);
const c1 = await text('clock'); await sleep(1300);
ok(await text('clock') === c1, 'the summary stops the clock');
ok(await ev(`getComputedStyle(document.getElementById('controls')).display`) === 'none', 'only the summary speaks: Encender and the helpers step aside');
ok(await ev(`document.getElementById('summary').getBoundingClientRect().top >= document.getElementById('board').getBoundingClientRect().bottom`), 'the summary sits under the board: the lit stars stay in view');
// Left here, with the summary open, the game goes on at stage 2 (not stage 1 again)
ok(await ev(`(() => { const s = JSON.parse(localStorage.getItem('juegos-de-salon:photon:session')).state; return s.done.length === 1 && s.done[0].ok; })()`), 'the passed stage is saved before Siguiente');
await b.shot('06-summary');

// A double tap on «Siguiente etapa» moves one stage (C-14)
await ev(`document.getElementById('btn-next').click(); document.getElementById('btn-next').click(); 1`); await sleep(300);
ok(await text('stage') === 'Etapa 2' && await text('difficulty') === 'Fácil +', 'a double tap on Siguiente moves one stage: 2, Fácil +');
ok(await text('dots') === '💫 1', 'the header counts the stages lit');

// Stage 2 with a hint: 20 s, once
L = await level();
// With no more time left than a hint or a skip costs, they are refused and the game goes on (the owner, 2026-12-12)
{
  const keep = await ev(`${M}.game.left`);
  await ev(`${M}.game.left = 15000; 1`);
  await ev(`document.getElementById('btn-hint').click(); 1`);
  ok(await text('message') === LOCALES.es.noTimeHint && await ev(`${M}.game.left`) > 14000 && !(await ev(`${M}.game.over`)), 'with 0:15 left a new hint is refused («Te falta tiempo para la pista»), the clock untouched, the game on');
  await ev(`document.getElementById('btn-skip').click(); 1`);
  ok(await text('message') === LOCALES.es.noTimeSkip && await ev(`${M}.game.left`) > 14000 && !(await ev(`${M}.game.over`)) && await text('btn-skip') === LOCALES.es.skip, 'and a skip too, refused before it asks to confirm');
  await ev(`${M}.game.left = ${keep}; 1`);
}
let lh = await ev(`${M}.game.left`);
await ev(`document.getElementById('btn-hint').click(); 1`);
ok(await text('message') === LOCALES.es.sayHint && await ev(`${M}.game.left`) <= lh - 20000, 'Pista lights a cell, says it costs 20 s and takes them');
// …and the cost pops out of the hint's cell, rises and goes (flag photon-cost-pop, held lab: on with the lab key)
ok(await ev(`(() => { const p = document.querySelector('#board .cost-pop'); if (!p) return false; return p.textContent === '−0:20'; })()`), 'the hint\'s «−0:20» pops out on the board');
await sleep(300); await b.shot('07-hint');
ok(await waitFor(`!document.querySelector('#board .cost-pop')`, 3500), 'and goes away');
lh = await ev(`${M}.game.left`);
await ev(`document.getElementById('btn-hint').click(); 1`);
ok(await ev(`${M}.game.left`) > lh - 2000, 'the same hint asked again costs nothing more');
await placeAnswer(L); await fire();
ok(await summary() && await text('summary-stars') === '+1:00', 'stage 2 on the first try (with a hint): +1:00');
await ev(`document.getElementById('btn-next').click(); 1`); await sleep(300);

// Stages 3, 4, 5 and 6 on the first try: harder up to Experto, twice
for (let s = 3; s <= 6; s++) {
  L = await level();
  const tier = Math.min(s, 5);
  ok(await text('stage') === `Etapa ${s}` && await text('difficulty') === LOCALES.es.difficulty[tier], `stage ${s}: ${LOCALES.es.difficulty[tier]}`);
  if (s <= 5 && LOCALES.es.meet[s]) ok(await text('message') === LOCALES.es.meet[s], `stage ${s} says what its new piece does`);
  await placeAnswer(L); await sleep(200);
  if (s === 5) await b.shot('08-stage-5');
  await fire();
  if (s === 5) { await sleep(900); await b.shot('09-stage-5-beam'); }
  ok(await summary() && await text('summary-stars') === '+1:00', `stage ${s} lit on the first try: +1:00`);
  await ev(`document.getElementById('btn-next').click(); 1`); await sleep(300);
}
ok(await text('stage') === 'Etapa 7' && await text('difficulty') === 'Maestro' && await text('dots') === '💫 6', 'stage 7 is Maestro, above Experto, six lit');

// Skipping asks first (U-15), costs 30 s and brings another board as hard; the stage keeps its number
const id7 = (await level()).id, ls = await ev(`${M}.game.left`);
await ev(`document.getElementById('btn-skip').click(); 1`);
ok(await text('btn-skip') === LOCALES.es.sure && await text('message') === LOCALES.es.skipAsk && (await level()).id === id7, 'Saltar asks first, and the help says what it costs');
await ev(`document.getElementById('btn-skip').click(); 1`); await sleep(200);
ok((await level()).id !== id7 && await text('stage') === 'Etapa 7' && await text('difficulty') === 'Maestro' && await text('message') === LOCALES.es.saySkipped, 'the second tap skips: another Maestro board, still stage 7');
ok(await text('announce-difficulty') === `Maestro\n${LOCALES.es.otherBoard}`, 'and the board says it is another one, the stage keeping its number: «Maestro», «Otro tablero» under it');
ok(await ev(`${M}.game.left`) <= ls - 29000, 'and the clock pays 30 s');

// The clock at 0:00 ends the game: the result (C-19)
await ev(`${M}.game.left = 300; 1`);
ok(await waitFor(`document.getElementById('s-result').classList.contains('active')`, 4000), 'the clock at 0:00 opens the result');
const score = Number(await text('result-score'));
ok(score === 6 && await text('result-stamp') === '🏆 ¡Nuevo récord!' && await text('result-line') === '6 etapas iluminadas', `six stages lit, a new best (${score})`);
ok(await ev(`document.querySelectorAll('#result-table tbody tr').length`) === 9, 'a row for the start, one per board: six lit, one skipped, the one the clock ended');
ok(await ev(`!document.getElementById('solution').hidden && document.querySelectorAll('#solution-tabs .chip').length`) === 2, 'the two boards left dark show how they lit, one tab each');
// …and the board keeps its size and draws: its canvas once grew a little every frame at 390 px and showed blank (2026-12-12)
const solBox = () => ev(`(() => { const r = document.querySelector('.solution-board').getBoundingClientRect(); return Math.round(r.height) + ',' + Math.round(r.width * 8.8 / 6.8); })()`);
const solA = await solBox(); await sleep(1200); const solB = await solBox();
ok(solA === solB && solA.split(',')[0] === solA.split(',')[1], `the board that shows how a stage lit keeps its size (${solA} → ${solB}, height , width's share)`);
ok(await waitFor(`(() => { const c = document.getElementById('solution-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 40) if (d[i] > 0) return true; return false; })()`, 3000), 'and it draws');
ok(await ev(`!!document.querySelector('#result-share #btn-compartir-resultado')`), 'the result can be shared (C-7)');
ok(await ev(`document.getElementById('btn-fin-menu')?.getAttribute('href')`) === '../', 'the result goes back to the menu (C-19)');
ok(await ev(`!!document.querySelector('#result-ranking .rk-seg')`), 'the result shows the ranking\'s table under the detail (C-19)');
ok(await ev(`(() => { const ids = [...document.querySelectorAll('#s-result > *')].map(e => e.id); return ids.indexOf('btn-again') < ids.indexOf('result-exits') && ids.indexOf('result-exits') < ids.indexOf('result-ranking'); })()`), 'in C-19\'s order: the actions, the exits, then the detail and the rankings');
ok(await ev(`(() => { const r = document.getElementById('result-exits').getBoundingClientRect(); return r.bottom <= innerHeight; })()`), 'the exits show without scrolling (C-19)');
ok(await ev(`JSON.parse(localStorage.getItem('juegos-de-salon:photon:record-solo')).best`) === score && await ev(`localStorage.getItem('juegos-de-salon:photon:session')`) === null, 'the best is kept and the finished game is not offered again');
await b.shot('10-result');
// The result's anatomy (C-22): its blocks in the canon's order, on the page as it renders
failures += await checkResult(b, 'photon');

// Jugar otra vez: a new game at 2:30; four skips spend 2:00, the fifth is refused (a skip never ends the game, the
// owner 2026-12-12), and the clock runs out on its own: nothing lit
await ev(`document.getElementById('btn-again').click(); 1`); await sleep(400);
ok(await text('stage') === 'Etapa 1' && /^2:(30|29)$/.test(await text('clock')), 'Jugar otra vez starts a new game at 2:30');
for (let k = 0; k < 5; k++) { await ev(`document.getElementById('btn-skip').click(); document.getElementById('btn-skip').click(); 1`); await sleep(200); }
ok(await text('message') === LOCALES.es.noTimeSkip && !(await ev(`${M}.game.over`)) && (await level()).tier === 1, 'four skips spend 2:00; the fifth, with 0:30 or less left, is refused and the game goes on');
await ev(`${M}.game.left = 1500; 1`);
ok(await waitFor(`document.getElementById('s-result').classList.contains('active')`, 8000) && await text('result-score') === '0' && await text('result-stamp') === '⏱️ ¡Se acabó el tiempo!', 'then the clock runs out: 0 stages, «¡Se acabó el tiempo!»');
ok(await ev(`!document.getElementById('solution').hidden && document.querySelectorAll('#solution-tabs .chip').length`) === 5 && await text('solution-title') === 'Así se iluminaba la etapa 1', 'the result shows how each board lit, one tab each');
ok(await text('result-best') === `Tu récord: ${score}`, 'the best stays');
await sleep(2500); await b.shot('11-result-dark');

// A started game resumes after a reload (C-6); the cover shows the best
await ev(`document.getElementById('btn-again').click(); 1`); await sleep(300);
L = await level(); await placeAnswer(L); await fire(); await summary();
// left with stage 1's summary open, before Siguiente: the game goes on at stage 2, never stage 1 again.
// And as a phone from before the rename (Espejos, C-20): the best and the game under the old keys move over
await ev(`(() => { for (const k of ['record-solo', 'session']) { const n = 'juegos-de-salon:photon:' + k; localStorage.setItem('juegos-de-salon:mirrors:' + k, localStorage.getItem(n)); localStorage.removeItem(n); } return 1; })()`);
await b.go(`${SITE}/photon/?test`, 1200);
ok(await ev(`localStorage.getItem('juegos-de-salon:mirrors:record-solo') === null && localStorage.getItem('juegos-de-salon:mirrors:session') === null && !!localStorage.getItem('juegos-de-salon:photon:session')`), 'what a phone kept as Espejos moves to Fotón\'s keys once (C-20)');
ok(await ev(`!document.getElementById('best') && !document.getElementById('best-chip')`), 'the cover shows no best pill: its ranking says it (the owner, 2026-12-09)');
ok(await ev(`document.querySelector('#resume-slot .resume-title')?.textContent`) === 'Tienes una partida sin terminar (etapa 2).', 'the cover offers the game left at stage 2');
await b.shot('12-resume');
await ev(`document.getElementById('btn-resume').click(); 1`); await sleep(300);
ok(await text('stage') === 'Etapa 2' && await text('dots') === '💫 1', 'Continuar goes back to stage 2 with stage 1 lit');

// The clock at 0:00 ends the game where it is
await ev(`${M}.game.left = 400; 1`);
ok(await waitFor(`document.getElementById('s-result').classList.contains('active')`, 4000) && await text('result-stamp') === '⏱️ ¡Se acabó el tiempo!', 'a clock that runs out ends the game: «¡Se acabó el tiempo!»');

// English and Portuguese
for (const [lang, title] of [['en', 'Photon'], ['pt', 'Fóton']]) {
  await b.go(`${SITE}/photon/?test&lang=${lang}`, 1200);
  ok(await text('title') === `💫 ${title}` && await text('btn-play') === LOCALES[lang].play && await text('tagline') === LOCALES[lang].tagline, `in ${lang} the cover is in ${lang}`);
}
ok(!b.errors.length, 'no console errors' + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
b.close();

// 320 px: nothing scrolls sideways, the board and every button fit the first screen (the player agent found the helpers under the fold), every help line fits one line in every language
const n = await launch({ port: 0, dir: `${OUT}/p320`, out: OUT, width: 320, height: 568 });
for (const lang of ['es', 'en', 'pt']) {
  await n.go(`${SITE}/photon/?test&lang=${lang}`, 1200);
  ok(await n.evaluate(`document.getElementById('btn-play').getBoundingClientRect().bottom <= innerHeight`), `320 px, ${lang}: Jugar in the first screen (U-39)`);
  const sw = await n.evaluate(`Math.round(document.getElementById('demo').getBoundingClientRect().width)`);
  // (only the first load: the next ones offer the game just started, which takes that room, and the stage keeps its own size)
  if (lang === 'es') ok(sw > 130, `320 × 568: the stage takes the room left above the fold (${sw} px wide; 102 before)`);
  await n.evaluate(`document.getElementById('btn-play').click(); 1`); await sleep(500);
  ok(await n.evaluate(`document.documentElement.scrollWidth <= innerWidth`), `320 px, ${lang}: no sideways scroll on the board`);
  // (measured once the fonts have loaded: the fallback font is taller)
  await n.evaluate(`document.fonts.ready.then(() => 1)`);
  ok(await (async () => { for (let t = 0; t < 3000; t += 100) { if (await n.evaluate(`document.getElementById('btn-skip').getBoundingClientRect().bottom <= innerHeight`)) return true; await sleep(100); } return false; })(), `320 px, ${lang}: the board, Encender and the three helpers fit the first screen`);
  const T = LOCALES[lang], lines = [T.sayStart, T.sayPlaced, T.sayTurned, T.sayDrop, T.sayDropOff, T.sayToBoard, T.sayRemoved, T.sayNoneLeft, T.sayTaken, T.sayUndone, T.sayHint, T.sayNoHint, T.noTimeHint, T.noTimeSkip, T.saySkipped, T.skipAsk, ...T.meet.filter(Boolean), T.missed[0], T.missed[1].replace('{n}', 5)];
  const cut = JSON.parse(await n.evaluate(`(() => { const m = document.getElementById('message'); return JSON.stringify(${JSON.stringify(lines)}.filter(t => { m.textContent = t; return m.scrollWidth > m.clientWidth; })); })()`));
  ok(!cut.length, `320 px, ${lang}: every help line fits one line${cut.length ? ` (cut: ${cut.join(' | ')})` : ''}`);
  ok(await n.evaluate(`[...document.querySelectorAll('.tools-row .btn, #btn-fire')].every(x => x.scrollWidth <= x.clientWidth + 1)`), `320 px, ${lang}: every button's label fits`);
  await n.evaluate(`document.getElementById('btn-skip').click(); 1`);
  ok(await n.evaluate(`(x => x.scrollWidth <= x.clientWidth + 1)(document.getElementById('btn-skip'))`), `320 px, ${lang}: Saltar's «${LOCALES[lang].sure}» fits too`);
  ok(await n.evaluate(`(() => { const t = [...document.querySelectorAll('#tray .tray-mirror')], r = t[0]?.getBoundingClientRect(); return t.length === 1 && r.width >= 44 && r.height >= 44; })()`), `320 × 568, ${lang}: the tray is one mirror of 44 px beside Encender`);
  if (lang === 'es') await n.shot('13-320');
  // A stage lit on the shortest phone: «Siguiente etapa ›» in the first screen, the summary compact (the player agent, 2026-12-12)
  if (lang === 'es') {
    await n.evaluate(`(() => { const P = window.__photon; for (const [c, r, d] of P.level.solution) { P.tap(c, r); if (d) P.tap(c, r); } P.fire(); return 1; })()`);
    await n.until(`!document.getElementById('summary').hidden`, 15000); await sleep(800);
    ok(await n.evaluate(`document.getElementById('btn-next').getBoundingClientRect().bottom <= innerHeight && scrollY === 0`), '320 × 568: a stage lit, «Siguiente etapa ›» in the first screen');
    await n.shot('14-320-lit');
  }
}
// The prism's tips lit where the light leaves (flag photon-prism, held off): the lab card's link opens a new game
// on its board, and the light run through it lights its tips without an error
n.flags({ 'photon-prism': 'all' });
await n.go(`${SITE}/photon/?stage=4&board=t4-2&prism=pairs&lang=es`, 1200);
ok(await n.until(`window.__photon?.level?.id === 't4-2'`, 6000), 'photon-prism: ?stage=4&board=t4-2 opens that board');
await n.evaluate(`(() => { const P = window.__photon; for (const [c, r, d] of P.level.solution) { P.tap(c, r); if (d) P.tap(c, r); } P.fire(); return 1; })()`);
await sleep(1500); await n.shot('15-prism-tips');
ok(!n.errors.length, '320 px: no console errors' + (n.errors.length ? ': ' + n.errors[0].slice(0, 160) : ''));
n.close();
process.exit(failures ? 1 : 0);
