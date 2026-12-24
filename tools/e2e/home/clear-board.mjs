// 🧹 Nothing moves behind the board while a game is played (flag clear-board, D-653), with the Christmas snow on: off, the
// snow and the dots stay; on, they are on the cover, gone and at rest while playing Reinas and back with its result. And a
// saved game resumed with «Continuar» (El Ahorcado) is a game on too: the board is clear and leaving asks first (D-432).
// Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { PATHS } from '../paths.mjs';

const OUT = output('/tmp/clear-board');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const SEEN = `[...document.querySelectorAll('.season-fall, .bg-sparkles')].map(e => getComputedStyle(e).visibility === 'visible' && getComputedStyle(e).opacity === '1')`;
const ALL = `(v => v.length === 2 && v.every(Boolean))(${SEEN})`, NONE = `(v => v.length === 2 && !v.some(Boolean))(${SEEN})`;
const REST = `[...document.querySelectorAll('.season-fall > *, .bg-sparkles > *')].every(e => getComputedStyle(e).animationPlayState.split(', ').every(s => s === 'paused'))`;

const b = await launch({ dir: `${OUT}/p`, out: OUT, width: 390, height: 844, clock: true });
const ev = e => b.evaluate(e);
try {
  for (const state of ['off', 'all']) {
    b.flags({ 'clear-board': state });
    await b.go(`${SITE}/queens/?season=christmas`, 1200);
    await ev(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', 'es'); 1`);
    await b.go(`${SITE}/queens/?season=christmas`, 1500);
    ok(await b.until(ALL, 8000), `${state}: on the cover it snows and the dots float`);
    await ev(`document.getElementById('btn-empezar').click(); 1`);
    ok(await b.until(`!!document.getElementById('btn-rendirse')`, 9000), `${state}: the board`);
    await sleep(1200);
    if (state === 'off') { ok(await ev(ALL), 'off: they go on behind the board'); continue; }
    ok(await ev(`${NONE} && ${REST}`), 'on: nothing behind the board, and nothing kept moving unseen');
    await b.shot('board');
    await ev(`window.confirm = () => true; document.getElementById('btn-rendirse').click(); 1`);
    await b.until(`!!document.getElementById('btn-fin')`, 5000);
    await ev(`document.getElementById('btn-fin').click(); 1`);
    ok(await b.until(`!!document.getElementById('btn-fin-menu') && ${ALL}`, 8000), 'on: back with the result');
  }
  await b.go(`${SITE}/hangman/?season=christmas`, 1200);
  for (const s of PATHS.ahorcado.game) { await ev(`(() => { try { ${s} } catch (_) {} return 1 })()`); await sleep(600); }
  ok(await b.until(`!!document.querySelector('#screen-play.active') && ${NONE}`, 8000), 'El Ahorcado: nothing behind it either');
  await b.go(`${SITE}/hangman/?season=christmas`, 1800);
  ok(await b.until(`!!document.querySelector('#resume-slot .btn--cyan') && ${ALL}`, 8000), 'its cover offers to go on with it');
  await ev(`document.querySelector('#resume-slot .btn--cyan').click(); 1`);
  ok(await b.until(`!!document.querySelector('#screen-play.active') && ${NONE}`, 8000), 'resumed, it is a game on too');
  await ev(`document.querySelector('a.back').click(); 1`);
  ok(await b.until(`!!document.getElementById('btn-back-guard-stay')`, 4000), 'and leaving it asks first');
  // Tembleque's levels are pages of their own, with their own start
  await b.go(`${SITE}/wobbles/easy/?season=christmas`, 2000);
  await ev(`document.getElementById('cBtn').click(); 1`);
  ok(await b.until(`!!document.querySelector('.season-fall') && getComputedStyle(document.querySelector('.season-fall')).visibility === 'hidden'`, 9000), 'Tembleque: nothing falls behind the scales');
  await ev(`window.__balanza.finish(); 1`);
  ok(await b.until(`getComputedStyle(document.querySelector('.season-fall')).visibility === 'visible'`, 5000), 'and it snows again with its result');
} catch (e) { ok(false, e.message); }
b.close();
console.log(failures ? `✗ ${failures} failure(s)` : '✓ clear-board');
process.exit(failures ? 1 : 0);
