// 🛞 Derrape in La Copa (cup/games/drift/): its practice in the cup's page (`/cup/?drift`), the waiting
// room, Empezar framing the game's own page full screen on the day's course (`?cup=<seed>`), the race
// up with no cover, driven to the finish, and the cup's result with the score 0 to 100 and the race time.
// The flag pinned to all (as after the launch). Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
const OUT = output('/tmp/drift-cup');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
for (const [w, h] of [[390, 844], [320, 640]]) {
  const b = await launch({ port: 0, dir: `${OUT}/p${w}`, out: OUT, width: w, height: h });
  b.flags({ drift: 'all' });
  const ev = e => b.evaluate(e);
  const waitFor = async (expr, ms = 10000) => { for (let t = 0; t < ms; t += 150) { if (await ev(expr).catch(() => false)) return true; await sleep(150); } return false; };
  const F = `document.getElementById('dr-marco')?.contentWindow`;
  await b.go(`${SITE}/cup/?practice=drift&test`, 1500);
  ok(await waitFor(`!!document.getElementById('btn-empezar')`), `${w}: the waiting room has Empezar`);
  ok(/Derrape/.test(await ev(`document.body.textContent`)), `${w}: it names Derrape`);
  await b.shot(`${w}-01-lobby`);
  // Launched (the flag on all), a new cup can pick it: it is in the open pool a cup's days are drawn from
  if (w === 390) ok(await ev(`import('/cup/engine.js').then(async m => { const f = await import('/assets/js/flags.js'); await f.flag('drift'); return m.refreshPool().includes('drift') && m.POZO.includes('drift'); })`), `${w}: launched, a new cup can pick it (POZO_ABIERTO)`);
  await ev(`document.getElementById('btn-empezar').click(); 1`);
  ok(await waitFor(`!!document.getElementById('dr-marco')`, 12000), `${w}: Empezar frames the game`);
  ok(await waitFor(`!!${F}?.__drift?.g && ${F}.document.querySelector('#screen-play.active') !== null`, 20000), `${w}: the race is up, no cover`);
  const seed = await ev(`new URL(document.getElementById('dr-marco').src).searchParams.get('cup')`);
  const course = await ev(`Promise.all([import('/drift/tracks.js'), import('/assets/js/rng.js')]).then(([t, r]) => t.randomCourse(r.rng(${Number(seed)})))`);
  ok(/^\d+$/.test(seed || '') && await ev(`${F}.__drift.g.track.id === ${JSON.stringify(course)}`), `${w}: on the day's course, drawn from its seed (${course})`);
  ok(await ev(`document.body.classList.contains('pantalla-completa')`), `${w}: full screen`);
  ok(await ev(`${F}.document.getElementById('btn-leave').hidden && ${F}.document.getElementById('btn-restart').hidden`), `${w}: one race: no restart, no giving up inside`);
  await sleep(4000);
  // A real finger on the framed race drives the car (the play screen lets taps through to it)
  const box = await ev(`document.getElementById('dr-marco').getBoundingClientRect().toJSON()`);
  await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.width / 2, y: box.height * 0.7 }] });
  await sleep(1200);
  ok(await ev(`${F}.__drift.g.mode === 'play' && ${F}.__drift.g.t > 0`), `${w}: a finger on the race drives the car`);
  await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  ok(await ev(`getComputedStyle(document.getElementById('jugar-reglas')).display === 'none'`), `${w}: no rules fold over the road`);
  await b.shot(`${w}-02-race`);
  await ev(`${F}.__drift.drive(); 1`);
  ok(await waitFor(`!!document.getElementById('dr-tiempo')`, 20000), `${w}: the finish tells the cup its time`);
  ok(await waitFor(`!document.getElementById('dr-marco') || /\\d+/.test(document.getElementById('screen-resultado')?.textContent || document.body.textContent)`, 20000), `${w}: the cup's result follows`);
  await sleep(1500);
  const txt = await ev(`document.body.textContent`);
  ok(/Derrape/.test(txt) && /\b\d{1,3}\b/.test(await ev(`document.querySelector('.resultado-puntaje, .res-puntaje, #res-puntaje')?.textContent || document.body.textContent`)), `${w}: the result names the race and its score`);
  ok(await ev(`document.documentElement.scrollWidth <= innerWidth`), `${w}: no sideways scroll`);
  await b.shot(`${w}-03-result`);
  const errs = b.errors;
  ok(!errs.length, `${w}: no console errors${errs.length ? ` (${errs.slice(0, 2).join(' | ')})` : ''}`);
  await b.close();
}
process.exit(failures ? 1 : 0);
