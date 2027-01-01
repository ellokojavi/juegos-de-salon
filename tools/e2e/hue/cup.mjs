// 🎨 Matiz on La Copa's screen (cup/games/hue/): the generic page (`/cup/suelto/?hue`) frames the game's own page full
// screen on the seed's three colours (`?cup=<seed>`), with no cover and no streak; a finger pours; each colour has one mix,
// and a reload while it stirs never gives it back; it ends on the cup's result, 0 to 100. Then Uno al día (`&today`): the
// day's attempt goes on where it was after a reload, and it is written down; the phone's own daily colour is untouched.
// The flag pinned to all (as after the launch). Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { juegoDel, juegoDia, sumarDias } from '../../../public/assets/js/uno-al-dia.js';
const OUT = output('/tmp/hue-cup');
const SITE = process.env.SITE || 'http://localhost:8765';
/** The first day it comes out in Uno al día: `?today` plays that day's game and no other, so the clock is set there. */
const day = (() => { for (let d = juegoDia('hue').desde; ; d = sumarDias(d, 1)) if (juegoDel(d) === 'hue') return d; })();
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const F = `document.getElementById('hu-frame')?.contentWindow`, D = `${F}.document`, G = `${F}.__hue`;
for (const [w, h] of [[390, 844], [320, 568]]) {
  const b = await launch({ port: 0, dir: `${OUT}/p${w}`, out: OUT, width: w, height: h, clock: day });
  b.flags({ hue: 'all' });
  const ev = e => b.evaluate(e), J = async e => JSON.parse(await ev(`JSON.stringify(${e})`));
  const waitFor = async (expr, ms = 15000) => { for (let t = 0; t < ms; t += 150) { if (await ev(expr).catch(() => false)) return true; await sleep(150); } return false; };
  const start = async () => {
    ok(await waitFor(`!!document.getElementById('btn-empezar')`), `${w}: the waiting room has Empezar`);
    await ev(`document.getElementById('btn-empezar').click(); 1`);
    ok(await waitFor(`${G}?.state().mode === 'cup'`, 20000), `${w}: Empezar frames the game on its first colour`);
  };
  /** Pours the colour's recipe (one paint times `f`: a mistake) and mixes; waits for what it leads to. */
  const mix = async (f, done) => { await ev(`${G}.pourRecipe((a => a.indexOf(Math.max(...a)))(${G}.state().target.amounts), ${f}); 1`); await waitFor(`!${D}.getElementById('btn-mix').disabled`, 5000); await ev(`${D}.getElementById('btn-mix').click(); 1`); return done ? waitFor(done, 20000) : true; };
  const SHEET = `${D}.getElementById('sheet').classList.contains('hu-open')`, END = `!document.getElementById('hu-frame') && /\\d/.test(document.querySelector('.score-big')?.textContent || '')`;
  const next = async () => { await sleep(600); await ev(`${D}.getElementById('btn-next').click(); 1`); await sleep(700); };

  await b.go(`${SITE}/cup/suelto/?hue&test`, 800); await ev('localStorage.clear(); 1');   // nothing left from another run

  // A practice on the generic page
  await b.go(`${SITE}/cup/suelto/?hue&test&seed=KQRST`, 1500);
  await b.shot(`${w}-01-room`);
  ok(/Matiz/.test(await ev(`document.body.textContent`)), `${w}: it names Matiz`);
  if (w === 390) ok(await ev(`import('/cup/engine.js').then(async m => { const f = await import('/assets/js/flags.js'); await f.flag('hue'); return m.refreshPool().includes('hue') && m.POZO.includes('hue'); })`), `${w}: launched, a new cup can pick it (POZO_ABIERTO)`);
  await start();
  ok(await ev(`!!${D}.querySelector('#screen-play.active') && /Color 1 de 3/.test(${D}.getElementById('t-sub').textContent) && !${D}.getElementById('streak')`), `${w}: the first colour at once, no cover, no streak of this phone`);
  await sleep(500);
  const room = await J(`(() => { const q = s => ${D}.querySelector(s).getBoundingClientRect(), bar = document.querySelector('.topbar').getBoundingClientRect(); return { bar: bar.bottom, top: q('.hu-target').top, bowl: q('#board').height, low: q('#btn-mix').bottom, h: innerHeight, wide: ${D}.documentElement.scrollWidth <= innerWidth }; })()`);
  ok(room.top >= room.bar, `${w}: the target clears the cup's bar (${Math.round(room.top)} ≥ ${Math.round(room.bar)})`);
  ok(room.low <= room.h && room.wide && room.bowl >= 110, `${w}: the bowl (${Math.round(room.bowl)} px) and Mezclar fit the screen (${Math.round(room.low)} of ${room.h})`);
  // A real finger on the framed paints pours (the play screen lets touches through to it)
  const [x, y] = await J(`(() => { const r = ${D}.querySelector('.hu-pot[data-i="1"] .hu-blob').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const touch = (type, p) => b.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x, y }] : [] });
  await touch('touchStart', true); await sleep(900); await touch('touchEnd'); await sleep(700);
  ok(await ev(`${G}.state().amounts[1] > 0.1`), `${w}: a finger pours`);
  await b.shot(`${w}-02-play`);
  await ev(`${D}.getElementById('btn-bin').click(); 1`); await sleep(1100);
  ok(await mix(1, SHEET), `${w}: the first mix opens its sheet`);
  await sleep(2600); await b.shot(`${w}-03-sheet`);
  ok(await ev(`(() => { const r = ${D}.getElementById('sheet').getBoundingClientRect(), bar = document.querySelector('.topbar').getBoundingClientRect(); return r.top >= bar.bottom - 1; })()`), `${w}: the sheet stays under the cup's bar`);
  await next();
  ok(/Color 2 de 3/.test(await ev(`${D}.getElementById('t-sub').textContent`)), `${w}: on to the second`);
  await mix(1.5, SHEET); await next();
  ok(await mix(0.6, SHEET), `${w}: the third mix opens its sheet too`);
  await sleep(600); ok(await ev(`${D}.getElementById('btn-next').textContent === 'Ver resultado'`), `${w}: and its button is «Ver resultado»`);
  await next();
  ok(await waitFor(END, 20000), `${w}: it opens the cup's result`);
  const s = +(await ev(`document.querySelector('.score-big').textContent`));
  ok(s >= 1 && s <= 100, `${w}: its score is 0 to 100 (${s})`);
  ok(/Tus tres mezclas sacaron \d+, \d+ y \d+\. El promedio es \d+/.test(await ev(`document.body.textContent`)), `${w}: it says the three mixes and their average`);
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${w}: no sideways scroll`);
  await b.shot(`${w}-04-result`);

  if (w === 390) {
    // Uno al día: the paint is saved as it lands; a mix counts from the tap on Mezclar, so a reload never gives it back
    const today = `${SITE}/cup/suelto/?hue&today&test`, again = async () => { await b.go(today, 1500); if (await waitFor(`!!document.getElementById('btn-empezar')`, 4000)) await ev(`document.getElementById('btn-empezar').click(); 1`); };
    await b.go(today, 1500);
    ok(await waitFor(`!!document.getElementById('uad-intro')`), 'Uno al día\'s waiting room');
    await start();
    await ev(`${G}.pour(1, 0.4); 1`); await sleep(900);
    await again();
    ok(await waitFor(`Math.abs((${G}?.state().amounts?.[1] || 0) - 0.4) < 1e-6`, 20000), 'a reload goes on with the same paint');
    await mix(1); await sleep(900);   // closed while it stirs
    await again();
    ok(await waitFor(`/Color 2 de 3/.test(${D}?.getElementById('t-sub')?.textContent || '') && ${G}.state().amounts.every(v => v === 0)`, 20000), 'a reload while it stirs does not give the mix back: the second colour, an empty bowl');
    await mix(1, SHEET); await next(); await mix(1, SHEET); await sleep(600);
    ok(await ev(`(() => { const d = Object.values(JSON.parse(localStorage.getItem('juegos-de-salon:uno-al-dia') || '{}').dias || {}); return d.some(x => x.j === 'hue' && x.s >= 1 && x.s <= 100); })()`), 'on the last colour\'s sheet the day\'s attempt is already written down');
    await ev(`${D}.getElementById('btn-next').click(); 1`);
    ok(await waitFor(END, 20000), 'the day ends on the result');
    ok(await ev(`Object.values(JSON.parse(localStorage.getItem('juegos-de-salon:uno-al-dia')).dias).every(x => x.n === 1)`), 'counted once, as the first attempt');
    ok(await ev(`!localStorage.getItem('juegos-de-salon:hue:record-solo') && !localStorage.getItem('juegos-de-salon:hue:session')`), 'and the phone\'s own daily colour, streaks and saved mix are untouched');
    await b.shot('390-05-today');
    ok(await ev(`import('/assets/js/duels-ui.js').then(m => m.DUEL_GAMES.some(g => g.id === 'hue'))`), 'Duels offers Matiz');
  }
  ok(!b.errors.length, `${w}: no console errors${b.errors.length ? ` (${b.errors.slice(0, 2).join(' | ')})` : ''}`);
  await b.close();
}
process.exit(failures ? 1 : 0);
