// Espejos (Mirrors) in the lab end to end, at /labs/mirrors/: the lab offers it; the cover has the
// tagline, three steps, the language toggle and a yellow Jugar in the first screen; Jugar starts stage 1
// of 5 with its difficulty, the five dots, the tray and the clock running; Encender with no mirrors
// leaves stars dark and says so, keeping the beam faint; a tap places a mirror, a second turns it, a
// third takes it back; Deshacer undoes; a fixed cell takes none, and neither does a full tray; a hint
// costs a star; each of the five stages is lit with its answer, placed by real taps: a summary per stage
// that stops the clock, then the next; after the fifth, the result: the total, a row per stage, the
// speed, «Jugar otra vez», the share and the way back to the lab; the best is kept; a game given up
// shows how each stage lit; a started game resumes after a reload; in English the cover is in English;
// at 320 px nothing scrolls sideways and the help fits one line; a clock that runs out ends the game.
// Prints ✗ if anything fails.
import fs from 'node:fs';
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { LOCALES } from '../../../public/labs/mirrors/rules.js';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output('/tmp/mirrors-game');
fs.rmSync(`${OUT}/p`, { recursive: true, force: true }); fs.rmSync(`${OUT}/p320`, { recursive: true, force: true });   // a fresh phone: no best, Spanish
const b = await launch({ port: 0, dir: `${OUT}/p`, out: OUT, width: 390, height: 844 });
const ev = e => b.evaluate(e);
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const waitFor = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr)) return true; await sleep(100); } return false; };
const M = 'window.__mirrors';
// A tap in the middle of a cell, as a finger would (the canvas has the frame's room round the 6 × 8 cells)
const TAP = (c, r) => `(() => { const k = document.getElementById('canvas'), b = k.getBoundingClientRect(), u = b.width / 6.8;
  const o = { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', clientX: b.left + (${c} + 0.4 + 0.5) * u, clientY: b.top + (${r} + 0.4 + 0.5) * u };
  k.dispatchEvent(new PointerEvent('pointerdown', o)); k.dispatchEvent(new PointerEvent('pointerup', o)); return 1; })()`;
const text = id => ev(`document.getElementById('${id}').textContent`);
const level = async () => JSON.parse(await ev(`JSON.stringify(${M}.level)`));
const mirrors = async () => JSON.parse(await ev(`JSON.stringify(${M}.mirrors)`));
/** Places a level's answer by taps: one for «/», two for «\». */
async function placeAnswer(L) { for (const [c, r, d] of L.solution) { await ev(TAP(c, r)); if (d) await ev(TAP(c, r)); await sleep(60); } }
const fire = () => ev(`document.getElementById('btn-fire').click(); 1`);
const summary = () => waitFor(`!document.getElementById('summary').hidden`, 9000);

await b.go(`${SITE}/labs/`);
ok(await ev(`document.querySelector('#activos #seccion-mirrors #btn-mirrors')?.getAttribute('href')`) === 'mirrors/', 'the lab offers Espejos among the games on trial');

await b.go(`${SITE}/labs/mirrors/?test`, 1000);
ok(await waitFor(`!!document.getElementById('btn-play')?.textContent`), 'the cover has Jugar');
ok(await text('title') === 'Espejos' && /^Espejos/.test(await ev(`document.title`)), 'the title: Espejos');
ok(await text('tagline') === LOCALES.es.tagline, 'the tagline');
ok(await ev(`document.querySelectorAll('#steps li').length`) === 3, 'three steps under «Cómo se juega» (U-18)');
ok(await ev(`!!(document.getElementById('lang-slot').compareDocumentPosition(document.getElementById('btn-play')) & Node.DOCUMENT_POSITION_FOLLOWING)`), 'the language toggle comes before Jugar (C-5)');
ok(await ev(`document.getElementById('btn-play').getBoundingClientRect().bottom <= innerHeight`), 'Jugar in the first screen');
await sleep(2500);
ok(await ev(`(() => { const c = document.getElementById('demo'); return c.width > 0 && c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] > 0; })()`), 'the cover shows a board lighting itself');
await b.shot('01-cover');

await ev(`document.getElementById('btn-play').click(); 1`);
ok(await waitFor(`document.getElementById('s-play').classList.contains('active')`), 'Jugar opens the board');
let L = await level();
ok(await text('stage') === 'Etapa 1 de 5' && await text('difficulty') === 'Fácil', 'stage 1 of 5, Fácil');
ok(await ev(`document.querySelectorAll('#dots span').length`) === 5 && await ev(`document.querySelectorAll('#dots .now').length`) === 1, 'five dots, the first in play');
ok(await ev(`document.querySelectorAll('#tray canvas').length`) === L.mirrors, `the tray shows the stage's mirrors (${L.mirrors})`);
ok(await ev(`document.getElementById('tray').getAttribute('aria-label')`) === `Espejos por poner: ${L.mirrors}`, 'and says how many are left');
const c0 = await text('clock');
ok(await waitFor(`document.getElementById('clock').textContent !== '${c0}'`, 5000), 'the clock runs');
ok(await text('message') === LOCALES.es.sayStart, 'the help says where to tap');
await b.shot('02-stage-1');

// Encender with nothing placed: stars stay dark, the beam is left faint, and Encender only counts once on a double tap (C-14)
await ev(`document.getElementById('btn-fire').click(); document.getElementById('btn-fire').click(); 1`);
ok(await ev(`${M}.firing && document.getElementById('btn-fire').disabled`), 'while the light runs, Encender waits');
ok(await waitFor(`!${M}.firing && ${M}.beam?.ghost === true`, 9000), 'the light ran and its beam stays faint');
ok(await ev(`${M}.tries`) === 1, 'a double tap on Encender is one try (C-14)');
ok(/^Falt(ó 1 estrella|aron \d estrellas)\. Mueve un espejo\.$/.test(await text('message')), `it says how many stars were left dark («${await text('message')}»)`);
await b.shot('03-missed');

// A tap places, a second turns, a third removes; Deshacer brings it back
const taken = [[L.emitter[0], L.emitter[1]], ...L.stars, ...L.rocks, ...L.solution.map(s => [s[0], s[1]])].map(x => x.join());
let free = null;
for (let r = 7; r >= 0 && !free; r--) for (let c = 0; c < 6 && !free; c++) if (!taken.includes([c, r].join())) free = [c, r];
await ev(TAP(...free));
ok(JSON.stringify(await mirrors()) === JSON.stringify([[...free, 0]]) && await ev(`${M}.beam === null`), 'a tap on a free cell places a «/» mirror, and the old beam goes');
ok(await text('message') === LOCALES.es.sayPlaced, 'the help says a tap turns it');
await ev(TAP(...free));
ok((await mirrors())[0][2] === 1 && await text('message') === LOCALES.es.sayTurned, 'a second tap turns it to «\\»');
await sleep(350); await b.shot('04-mirror');
await ev(TAP(...free));
ok((await mirrors()).length === 0 && await text('message') === LOCALES.es.sayRemoved, 'a third tap takes it back to the tray');
await ev(`document.getElementById('btn-undo').click(); 1`);
ok(JSON.stringify(await mirrors()) === JSON.stringify([[...free, 1]]), 'Deshacer brings it back, turned');
await ev(`document.getElementById('btn-undo').click(); document.getElementById('btn-undo').click(); document.getElementById('btn-undo').click(); 1`);
ok((await mirrors()).length === 0 && await ev(`document.getElementById('btn-undo').disabled`), 'undone to the empty board, Deshacer has nothing left');
await ev(TAP(L.emitter[0], L.emitter[1]));
ok((await mirrors()).length === 0 && await text('message') === LOCALES.es.sayTaken, 'the lantern\'s cell takes no mirror');
await placeAnswer(L);
await ev(TAP(...free));
ok((await mirrors()).length === L.mirrors && await text('message') === LOCALES.es.sayNoneLeft, 'with the tray empty, a free cell takes no more');
ok(await ev(`document.getElementById('tray').getAttribute('aria-label')`) === 'Espejos por poner: 0', 'the tray says none are left');

// Stage 1 lit on the second try: two stars, the clock stops under the summary
await fire();
await sleep(500); await b.shot('05-beam');
ok(await summary(), 'the answer lights the stage: its summary opens');
ok(await text('summary-title') === '¡Etapa 1 iluminada!' && await text('summary-stars') === '★★☆', 'stage 1 lit on the second try: ★★☆');
ok(/^En 2 intentos\. En \d:\d\d\. \+13$/.test(await text('summary-line')), `its line: tries, time, points («${await text('summary-line')}»)`);
const c1 = await text('clock'); await sleep(1300);
ok(await text('clock') === c1, 'the summary stops the clock');
ok(await ev(`getComputedStyle(document.getElementById('controls')).display`) === 'none', 'only the summary speaks: Encender and the helpers step aside');
ok(await ev(`document.getElementById('summary').getBoundingClientRect().top >= document.getElementById('board').getBoundingClientRect().bottom`), 'the summary sits under the board: the lit stars stay in view');
// Left here, with the summary open, the game goes on at stage 2 (not stage 1 again)
ok(await ev(`(() => { const s = JSON.parse(localStorage.getItem('juegos-de-salon:mirrors:session')).state; return s.at === 0 && s.done.length === 1; })()`), 'the passed stage is saved before Siguiente');
await b.shot('06-summary');

// A double tap on «Siguiente etapa» moves one stage (C-14)
await ev(`document.getElementById('btn-next').click(); document.getElementById('btn-next').click(); 1`); await sleep(300);
ok(await text('stage') === 'Etapa 2 de 5' && await text('difficulty') === 'Fácil +', 'a double tap on Siguiente moves one stage: 2 of 5, Fácil +');
ok(await ev(`document.querySelectorAll('#dots .ok').length`) === 1, 'the first dot is green');

// Stage 2 with a hint: one star less
L = await level();
await ev(`document.getElementById('btn-hint').click(); 1`);
ok(await text('message') === LOCALES.es.sayHint, 'Pista lights a cell and says it costs a star');
await sleep(300); await b.shot('07-hint');
await ev(`document.getElementById('btn-hint').click(); 1`);
await placeAnswer(L); await fire();
ok(await summary() && await text('summary-stars') === '★★☆', 'stage 2 on the first try with one hint (asked twice, paid once): ★★☆');
await ev(`document.getElementById('btn-next').click(); 1`); await sleep(300);

// Stages 3, 4 and 5 on the first try
for (let s = 3; s <= 5; s++) {
  L = await level();
  ok(await text('stage') === `Etapa ${s} de 5` && await text('difficulty') === LOCALES.es.difficulty[s], `stage ${s}: ${LOCALES.es.difficulty[s]}`);
  if (LOCALES.es.meet[s]) ok(await text('message') === LOCALES.es.meet[s], `stage ${s} says what its new piece does`);
  await placeAnswer(L); await sleep(200);
  if (s === 5) await b.shot('08-stage-5');
  await fire();
  if (s === 5) { await sleep(900); await b.shot('09-stage-5-beam'); }
  ok(await summary() && await text('summary-stars') === '★★★', `stage ${s} lit on the first try: ★★★`);
  if (s === 5) ok(await text('btn-next') === 'Ver el resultado ›', 'after the fifth, the summary leads to the result');
  await ev(`document.getElementById('btn-next').click(); 1`); await sleep(300);
}

// The result (C-19)
ok(await waitFor(`document.getElementById('s-result').classList.contains('active')`), 'the result opens');
const score = Number(await text('result-score'));
ok(score === 13 + 13 + 15 * 3 + 10, `the total: 13 + 13 + 45 + 10 for speed = 81 (${score})`);
ok(await text('result-stamp') === '🏆 ¡Nuevo récord!' && await text('result-line') === '5 de 5 etapas iluminadas.', 'a new best, five of five');
ok(await ev(`document.querySelectorAll('#result-table tbody tr').length`) === 7, 'a row per stage, the speed and the total');
ok(await ev(`document.getElementById('solution').hidden`), 'nothing left dark: no answers to show');
ok(await ev(`!!document.querySelector('#result-share #btn-compartir-resultado')`), 'the result can be shared (C-7)');
ok(await ev(`!!document.querySelector('#result-exits a[href$="labs/"]')`), 'the result goes back to the lab (C-19)');
ok(await ev(`JSON.parse(localStorage.getItem('juegos-de-salon:mirrors:record-solo')).best`) === score && await ev(`localStorage.getItem('juegos-de-salon:mirrors:session')`) === null, 'the best is kept and the finished game is not offered again');
await b.shot('10-result');

// Jugar otra vez, every stage given up (two taps each): the result shows how each one lit
await ev(`document.getElementById('btn-again').click(); 1`); await sleep(400);
ok(await text('stage') === 'Etapa 1 de 5' && await text('clock') >= '5:58', 'Jugar otra vez starts a new game with a full clock');
await ev(`document.getElementById('btn-give-up').click(); 1`);
ok(await text('btn-give-up') === '¿Seguro?' && await text('stage') === 'Etapa 1 de 5', 'Rendirse asks first (U-15)');
await ev(`document.getElementById('btn-give-up').click(); 1`); await sleep(200);
ok(await text('stage') === 'Etapa 2 de 5' && await ev(`document.querySelectorAll('#dots .no').length`) === 1, 'the second tap gives the stage up: a red dot, stage 2');
for (let s = 2; s <= 5; s++) { await ev(`document.getElementById('btn-give-up').click(); document.getElementById('btn-give-up').click(); 1`); await sleep(200); }
ok(await waitFor(`document.getElementById('s-result').classList.contains('active')`) && await text('result-score') === '0', 'five given up: 0 points');
ok(await ev(`!document.getElementById('solution').hidden && document.querySelectorAll('#solution-tabs .chip').length`) === 5 && await text('solution-title') === 'Así se iluminaba la etapa 1', 'the result shows how each stage lit, one tab each');
ok(await text('result-best') === `Tu récord: ${score}`, 'the best stays');
await sleep(2500); await b.shot('11-result-dark');

// A started game resumes after a reload (C-6); the cover shows the best
await ev(`document.getElementById('btn-again').click(); 1`); await sleep(300);
L = await level(); await placeAnswer(L); await fire(); await summary();
// left with stage 1's summary open, before Siguiente: the game goes on at stage 2, never stage 1 again
await b.go(`${SITE}/labs/mirrors/?test`, 1200);
ok(await text('best-chip') === `🏆 Récord: ${score}`, 'the cover shows the best');
ok(await ev(`document.querySelector('#resume-slot .resume-title')?.textContent`) === 'Tienes una partida sin terminar (etapa 2 de 5).', 'the cover offers the game left at stage 2');
await b.shot('12-resume');
await ev(`document.getElementById('btn-resume').click(); 1`); await sleep(300);
ok(await text('stage') === 'Etapa 2 de 5' && await ev(`document.querySelectorAll('#dots .ok').length`) === 1, 'Continuar goes back to stage 2 with stage 1 lit');

// The clock at 0:00 ends the game where it is
await ev(`${M}.game.left = 400; 1`);
ok(await waitFor(`document.getElementById('s-result').classList.contains('active')`, 4000) && await text('result-stamp') === '⏱️ ¡Se acabó el tiempo!', 'a clock that runs out ends the game: «¡Se acabó el tiempo!»');

// English and Portuguese
for (const [lang, title] of [['en', 'Mirrors'], ['pt', 'Espelhos']]) {
  await b.go(`${SITE}/labs/mirrors/?test&lang=${lang}`, 1200);
  ok(await text('title') === title && await text('btn-play') === LOCALES[lang].play && await text('tagline') === LOCALES[lang].tagline, `in ${lang} the cover is in ${lang}`);
}
ok(!b.errors.length, 'no console errors' + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
b.close();

// 320 px: nothing scrolls sideways, the board and every button fit the first screen (the player agent found the helpers under the fold), every help line fits one line in every language
const n = await launch({ port: 0, dir: `${OUT}/p320`, out: OUT, width: 320, height: 568 });
for (const lang of ['es', 'en', 'pt']) {
  await n.go(`${SITE}/labs/mirrors/?test&lang=${lang}`, 1200);
  ok(await n.evaluate(`document.getElementById('btn-play').getBoundingClientRect().bottom <= innerHeight`), `320 px, ${lang}: Jugar in the first screen (U-39)`);
  await n.evaluate(`document.getElementById('btn-play').click(); 1`); await sleep(500);
  ok(await n.evaluate(`document.documentElement.scrollWidth <= innerWidth`), `320 px, ${lang}: no sideways scroll on the board`);
  ok(await n.evaluate(`document.getElementById('btn-give-up').getBoundingClientRect().bottom <= innerHeight`), `320 px, ${lang}: the board, Encender and the three helpers fit the first screen`);
  const T = LOCALES[lang], lines = [T.sayStart, T.sayPlaced, T.sayTurned, T.sayRemoved, T.sayNoneLeft, T.sayTaken, T.sayUndone, T.sayHint, T.sayNoHint, T.saySkipped, ...T.meet.filter(Boolean), T.missed[0], T.missed[1].replace('{n}', 5)];
  const cut = JSON.parse(await n.evaluate(`(() => { const m = document.getElementById('message'); return JSON.stringify(${JSON.stringify(lines)}.filter(t => { m.textContent = t; return m.scrollWidth > m.clientWidth; })); })()`));
  ok(!cut.length, `320 px, ${lang}: every help line fits one line${cut.length ? ` (cut: ${cut.join(' | ')})` : ''}`);
  ok(await n.evaluate(`[...document.querySelectorAll('.tools-row .btn, #btn-fire')].every(x => x.scrollWidth <= x.clientWidth + 1)`), `320 px, ${lang}: every button's label fits`);
  if (lang === 'es') await n.shot('13-320');
}
ok(!n.errors.length, '320 px: no console errors' + (n.errors.length ? ': ' + n.errors[0].slice(0, 160) : ''));
n.close();
process.exit(failures ? 1 : 0);
