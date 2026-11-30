// Drift (lab): the grey-box drive to the result (docs/rally/core.md, section 13). On the three-gate test
// stage (?test), «Jugar» double-tapped (one run, C-14), no countdown in the lab (the owner), then the hook
// window.__drift switches on the autopilot and the page's own loop drives the stage: the HUD counts the
// gates, the result shows the time and the exits back to the lab, at 375 and 320 px with no sideways
// scroll. It asserts on __drift.g, never on pixels or frame rate (CI's Chrome draws in software).
// Touch through the real controls: the circle (accelerate, steer, brake while turning, reverse, the drift's tap),
// one finger at 320 (in 3D, the default view). Then: the page hidden pauses, a reload offers to continue,
// a crash dents the car and the run goes on (no lives since the redesign), ⏸ pauses and leads back to the
// cover, the stage fills the screen. Last, on this week's circuit: a kept record races the run as a ghost,
// the pace notes read the bends ahead, and the turbo's gauge shows the drift's charge.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { doubleTap } from '../double-tap.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
const URL = SITE + '/labs/drift/?test';
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };

for (const width of [375, 320]) {
  const b = await launch({ port: 0, dir: OUT + '/p' + width, out: OUT, width, height: 700 });
  await b.go(URL); await b.evaluate('localStorage.clear(); sessionStorage.clear(); 1');
  // The 375 run plays the 2D fallback, as the lab's panel saves it; the 320 run the default: 3D (2D where this Chrome has no WebGL)
  if (width === 375) await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 4, tuning: {}, view: { scene: '2d' } })); 1`);
  await b.go(URL);
  // One control, the circle (the owner, 2026-11-29): no choice of controls on the cover, the rules explain it
  ok(await b.evaluate("!document.getElementById('controls-pick')"), `${width}: the cover offers no choice of controls: one circle`);
  ok(/Un dedo/.test(await b.evaluate("document.getElementById('how').children[1].textContent")), `${width}: the rules explain the circle`);
  await b.shot(`cover-${width}`);
  // The car (the redesign B1): the car's own colour and number, a colour and a number chosen and kept
  ok(await b.evaluate("document.querySelectorAll('#livery-colours button').length === 6 && document.querySelector('#livery-colours [data-colour=pink]').getAttribute('aria-pressed') === 'true' && document.getElementById('livery-number').value === '17'"), `${width}: the cover's car: six colours, pink and 17 to start`);
  await b.evaluate("document.querySelector('#livery-colours [data-colour=green]').click(); const n = document.getElementById('livery-number'); n.value = '41'; n.dispatchEvent(new Event('change')); document.getElementById('livery-more').click(); 1");
  ok(await b.evaluate("(l => l.colour === 'green' && l.number === 42)(JSON.parse(localStorage.getItem('juegos-de-salon:drift:livery')))") && await b.evaluate("document.querySelector('#livery-colours [data-colour=green]').getAttribute('aria-pressed') === 'true' && document.getElementById('livery-number').value === '42'"), `${width}: the cover's car: green, 41 typed and + makes 42, kept on the phone`);
  ok(await b.evaluate("(c => c.width > 0 && c.height > c.width)(document.getElementById('livery-car'))"), `${width}: the cover's car is drawn, pointing up`);
  await b.evaluate("document.querySelector('.dr-livery').scrollIntoView({ block: 'center' }); 1");
  await b.shot(`cover-car-${width}`);
  await b.evaluate("scrollTo(0, 0); 1");
  await doubleTap(b, '#btn-play');
  ok(await b.until("document.querySelector('#screen-play.active') && !!window.__drift.g", 2000), `${width}: «Jugar» opens the stage`);
  ok(await b.evaluate("!document.getElementById('cuenta')"), `${width}: no countdown in the lab`);
  ok(await b.until("window.__drift.S.live", 1000), `${width}: the stage is live at once`);
  // Touch, through the page's real controls: pointer events on the stage, relative to where each thumb lands
  const box = JSON.parse(await b.evaluate("JSON.stringify(document.getElementById('stage').getBoundingClientRect())"));
  const finger = (id, x, y) => b.evaluate(`(() => { const s = document.getElementById('stage'), o = { pointerId: ${id}, clientX: ${x}, clientY: ${y}, bubbles: true, button: 0 };
    s.dispatchEvent(new PointerEvent('pointerdown', o)); return 1 })()`);
  const move = (id, x, y) => b.evaluate(`(() => { document.getElementById('stage').dispatchEvent(new PointerEvent('pointermove', { pointerId: ${id}, clientX: ${x}, clientY: ${y}, bubbles: true })); return 1 })()`);
  const lift = id => b.evaluate(`(() => { document.getElementById('stage').dispatchEvent(new PointerEvent('pointerup', { pointerId: ${id}, bubbles: true })); return 1 })()`);
  const car = async () => JSON.parse(await b.evaluate('JSON.stringify({ h: window.__drift.g.car.h, v: window.__drift.g.car.speed, mode: window.__drift.g.mode })'));
  const lx = box.x + box.width * 0.25, rx = box.x + box.width * 0.75, y = box.y + box.height * 0.6;
  ok((await car()).mode === 'ready', `${width}: the car waits for the throttle, and the clock with it`);
  // The circle: one finger slid up accelerates and starts the clock
  await finger(8, rx, y); await move(8, rx, y - 50); await sleep(900);
  const a = await car();
  ok(a.mode === 'play' && a.v > 3, `${width}: the circle slid up accelerates (${a.v.toFixed(1)} m/s)`);
  // The race's own sound (the redesign A5): the engine's pitch follows the revs
  ok(await b.evaluate('(s => s.hz > 55 && s.hz <= 150)(window.__drift.audio)'), `${width}: sound: the engine runs at ${await b.evaluate('Math.round(window.__drift.audio.hz)')} Hz in gear ${await b.evaluate('window.__drift.audio.gear + 1')}`);
  ok(await b.evaluate("document.querySelectorAll('.dr-touch--circle').length === 1"), `${width}: the finger's circle shows`);
  ok(await b.evaluate(`document.querySelector('.dr-touch--circle').getBoundingClientRect().bottom < ${y} - 40`), `${width}: the circle sits above the finger, where the finger does not cover it`);
  ok(await b.evaluate("document.getElementById('hint').classList.contains('fuera')"), `${width}: the first touch sends the hint away`);
  // Back to the middle: the throttle eases off and the car rolls
  await move(8, rx, y); await sleep(200);
  ok(await b.evaluate('(i => i.throttle === 0 && i.brake === 0)(window.__drift.input)'), `${width}: the circle back at its middle: off the throttle, rolling`);
  // Up and to the right at once: the car turns right on the throttle (clockwise: the heading goes down).
  // Against the speed it rolled to (the engine holds it back off the throttle); slow it speeds up, but
  // from 12 m/s (a slow page, as on CI, has it at 26 by now) a turn this hard is a slide that scrubs
  // speed (the owner, 2026-11-30: control in the bends at speed): it may lose speed, never as much as
  // the brake would in the same time (24 m/s²)
  const m = await car(), t0 = Date.now();
  await move(8, rx + 60, y - 50); await sleep(600);
  const b1 = await car(), took = (Date.now() - t0) / 1000, pedal = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.input)'));
  ok(b1.h < m.h - 0.05 && pedal.throttle > 0.9 && (m.v < 12 ? b1.v > m.v : b1.v > m.v - 24 * took), `${width}: the circle slid up and right turns right on the throttle (${m.h.toFixed(2)} → ${b1.h.toFixed(2)}, ${m.v.toFixed(1)} → ${b1.v.toFixed(1)} m/s)`);
  // Down and to the right: it brakes while it turns (300 ms: by 500 a car nearly stopped in a slide has its
  // nose pulled back toward where it slides, and a slow CI machine reaches that point sooner)
  await move(8, rx + 60, y + 50); await sleep(300);
  const c = await car();
  ok(await b.evaluate('window.__drift.g.car.brake > 0.5 && window.__drift.g.car.steer > 0.5'), `${width}: the car knows the brake and the wheel applied (its brake lights and front wheels)`);
  ok(c.v < b1.v - 1 && c.h < b1.h, `${width}: the circle slid down brakes, and the car still turns (${b1.v.toFixed(1)} → ${c.v.toFixed(1)} m/s)`);
  // A tap of a second finger pulls the handbrake a moment after (the drift's way in); held, it is the handbrake
  await b.evaluate(`(() => { const s = document.getElementById('stage');
    s.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 11, clientX: ${lx}, clientY: ${y}, bubbles: true, button: 0 }));
    s.dispatchEvent(new PointerEvent('pointerup', { pointerId: 11, bubbles: true })); return 1 })()`);
  ok(await b.evaluate('(i => i.handbrake === true && i.onPurpose === true)(window.__drift.input)'), `${width}: a tap of a second finger pulls the handbrake`);
  await sleep(400);
  ok(await b.evaluate('window.__drift.input.handbrake === false'), `${width}: only for a moment`);
  // Reverse (the owner, 2026-11-28): the circle slid down 45 px stops the car and backs it up, «R» under it
  // From a known place: back on the road at the last gate (↺), a short run forward, then down. Where the
  // slides above leave the car is chaos: on CI it ended off the road against a tree, which no car backs
  // through (2026-11-29: «mode play, vf 0, brake 1, onRoad false», three CI rounds)
  await b.evaluate('window.__drift.reset(); 1');
  await move(8, rx, y - 50); await b.until("window.__drift.g.mode === 'play' && window.__drift.g.car.speed > 3", 3000);
  await move(8, rx, y + 45);
  const backed = await b.until("(c => c.vx * Math.cos(c.h) + c.vy * Math.sin(c.h) < -3)(window.__drift.g.car)", 8000);
  const why = await b.evaluate("JSON.stringify((g => ({ mode: g.mode, vf: +(g.car.vx * Math.cos(g.car.h) + g.car.vy * Math.sin(g.car.h)).toFixed(2), input: window.__drift.input, hits: g.car.hits.length, resets: g.resets, onRoad: g.onRoad, air: g.car.air, paused: window.__drift.S.paused, live: window.__drift.S.live }))(window.__drift.g))");
  ok(backed, `${width}: the circle slid down 45 px stops the car and backs it up (${(await car()).v.toFixed(1)} m/s)` + (backed ? '' : ` ${why}`));
  ok(await b.evaluate("document.getElementById('stage').classList.contains('dr-backing') && getComputedStyle(document.querySelector('.dr-touch--circle'), '::after').content.includes('R')"), `${width}: backing up, the circle shows «R»`);
  await b.shot(`reverse-${width}`);
  // Backing up a while, steering too, the 3D camera holds its angle (the owner, 2026-11-29)
  if (await b.evaluate('window.__drift.camAngle !== null')) {
    const cam0 = await b.evaluate('window.__drift.camAngle');
    await move(8, rx + 60, y + 45); await sleep(1500);
    const cam1 = await b.evaluate('window.__drift.camAngle');
    ok(Math.abs(cam1 - cam0) < 0.01, `${width}: 3D: backing up and steering, the camera holds its angle (${cam0.toFixed(3)} → ${cam1.toFixed(3)} rad)`);
  }
  await move(8, rx, y - 50); await b.until("!document.getElementById('stage').classList.contains('dr-backing')", 5000);
  await lift(8); await sleep(100);
  ok(await b.evaluate("document.querySelectorAll('.dr-touch').length === 0"), `${width}: lifting the finger clears its circle`);
  // Back to the start line for a clean autopilot run
  await b.evaluate('window.__drift.reset(); 1');
  await b.evaluate('window.__drift.autopilot(true); 1');
  await sleep(1500);
  ok(await b.evaluate("window.__drift.g.mode === 'play' && window.__drift.g.t > 0"), `${width}: the clock runs`);
  await b.shot(`stage-${width}`);
  ok(await b.until('window.__drift.g.gate >= 1', 15000), `${width}: the first gate is passed`);
  ok(/Puerta 2 de 3/.test(await b.evaluate("document.getElementById('gate').textContent")), `${width}: the HUD counts the gates`);
  ok(await b.until("document.querySelector('#screen-result.active')", 30000), `${width}: the run reaches the result`);
  const g = JSON.parse(await b.evaluate('JSON.stringify({ mode: window.__drift.g.mode, gates: window.__drift.g.splits.length, t: window.__drift.g.t })'));
  ok(g.mode === 'done' && g.gates === 3, `${width}: three gates and the finish (${g.gates}, ${g.mode})`);
  ok(/^\d:\d\d\.\d{3}$/.test(await b.evaluate("document.getElementById('result-time').textContent")), `${width}: the result shows the time as m:ss.mmm`);
  ok(await b.evaluate("!!document.querySelector('#fin-salidas a[href$=\"labs/\"]')"), `${width}: the result goes back to the lab (C-19)`);
  ok(await b.evaluate('!!document.getElementById("btn-share") && !!document.getElementById("btn-again")'), `${width}: the result offers to play again and to share`);
  ok(await b.evaluate('document.documentElement.scrollWidth <= innerWidth'), `${width}: no sideways scroll`);
  await b.shot(`result-${width}`);
  ok(!b.errors.length, `${width}: no console errors` + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));

  if (width === 375) {
    // Paused when hidden, and a reload offers to continue the run
    await b.evaluate("document.getElementById('btn-again').click(); 1");
    ok(await b.until("!document.getElementById('cuenta') && window.__drift.S.live", 7000), `${width}: «Jugar otra vez» starts a new run`);
    // The phone's Back mid-run: stay, leave or start over (back-guard.js restartWith); Restart is a new run here
    await b.evaluate("window.__oldRun = window.__drift.g; history.back(); 1");
    ok(await b.until("!!document.getElementById('btn-back-guard-restart')", 2000), `${width}: Back mid-run offers to restart, besides staying and leaving`);
    await b.shot(`back-guard-${width}`);
    await b.evaluate("document.getElementById('btn-back-guard-restart').click(); 1");
    ok(await b.until("!document.getElementById('back-guard') && document.querySelector('#screen-play.active') && window.__drift.g !== window.__oldRun && window.__drift.g.t === 0 && window.__drift.S.live", 3000), `${width}: «Reiniciar» starts the run over on the same stage`);
    ok(await b.evaluate("!!history.state?.backGuard"), `${width}: and Back still asks during the new run`);
    await b.evaluate("document.getElementById('btn-pause').click(); 1");
    ok(await b.evaluate("!document.getElementById('pause').hidden && window.__drift.S.paused"), `${width}: ⏸ pauses the run`);
    const t = await b.evaluate('window.__drift.g.t'); await sleep(500);
    ok(await b.evaluate('window.__drift.g.t') === t, `${width}: the clock stops while paused`);
    await b.shot(`pause-${width}`);
    // The pause leads out: back to the cover, which offers to continue the run
    await b.evaluate("document.getElementById('btn-leave').click(); 1");
    ok(await b.until("document.querySelector('#screen-intro.active') && document.querySelector('#resume-slot .btn')", 2000), `${width}: the pause's «Volver» goes to the cover, which offers to continue`);
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    await b.until("window.__drift.S.live", 7000);
    await b.evaluate('window.__drift.pause(); 1');
    ok(await b.evaluate("!document.getElementById('pause').hidden && window.__drift.S.paused"), `${width}: hiding the page pauses the run`);
    await b.go(URL);
    ok(await b.until("document.querySelector('#resume-slot .btn')", 2500), `${width}: after a reload the cover offers to continue`);
    await b.evaluate("document.getElementById('btn-resume').click(); 1");
    ok(await b.until("document.querySelector('#screen-play.active')", 2000), `${width}: «Continuar» goes back to the stage`);
    // Crashes: a tree put just ahead and the car sent into it; it dents the car and the run goes on
    ok(await b.until("!document.getElementById('cuenta') && window.__drift.S.live", 7000), `${width}: the resumed run is live`);
    const into = `(() => { const g = window.__drift.g, c = g.car, k = Math.cos(c.h), s = Math.sin(c.h);
      g.mode = 'play'; g.hitCool = 0; g.track.solids = [{ x: c.x + k * 3.2, y: c.y + s * 3.2, r: 0.8 }]; c.vx = k * 14; c.vy = s * 14; return 1 })()`;
    await b.evaluate(into); await sleep(300);
    ok(await b.evaluate('window.__drift.g.car.hits.length >= 1 && !!document.querySelector(".dr-hit")'), `${width}: a crash into a tree leaves a dent and «💥» rises`);
    ok(await b.evaluate("window.__drift.g.mode === 'play' && !document.getElementById('lives')"), `${width}: the run goes on, and there are no lives to count`);
    await b.shot(`crash-${width}`);

    // The default view (the redesign, 2026-11-28): 3D from behind the car, with no choice on the cover
    await b.go(URL);
    await b.evaluate("localStorage.clear(); 1");
    await b.go(URL);
    ok(await b.evaluate("!document.getElementById('scene-pick')"), `${width}: the cover offers no 2D/3D choice: 3D is the game`);
    await b.shot(`cover-3d-${width}`);
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.S.live", 3000), `${width}: 3D: «Jugar» opens the stage`);
    const webgl = await b.evaluate("!!document.createElement('canvas').getContext('webgl')");
    ok(await b.evaluate('window.__drift.scene') === (webgl ? '3d' : '2d'), `${width}: 3D: the stage is drawn from behind the car (${webgl ? 'WebGL' : 'no WebGL here: 2D'})`);
    ok(/☝️/.test(await b.evaluate("document.getElementById('hint').textContent")), `${width}: 3D: the hint explains the circle`);
    // The redesign, A1: the stage fills the screen
    // (the layout viewport, which a fixed stage fills: innerHeight may count a browser bar's room)
    ok(await b.evaluate("(r => Math.abs(r.top) < 1 && Math.abs(r.height - document.documentElement.clientHeight) < 1 && Math.abs(r.width - document.documentElement.clientWidth) < 1)(document.getElementById('stage').getBoundingClientRect())"), `${width}: the stage fills the screen while racing`);

    ok(await b.evaluate('window.__drift.tuning.accel') === 18, `${width}: 3D: it accelerates with its own value (18)`);
    await b.evaluate('window.__drift.autopilot(true); 1');
    ok(await b.until('window.__drift.g.gate >= 1', 15000), `${width}: 3D: the car drives through the first gate`);
    await b.evaluate(into); await sleep(400);
    ok(await b.evaluate('window.__drift.g.car.hits.length >= 1'), `${width}: 3D: a crash dents the car here too`);
    await b.shot(`stage-3d-${width}`);
    await b.evaluate('window.__drift.g.track.solids = []; window.__drift.drive(); 1');
    ok(await b.until("document.querySelector('#screen-result.active')", 5000), `${width}: 3D: the run reaches the result`);
    // The 2D fallback, as the lab's panel saves it
    // (a save from before the circle, holding a control scheme, drives the circle all the same)
    await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 4, tuning: {}, view: { scene: '2d', scheme: 'wheel', scheme3d: 'wheel' } })); 1`);
    await b.go(URL);
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.scene === '2d'", 3000), `${width}: the 2D fallback draws the stage from above`);
    ok(await b.evaluate("window.__drift.tuning.accel === 10 && /☝️/.test(document.getElementById('hint').textContent)"), `${width}: 2D keeps its own values; a save from before the circle drives it`);
    ok(!b.errors.length, `${width}: 3D: no console errors` + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
  }
  // The ghost (ghost.js), on this week's circuit (the test stage never has one): a record kept on the
  // phone races the run, the HUD shows the gap to it, the result shows the record
  await b.go(SITE + '/labs/drift/?x');
  const made = await b.evaluate(`(async () => {
    localStorage.clear(); sessionStorage.clear();
    const E = await import('/labs/drift/engine.js'), T = await import('/labs/drift/tracks.js'), Gh = await import('/labs/drift/ghost.js');
    const track = E.buildTrack(T.TRACKS[T.circuitFor(Date.now())]), g = E.newGame({ track, mode: 'play' }), rec = Gh.recorder();
    for (let i = 0; i < 120 * 400 && g.mode !== 'done'; i++) { E.step(g, E.autopilot(g)); rec.add(g); }
    const gh = rec.ghost(g);
    return !!gh && Gh.keep(gh) && gh.time;
  })()`);
  ok(made > 0, `${width}: ghost: an autopilot race is kept as the circuit's record`);
  await b.go(SITE + '/labs/drift/?x');
  await b.evaluate("document.getElementById('btn-play').click(); 1");
  ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.S.live", 3000), `${width}: ghost: the stage opens`);
  await b.evaluate('window.__drift.autopilot(true); window.__drift.g.mode = "play"; 1');
  ok(await b.until("!document.getElementById('ghost-gap').hidden", 8000), `${width}: ghost: the HUD shows the gap to it`);
  ok(/^👻 [+−-]\d+[.,]\d s$/.test(await b.evaluate("document.getElementById('ghost-gap').textContent")), `${width}: ghost: the gap reads «👻 ±n,n s»`);
  await b.shot(`ghost-${width}`);
  // Three laps (the redesign A4): the HUD counts them; a gate shows the split against the ghost
  ok(/^Vuelta 1 de 3$/.test(await b.evaluate("document.getElementById('gate').textContent")), `${width}: laps: the HUD reads «Vuelta 1 de 3»`);
  ok(await b.until("!!document.querySelector('.dr-flash')", 15000), `${width}: laps: a gate flashes the split against the ghost («${await b.evaluate("document.querySelector('.dr-flash')?.textContent || ''")}»)`);
  // The drift's charge (the redesign, A2): the gauge shows how far it has gone, and lights with the turbo
  // (the run held still meanwhile, so the engine does not fire or drop the charge set here)
  await b.evaluate('(g => { window.__drift.S.paused = true; g.drift = 1.2; g.driftLevel = 2; return 1 })(window.__drift.g)'); await sleep(200);
  ok(await b.evaluate("!document.getElementById('turbo').hidden && document.getElementById('turbo').classList.contains('dr-turbo--ready')"), `${width}: drifting, the turbo gauge shows its charge`);
  await b.shot(`turbo-${width}`);
  await b.evaluate('(g => { g.drift = 0; g.driftLevel = 0; g.boost = 0.8; g.boostLevel = 2; return 1 })(window.__drift.g)');
  ok(await b.until("document.getElementById('turbo').classList.contains('dr-turbo--on')", 2000), `${width}: the turbo lights the gauge while it burns (${await b.evaluate("JSON.stringify({ mode: window.__drift.g.mode, boost: window.__drift.g.boost, cls: document.getElementById('turbo').className, hidden: document.getElementById('turbo').hidden })")})`);
  await b.evaluate('window.__drift.S.paused = false; 1');
  // The pace notes (the redesign, A1): the next bend's direction and grade, before it comes
  ok(await b.until("!document.getElementById('note').hidden && /izquierda|derecha/.test(document.getElementById('note').getAttribute('aria-label'))", 12000), `${width}: a pace note reads the next bend («${await b.evaluate("document.getElementById('note').getAttribute('aria-label')")}»)`);
  ok(await b.evaluate("document.querySelectorAll('#note svg path').length >= 2"), `${width}: the note draws its arrow`);
  await b.shot(`note-${width}`);
  await b.evaluate('window.__drift.g.track.solids = []; window.__drift.drive(); 1');
  ok(await b.until("document.querySelector('#screen-result.active')", 8000), `${width}: ghost: the run reaches the result`);
  ok(await b.evaluate('(g => g.lapTimes.length === 3 && g.lap === 2 && g.lapTimes.every(t => t > 15000))(window.__drift.g)'), `${width}: laps: three laps, each timed (${await b.evaluate('JSON.stringify(window.__drift.g.lapTimes)')})`);
  ok(/^👻 Tu récord: \d:\d\d\.\d{3}\.$/.test(await b.evaluate("document.getElementById('result-ghost').hidden ? '' : document.getElementById('result-ghost').textContent")), `${width}: ghost: the result shows the standing record (the autopilot's run is never one)`);
  // The result's laps, score and squares (the redesign A6): against the record, a run like it is all green
  ok(/^V1 \d\d?\.\d{3} · V2 \d\d?\.\d{3} · V3 \d\d?\.\d{3}$/.test(await b.evaluate("document.getElementById('result-laps').textContent")), `${width}: result: the three laps («${await b.evaluate("document.getElementById('result-laps').textContent")}»)`);
  ok(await b.evaluate("document.querySelectorAll('#result-laps .dr-lap--best').length === 1"), `${width}: result: the best lap in gold`);
  ok(/^🎯 Puntaje: \d{1,3} de 100$/.test(await b.evaluate("document.getElementById('result-score').hidden ? '' : document.getElementById('result-score').textContent")), `${width}: result: ${await b.evaluate("document.getElementById('result-score').textContent")}`);
  ok(await b.evaluate("/^Cada tramo contra tu récord:$/.test(document.querySelector('#result-sectors .muted')?.textContent) && /^[🟩🟨🟥]+\\n[🟩🟨🟥]+\\n[🟩🟨🟥]+$/u.test(document.querySelector('.dr-squares').textContent)"), `${width}: result: one line of squares per lap, against the record («${await b.evaluate("document.querySelector('.dr-squares')?.textContent.replace(/\\n/g, ' / ') || ''")}»)`);
  ok(await b.evaluate('document.documentElement.scrollWidth <= innerWidth'), `${width}: ghost: no sideways scroll`);
  await b.shot(`result-ghost-${width}`);
  ok(!b.errors.length, `${width}: ghost: no console errors` + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
  b.close();
}
process.exit(failures ? 1 : 0);
