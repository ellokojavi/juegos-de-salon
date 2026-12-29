// Drift (lab): the drive to the result (docs/rally/v2/handling.md). On the three-line test stage (?test),
// «Jugar» double-tapped (one run, C-14), no countdown in the lab (the owner), then the hook
// window.__drift switches on the autopilot and the page's own loop drives the stage: the HUD counts the
// lines, the result shows the time and the exits back to the lab, at 375 and 320 px with no sideways
// scroll. It asserts on __drift.g and on what the controls read, never on pixels or frame rate (CI's
// Chrome draws in software). Touch through the real controls: one thumb (a finger down accelerates,
// sideways steers, down brakes, the centre follows it, a second finger drifts), in 2D at 375 and in 3D
// (the default) at 320; held against the barrier the car keeps going. Then: the page hidden pauses, a
// reload offers to continue, a hit on the barrier and the run goes on, ⏸ pauses and leads back to the
// cover, the stage fills the screen. Last, on this week's circuit: a kept record races the run as a
// ghost, the pace notes read the bends ahead, and the turbo's gauge shows the drift's charge.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { doubleTap } from '../double-tap.mjs';

const { STAND_NAMES } = await import('../../../public/drift/cover-board.js');
// (the stand-ins' made-up names, cover-board.js: a rival or a row by one of them is a stand-in)
const STAND = new RegExp(STAND_NAMES.map(x => x.n).join('|'));
const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
const URL = SITE + '/drift/?test';
// A phone that already answered «¿Cómo juegas?» (upright), so «Empezar» goes straight to the race
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };

// (the week's course is a circuit or a special stage, tracks.js `courseFor`: the pages' clock is pinned to
// a circuit's week, CIRCUIT_WEEK, and the special stage is raced in a stage's week, STAGE_WEEK)
// (STAGE_WEEK is found from the rotation, not written: a change to the weeks moved ss02 and this script raced a circuit, 2026-12-05)
const { courseFor: weekCourse, SPECIAL_IDS: STAGE_IDS } = await import('../../../public/drift/tracks.js');
const CIRCUIT_WEEK = '2026-12-02';
// The phone upright for the runs that measure the thumb on an upright screen: a new phone plays sideways since 2026-12-05 (orient.js)
const UPRIGHT = `localStorage.setItem('juegos-de-salon:drift:orient', '{"pick":"portrait"}'); 1`;
const STAGE_WEEK = [...Array(30).keys()].map(w => new Date(Date.UTC(2026, 11, 9) + w * 7 * 864e5).toISOString().slice(0, 10))
  .find(d => STAGE_IDS.includes(weekCourse(Date.parse(d + 'T15:00:00Z'))));
for (const width of [375, 320]) {
  const b = await launch({ port: 0, dir: OUT + '/p' + width, out: OUT, width, height: 700, clock: CIRCUIT_WEEK });
  await b.go(URL); await b.evaluate('localStorage.clear(); sessionStorage.clear(); 1');
  await b.evaluate(UPRIGHT);
  // The 375 run plays the 2D fallback, as the lab's panel saves it; the 320 run the default: 3D (2D where this Chrome has no WebGL)
  // (the default controls since 2026-12-03: sliding, the car accelerating by itself; 70 px since 2026-12-04; checked on a new phone)
  if (width === 320) {
    ok(await b.evaluate(`(v => v.gas === 'auto' && v.reach === 70)(JSON.parse(localStorage.getItem('juegos-de-salon:drift:tuning') || '{"view":{}}').view || {}) || /arrancar: el auto acelera solo/.test(document.getElementById('how').children[1].textContent)`), `${width}: by default the car accelerates by itself from the first touch, and the rules say so`);
    const cheers = await b.evaluate("import('/drift/rules.js').then(m => JSON.stringify(m.LOCALES.es.ui.cheers))");
    ok(JSON.parse(cheers)[0] === '¡Vamos, {n}!' && JSON.parse(cheers).length >= 5, `${width}: the crowd's banner cheers by name, «¡Vamos, {n}!» and more (${cheers})`);
  }
  // (the checks below drive with the finger held and 85 px, as they were written)
  await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 9, tuning: {}, view: { ${width === 375 ? "scene: '2d', " : ''}gas: 'hold', reach: 85 } })); 1`);
  await b.go(URL);
  // One control, the thumb (decision 24): no choice of controls on the cover, the rules explain it
  ok(await b.evaluate("!document.getElementById('controls-pick')"), `${width}: the cover offers no choice of controls`);
  ok(/un dedo en la pantalla/.test(await b.evaluate("document.getElementById('how').children[1].textContent")), `${width}: the rules explain the thumb`);
  await b.shot(`cover-${width}`);
  // The car (the redesign B1; the owner, 2026-12-01): above «Jugar», folded to one row with the car
  // turning in 3D and what it carries; opened, the car from above, the colours, the number and the name
  ok(await b.evaluate("(l => !!l && l.compareDocumentPosition(document.getElementById('btn-play')) & Node.DOCUMENT_POSITION_FOLLOWING)(document.getElementById('livery'))"), `${width}: the cover's car sits above «Jugar»`);
  ok(await b.evaluate("document.getElementById('livery-edit').hidden && document.getElementById('livery-head').getAttribute('aria-expanded') === 'false'"), `${width}: the cover's car starts folded`);
  if (await b.evaluate('!!window.__drift.garage')) {
    const a0 = await b.evaluate('window.__drift.garage.angle'); await sleep(600);
    ok(await b.evaluate(`window.__drift.garage.angle > ${a0} + 0.1`), `${width}: the cover's car turns in 3D`);
  } else console.log(`· ${width}: no WebGL here: the car from above only`);
  // A new player: a first car at random, kept, and the hint over the card until the first tap (once)
  ok(await b.evaluate("!!document.getElementById('livery-hint') && !!localStorage.getItem('juegos-de-salon:drift:livery')"), `${width}: a new player gets a car at random and the hint to customise it`);
  await b.shot(`livery-hint-${width}`);
  await b.evaluate("document.getElementById('livery-head').click(); 1");
  ok(await b.evaluate("!document.getElementById('livery-edit').hidden && document.getElementById('livery-head').getAttribute('aria-expanded') === 'true' && !document.getElementById('livery-hint')"), `${width}: a tap opens it, and the hint is gone`);
  ok(await b.evaluate("(l => document.querySelectorAll('#livery-colours button').length === 6 && document.querySelector('#livery-colours [data-colour=' + l.colour + ']').getAttribute('aria-pressed') === 'true' && document.getElementById('livery-number').value === String(l.number) && l.pattern === 'plain')(JSON.parse(localStorage.getItem('juegos-de-salon:drift:livery')))"), `${width}: the cover's car: six colours, the first car's colour and number, plain`);
  await b.evaluate("document.querySelector('#livery-colours [data-colour=green]').click(); const n = document.getElementById('livery-number'); n.value = '41'; n.dispatchEvent(new Event('change')); document.getElementById('livery-more').click(); 1");
  ok(await b.evaluate("(l => l.colour === 'green' && l.number === 42)(JSON.parse(localStorage.getItem('juegos-de-salon:drift:livery')))") && await b.evaluate("document.querySelector('#livery-colours [data-colour=green]').getAttribute('aria-pressed') === 'true' && document.getElementById('livery-number').value === '42'"), `${width}: the cover's car: green, 41 typed and + makes 42, kept on the phone`);
  ok(await b.evaluate("(c => c.width > 0 && c.height > c.width)(document.getElementById('livery-car'))"), `${width}: the cover's car is drawn, pointing up`);
  // The design (patterns.js): eleven, plain to start; a free one is kept, a prize stays locked and says how to win it
  ok(await b.evaluate("document.querySelectorAll('#livery-patterns button').length === 11 && document.querySelector('#livery-patterns [data-pattern=plain]').getAttribute('aria-pressed') === 'true' && document.querySelectorAll('#livery-patterns [aria-disabled=true]').length === 4"), `${width}: the design: eleven, plain on, four locked`);
  // La Franja, the ace's prize: locked, and its tap says the ace gives it
  await b.evaluate("document.querySelector('#livery-patterns [data-pattern=franja]').click(); 1");
  ok(await b.evaluate("/nivel As/.test(document.getElementById('livery-locked').textContent) && JSON.parse(localStorage.getItem('juegos-de-salon:drift:livery')).pattern === 'plain'"), `${width}: La Franja is locked and says the ace gives it`);
  // Won (game.js celebrate): the bubble over the folded card says it, seen without scrolling; opened, La Franja is
  // ringed among the designs and its words are under them, and the car keeps its design until it is picked
  await b.evaluate("document.getElementById('livery-head').click(); localStorage.setItem('juegos-de-salon:drift:prizes', '[\"franja\"]'); window.__drift.celebrate([], true); scrollTo(0, 0); 1");
  await sleep(300);
  ok(await b.evaluate("(h => !!h && /La Franja/.test(h.textContent) && h.getBoundingClientRect().bottom < innerHeight && document.getElementById('livery-head').getAttribute('aria-expanded') === 'false')(document.getElementById('livery-hint'))"), `${width}: La Franja won: the bubble says it, above the fold, the card folded`);
  await b.evaluate("document.getElementById('livery-head').click(); 1");
  await sleep(300);
  ok(await b.evaluate("!document.getElementById('livery-hint') && document.querySelector('#livery-patterns [data-pattern=franja]').classList.contains('nuevo') && document.querySelector('#livery-patterns [data-pattern=franja]').getAttribute('aria-disabled') === 'false' && /nivel As/.test(document.getElementById('livery-locked').textContent) && JSON.parse(localStorage.getItem('juegos-de-salon:drift:livery')).pattern === 'plain'"), `${width}: opened: La Franja ringed and free, its words under the designs, not put on the car`);
  await b.evaluate("localStorage.removeItem('juegos-de-salon:drift:prizes'); document.getElementById('livery-locked').hidden = true; 1");
  await b.evaluate("document.querySelector('#livery-patterns [data-pattern=gold]').click(); 1");
  ok(await b.evaluate("!document.getElementById('livery-locked').hidden && JSON.parse(localStorage.getItem('juegos-de-salon:drift:livery')).pattern === 'plain'"), `${width}: a locked design says how to win it and is not taken («${await b.evaluate("document.getElementById('livery-locked').textContent")}»)`);
  await b.evaluate("document.querySelector('#livery-patterns [data-pattern=holo]').click(); 1");
  ok(await b.evaluate("JSON.parse(localStorage.getItem('juegos-de-salon:drift:livery')).pattern === 'holo' && document.querySelector('#livery-patterns [data-pattern=holo]').getAttribute('aria-pressed') === 'true' && /Holográfico/.test(document.getElementById('livery-line').textContent)"), `${width}: the design: Holográfico taken, kept and in the folded line`);
  await b.shot(`livery-design-${width}`);
  await b.evaluate("document.querySelector('#livery-patterns [data-pattern=plain]').click(); 1");
  // The name on its flank is the profile's, never typed (the owner, 2026-12-01): without one, a link to make it
  ok(await b.evaluate("!document.getElementById('livery-name') && /perfil/.test(document.getElementById('livery-who').textContent) && !!document.querySelector('#livery-who a[href$=\"profile/\"]')"), `${width}: no profile: no name to type, a link to make one («${await b.evaluate("document.getElementById('livery-who').textContent")}»)`);
  ok(/^Verde · 42$/.test(await b.evaluate("document.getElementById('livery-line').textContent")), `${width}: no profile: the row reads the colour and the number`);
  // With one, its name and its country's flag; the colour and the number are still there on the next visit
  await b.evaluate(`localStorage.setItem('juegos-de-salon:jugador', JSON.stringify({ jid: 'e2edrft1', n: 'José Ñuñez', co: 'CL' })); 1`);
  await b.go(URL);
  ok(/^Verde · 42 · 🇨🇱 JOSE NUNEZ$/u.test(await b.evaluate("document.getElementById('livery-line').textContent")), `${width}: the row reads what the car carries, kept from the last visit («${await b.evaluate("document.getElementById('livery-line').textContent")}»)`);
  await b.evaluate("document.getElementById('livery-head').click(); 1");
  ok(/nombre de tu perfil/.test(await b.evaluate("document.getElementById('livery-who').textContent")), `${width}: the name is said to be the profile's`);
  await b.evaluate("document.querySelector('.dr-livery').scrollIntoView({ block: 'center' }); 1");
  await b.shot(`cover-car-${width}`);
  await b.evaluate("scrollTo(0, 0); 1");
  await doubleTap(b, '#btn-play');
  ok(await b.until("document.querySelector('#screen-play.active') && !!window.__drift.g", 2000), `${width}: «Jugar» opens the stage`);
  // The 3, 2, 1, ¡A jugar! over the stage, the car seen through it (the owner, 2026-12-01); control with
  // «¡A jugar!», while it fades (the owner, 2026-12-02: «poco o nada de tiempo entre el "A jugar" y la partida»)
  ok(await b.until("!!document.getElementById('cuenta')", 1000), `${width}: the countdown starts over the stage`);
  ok(await b.evaluate("getComputedStyle(document.getElementById('cuenta')).backgroundColor === 'rgba(0, 0, 0, 0)'"), `${width}: the countdown is see-through (the car behind it)`);
  ok(await b.until("document.querySelector('.cuenta-num')?.textContent === '¡A jugar!'", 4500), `${width}: it ends «¡A jugar!»`);
  ok(await b.until("window.__drift.S.live && !!document.getElementById('cuenta')", 300), `${width}: control comes with «¡A jugar!», while it still shows`);
  await b.shot(`countdown-${width}`);
  ok(await b.until("!document.getElementById('cuenta')", 2500), `${width}: then «¡A jugar!» goes`);
  // Touch, through the page's real controls: pointer events on the stage, relative to where each thumb lands
  const box = JSON.parse(await b.evaluate("JSON.stringify(document.getElementById('stage').getBoundingClientRect())"));
  const finger = (id, x, y) => b.evaluate(`(() => { const s = document.getElementById('stage'), o = { pointerId: ${id}, clientX: ${x}, clientY: ${y}, bubbles: true, button: 0 };
    s.dispatchEvent(new PointerEvent('pointerdown', o)); return 1 })()`);
  const move = (id, x, y) => b.evaluate(`(() => { document.getElementById('stage').dispatchEvent(new PointerEvent('pointermove', { pointerId: ${id}, clientX: ${x}, clientY: ${y}, bubbles: true })); return 1 })()`);
  const lift = id => b.evaluate(`(() => { document.getElementById('stage').dispatchEvent(new PointerEvent('pointerup', { pointerId: ${id}, bubbles: true })); return 1 })()`);
  const car = async () => JSON.parse(await b.evaluate('JSON.stringify((g => ({ th: g.car.th, v: g.car.v, mode: g.mode, touches: g.touches, rescues: g.rescues, scraping: g.car.scraping }))(window.__drift.g))'));
  const read = async () => JSON.parse(await b.evaluate('JSON.stringify(window.__drift.input)'));
  const lx = box.x + box.width * 0.25, rx = box.x + box.width * 0.5, y = box.y + box.height * 0.6;
  ok((await car()).mode === 'ready', `${width}: the car waits for the first touch, and the clock with it`);
  // The thumb: a finger down accelerates and starts the clock
  await finger(8, rx, y);
  ok(await b.until("window.__drift.g.mode === 'play' && window.__drift.g.car.v > 3", 3000), `${width}: a finger down accelerates (${(await car()).v.toFixed(1)} m/s)`);
  let i = await read();
  ok(i.go === true && i.brake === 0 && i.steer === 0 && i.drift === false, `${width}: held still it is full throttle and nothing else (${JSON.stringify(i)})`);
  // The race's own sound (the redesign A5): the engine's pitch follows the revs
  ok(await b.evaluate('(s => s.hz > 55 && s.hz <= 150)(window.__drift.audio)'), `${width}: sound: the engine runs at ${await b.evaluate('Math.round(window.__drift.audio.hz)')} Hz in gear ${await b.evaluate('window.__drift.audio.gear + 1')}`);
  ok(await b.evaluate("document.querySelectorAll('.dr-touch--circle').length === 1"), `${width}: the thumb's mark shows`);
  ok(await b.evaluate(`document.querySelector('.dr-touch--circle').getBoundingClientRect().bottom < ${y} - 40`), `${width}: the mark sits above the thumb, where the thumb does not cover it`);
  ok(await b.evaluate("document.getElementById('hint').classList.contains('fuera')"), `${width}: the first touch sends the hint away`);
  // Up does nothing; sideways steers (42 px of 85: under a third of the lock, through the curve)
  await move(8, rx, y - 60); i = await read();
  ok(i.go && i.steer === 0 && i.brake === 0, `${width}: slid up, nothing changes`);
  const a = await car();
  await move(8, rx + 42, y); i = await read();
  ok(i.go && i.steer > 0.25 && i.steer < 0.4, `${width}: slid to the right it steers right, gently (${i.steer.toFixed(2)})`);
  ok(await b.until(`window.__drift.g.car.th < ${a.th} - 0.02`, 5000), `${width}: and the car turns right on the throttle`);
  // The centre follows a thumb gone past its travel: 40 px back from far out is already less than full lock
  await move(8, rx + 200, y); i = await read();
  ok(i.steer === 1, `${width}: far out it is full lock`);
  await move(8, rx + 160, y); i = await read();
  ok(i.steer > 0 && i.steer < 0.6, `${width}: the centre followed the thumb: 40 px back answers at once (${i.steer.toFixed(2)})`);
  // Down brakes, and the wheel still steers
  // (90 px: the brake forgives part of the drop a thumb turning brings, a tester, 2026-12-03)
  await move(8, rx + 160, y + 90); i = await read();
  ok(i.brake === 1 && i.go === false && i.steer > 0, `${width}: slid down it brakes while it steers (${JSON.stringify(i)})`);
  ok(await b.evaluate("document.querySelector('.dr-touch--circle').classList.contains('dr-touch--brake')"), `${width}: the mark shows the brake`);
  ok(await b.until('window.__drift.g.car.brake > 0.5 && window.__drift.g.car.steer > 0.1', 2000), `${width}: the car knows the brake and the wheel applied (its brake lights and front wheels)`);
  // A tap of a second finger drifts, for a moment (the drift's way in by hand); held, it drifts while it is down
  // read in the same call as the tap: a slow CI runner let the moment pass between two calls
  ok(await b.evaluate(`(() => { const s = document.getElementById('stage');
    s.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 11, clientX: ${lx}, clientY: ${y}, bubbles: true, button: 0 }));
    s.dispatchEvent(new PointerEvent('pointerup', { pointerId: 11, bubbles: true }));
    return window.__drift.input.drift })()`) === true, `${width}: a tap of a second finger drifts`);
  await sleep(400);
  ok((await read()).drift === false, `${width}: only for a moment`);
  // The other thumb slides while this one still rests on the screen: it steers (the owner crashed twice, 2026-12-28)
  await finger(12, lx, y); await move(12, lx - 40, y); i = await read();
  ok(i.steer < 0 && i.drift === false, `${width}: the left thumb slides with the right one still down: the car turns left (${JSON.stringify(i)})`);
  await lift(12);
  await lift(8); await sleep(100);
  ok(await b.evaluate("document.querySelectorAll('.dr-touch').length === 0"), `${width}: lifting the thumb clears its mark`);
  ok((await read()).go === false, `${width}: and the car coasts`);
  // The barrier (decision 26): full lock held into it, the car slides along it and keeps going
  await b.evaluate('window.__drift.restart(); 1');
  await b.until("window.__drift.S.live && window.__drift.g.t === 0", 7000);
  await finger(8, rx, y); await move(8, rx + 200, y);
  ok(await b.until('window.__drift.g.touches >= 1 || window.__drift.g.car.scraping !== 0', 15000), `${width}: full lock held: the car meets the barrier`);
  // (it meets the barrier at a slant, loses speed, and pulls away along it)
  const p0 = await b.evaluate('window.__drift.g.progress');
  const on = await b.until(`window.__drift.g.progress > ${p0} + 15 && window.__drift.g.car.v > 5`, 15000), held = await car();
  ok(on && held.mode === 'play' && held.rescues === 0, `${width}: held against it the car keeps going (${held.v.toFixed(1)} m/s, ${held.touches} touches)`);
  await b.shot(`barrier-${width}`);
  await lift(8);
  // From the start line again, a clean autopilot run
  await b.evaluate('window.__drift.restart(); 1');
  await b.until("window.__drift.S.live && window.__drift.g.t === 0", 7000);
  await b.evaluate('window.__drift.autopilot(true); 1');
  await sleep(1500);
  ok(await b.evaluate("window.__drift.g.mode === 'play' && window.__drift.g.t > 0"), `${width}: the clock runs`);
  await b.shot(`stage-${width}`);
  ok(await b.until('window.__drift.g.gate >= 1', 15000), `${width}: the first line is crossed`);
  ok(/Puerta 2 de 3/.test(await b.evaluate("document.getElementById('gate').textContent")), `${width}: the HUD counts the lines`);
  ok(await b.until("document.querySelector('#screen-result.active')", 30000), `${width}: the run reaches the result`);
  const g = JSON.parse(await b.evaluate('JSON.stringify({ mode: window.__drift.g.mode, gates: window.__drift.g.splits.length, t: window.__drift.g.t })'));
  ok(g.mode === 'done' && g.gates === 3, `${width}: three lines and the finish (${g.gates}, ${g.mode})`);
  ok(/^\d:\d\d\.\d\d$/.test(await b.evaluate("document.getElementById('result-time').textContent")), `${width}: the result shows the time as m:ss.cc`);
  ok(await b.evaluate("!!document.querySelector('#fin-salidas a#btn-fin-menu')"), `${width}: the result goes back to the menu (C-19)`);
  ok(await b.evaluate('!!document.getElementById("btn-share") && !!document.getElementById("btn-again")'), `${width}: the result offers to play again and to share`);
  ok(await b.evaluate('document.documentElement.scrollWidth <= innerWidth'), `${width}: no sideways scroll`);
  await b.shot(`result-${width}`);
  ok(!b.errors.length, `${width}: no console errors` + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));

  if (width === 375) {
    // Paused when hidden, and a reload offers to continue the run
    await b.evaluate("document.getElementById('btn-again').click(); 1");
    // A thumb put down during the count is not ignored: it drives from «¡A jugar!» (the owner, 2026-12-02:
    // «si el jugador tiene el pulgar presionado en el countdown, no lo ignores»); the count lets it through
    ok(await b.until("document.querySelector('.cuenta-num')?.textContent === '2'", 4000), `${width}: «Jugar otra vez» counts again`);
    const under = "document.elementFromPoint(innerWidth / 2, innerHeight * 0.7)";
    ok(await b.evaluate(`(e => !!e && !e.closest('.cuenta') && !!e.closest('#stage'))(${under})`), `${width}: a thumb during the count lands on the stage, not on the count`);
    await b.evaluate(`(e => { e.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, clientX: innerWidth / 2, clientY: innerHeight * 0.7, bubbles: true, button: 0 })); return 1 })(${under})`);
    await sleep(300);
    ok(!(await b.evaluate('window.__drift.S.live')) && (await b.evaluate('window.__drift.g.car.v')) === 0, `${width}: no control during the count, the car still`);
    ok(await b.until("document.querySelector('.cuenta-num')?.textContent === '¡A jugar!'", 3000), `${width}: the count reaches «¡A jugar!» with the thumb down`);
    const go = Date.now();
    const moved = await b.until("window.__drift.S.live && window.__drift.g.car.v > 0.5", 1500), after = Date.now() - go;
    ok(moved && after < 400, `${width}: the thumb held through the count drives at «¡A jugar!» (the car moving ${after} ms after it)`);
    await lift(9);
    ok(await b.until("!document.getElementById('cuenta') && window.__drift.S.live", 3000), `${width}: «Jugar otra vez» starts a new run`);
    // The phone's Back mid-run: the same pause as ⏸ (back-guard.js askWith; the owner, 2026-12-02), never the sheet
    await b.evaluate("window.__oldRun = window.__drift.g; history.back(); 1");
    ok(await b.until("!document.getElementById('pause').hidden && window.__drift.S.paused", 2000) && await b.evaluate("!document.getElementById('back-guard') && !!document.getElementById('btn-restart').textContent && !!document.getElementById('btn-leave').textContent"), `${width}: Back mid-run opens the pause: go on, restart or quit`);
    await b.shot(`back-pause-${width}`);
    // A tap goes on, and Back asks again
    await b.evaluate("document.getElementById('pause').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); 1");
    ok(await b.until("document.getElementById('pause').hidden && !window.__drift.S.paused", 1000), `${width}: a tap on the pause goes on`);
    // (going on counts 3, 2, 1 again; Back during the count stops it with the race, under the menu nothing
    // goes on counting: the owner, 2026-12-02)
    ok(await b.until("!!document.getElementById('cuenta')", 1000), `${width}: going on counts again`);
    await b.evaluate("history.back(); 1");
    ok(await b.until("!document.getElementById('pause').hidden", 2000), `${width}: and Back pauses again`);
    ok(await b.evaluate("!document.getElementById('cuenta')"), `${width}: Back during the count stops it: no 3, 2, 1 over the pause`);
    await sleep(3500);
    ok(await b.evaluate("!window.__drift.S.live && window.__drift.S.paused && !document.getElementById('cuenta')"), `${width}: and nothing starts under the pause when the count would have ended`);
    await b.evaluate("document.getElementById('btn-restart').click(); 1");
    ok(await b.until("document.getElementById('pause').hidden && document.querySelector('#screen-play.active') && window.__drift.g !== window.__oldRun && window.__drift.g.t === 0", 3000) && await b.until("window.__drift.S.live && !window.__drift.S.paused", 7000), `${width}: «Reiniciar» starts the run over on the same stage`);
    ok(await b.evaluate("!!history.state?.backGuard"), `${width}: and Back still asks during the new run`);
    await b.evaluate("document.getElementById('btn-pause').click(); 1");
    ok(await b.evaluate("!document.getElementById('pause').hidden && window.__drift.S.paused && !!document.getElementById('btn-restart').textContent"), `${width}: ⏸ pauses the run, with the same «Reiniciar» and «Abandonar»`);
    const t = await b.evaluate('window.__drift.g.t'); await sleep(500);
    ok(await b.evaluate('window.__drift.g.t') === t, `${width}: the clock stops while paused`);
    await b.shot(`pause-${width}`);
    // The pause leads out: back to the cover, the run given up (no «partida a medias» offered for it)
    await b.evaluate("document.getElementById('btn-leave').click(); 1");
    ok(await b.until("document.querySelector('#screen-intro.active')", 2000) && await b.evaluate("!document.querySelector('#resume-slot .btn')"), `${width}: the pause's «Abandonar» goes to the cover, the run given up: nothing offered to continue`);
    await b.go(URL);
    ok(await b.until("document.querySelector('#screen-intro.active')", 3000) && (await sleep(500), await b.evaluate("!document.querySelector('#resume-slot .btn')")), `${width}: nor after a reload`);
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    await b.until("window.__drift.S.live", 7000);
    await b.evaluate('window.__drift.pause(); 1');
    ok(await b.evaluate("!document.getElementById('pause').hidden && window.__drift.S.paused"), `${width}: hiding the page pauses the run`);
    await b.go(URL);
    ok(await b.until("document.querySelector('#resume-slot .btn')", 2500), `${width}: after a reload the cover offers to continue`);
    await b.evaluate("document.getElementById('btn-resume').click(); 1");
    ok(await b.until("document.querySelector('#screen-play.active')", 2000), `${width}: «Continuar» goes back to the stage`);
    // The barrier: the car sent into it at speed; the hit is counted and the run goes on
    ok(await b.until("!document.getElementById('cuenta') && window.__drift.S.live", 7000), `${width}: the resumed run is live`);
    const into = `(() => { const g = window.__drift.g, c = g.car; g.mode = 'play'; g.hitCool = 0; c.th += 0.6; c.v = 30; return g.touches })()`;
    const before = await b.evaluate(into);
    ok(await b.until(`window.__drift.g.touches > ${before}`, 3000), `${width}: into the barrier at speed: a hit`);
    ok(await b.evaluate("window.__drift.g.mode === 'play' && window.__drift.g.rescues === 0 && !document.getElementById('lives')"), `${width}: the run goes on: nothing to count but the time`);
    await b.shot(`crash-${width}`);

    // The default view (the redesign, 2026-11-28): 3D from behind the car, with no choice on the cover
    await b.go(URL);
    await b.evaluate("localStorage.clear(); 1");
    await b.evaluate(UPRIGHT);
    await b.go(URL);
    ok(await b.evaluate("!document.getElementById('scene-pick')"), `${width}: the cover offers no 2D/3D choice: 3D is the game`);
    await b.shot(`cover-3d-${width}`);
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.S.live", 7000), `${width}: 3D: «Jugar» opens the stage`);
    const webgl = await b.evaluate("!!document.createElement('canvas').getContext('webgl')");
    ok(await b.evaluate('window.__drift.scene') === (webgl ? '3d' : '2d'), `${width}: 3D: the stage is drawn from behind the car (${webgl ? 'WebGL' : 'no WebGL here: 2D'})`);
    ok(/☝️/.test(await b.evaluate("document.getElementById('hint').textContent")), `${width}: 3D: the hint explains the thumb`);
    // The redesign, A1: the stage fills the screen
    // (the layout viewport, which a fixed stage fills: innerHeight may count a browser bar's room)
    ok(await b.evaluate("(r => Math.abs(r.top) < 1 && Math.abs(r.height - document.documentElement.clientHeight) < 1 && Math.abs(r.width - document.documentElement.clientWidth) < 1)(document.getElementById('stage').getBoundingClientRect())"), `${width}: the stage fills the screen while racing`);

    const tuning3d = await b.evaluate('JSON.stringify(window.__drift.tuning)');
    await b.evaluate('window.__drift.autopilot(true); 1');
    ok(await b.until('window.__drift.g.gate >= 1', 15000), `${width}: 3D: the car drives through the first line`);
    const before3d = await b.evaluate(into);
    ok(await b.until(`window.__drift.g.touches > ${before3d}`, 3000), `${width}: 3D: a hit on the barrier here too, and the run goes on`);
    await b.shot(`stage-3d-${width}`);
    await b.evaluate('window.__drift.drive(); 1');
    ok(await b.until("document.querySelector('#screen-result.active')", 5000), `${width}: 3D: the run reaches the result`);
    // The 2D fallback, as the lab's panel saves it
    // (a save from before v2, holding a control scheme and the old car's values, keeps only its view)
    await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 4, tuning: { accel: 3, topAsphalt: 99 }, view: { scene: '2d', scheme: 'wheel', scheme3d: 'wheel', mode: 'follow' } })); 1`);
    await b.go(URL);
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.scene === '2d'", 3000), `${width}: the 2D fallback draws the stage from above`);
    ok(await b.evaluate('JSON.stringify(window.__drift.tuning)') === tuning3d && await b.evaluate("/☝️/.test(document.getElementById('hint').textContent)"), `${width}: 2D drives the same car as 3D; an old save's values are dropped`);
    // (the stage's box and a touch on it, for the checks below)
    const sb = JSON.parse(await b.evaluate("JSON.stringify(document.getElementById('stage').getBoundingClientRect())"));
    const at = (type, x) => b.evaluate(`(() => { document.getElementById('stage').dispatchEvent(new PointerEvent('${type}', { pointerId: 5, clientX: ${x}, clientY: ${sb.y + sb.height * 0.6}, bubbles: true, button: 0 })); return 1 })()`);
    // The lab's second way to accelerate (a tester, 2026-12-02): by itself from the first touch, lifted or not
    await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 9, tuning: {}, view: { gas: 'auto', reach: 40 } })); 1`);
    await b.go(URL);
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.S.live", 7000), `${width}: auto: the stage opens`);
    ok((t => /A los lados: giras/.test(t) && t.split('|').length === 2)(await b.evaluate("[...document.querySelectorAll('#hint span')].map(x => x.textContent).join('|')")), `${width}: auto: the hint is two lines, steering and drifting (the owner, 2026-12-04)`);
    const gas = async () => JSON.parse(await b.evaluate('JSON.stringify(window.__drift.input)')).go;
    ok(await gas() === false && await b.evaluate("window.__drift.g.mode === 'ready'"), `${width}: auto: before the first touch the car waits`);
    await at('pointerdown', sb.x + sb.width / 2);
    await at('pointerup', sb.x + sb.width / 2);
    ok(await gas() === true && await b.until("window.__drift.g.mode === 'play' && window.__drift.g.car.v > 5", 4000), `${width}: auto: one tap, lifted, and the car goes on accelerating (${(await b.evaluate('window.__drift.g.car.v')).toFixed(1)} m/s)`);
    // (the brake begins further down: a thumb turning hard also slides down; the owner, 2026-12-02)
    const yDown = dy => b.evaluate(`(() => { document.getElementById('stage').dispatchEvent(new PointerEvent('pointermove', { pointerId: 5, clientX: ${sb.x + sb.width / 2}, clientY: ${sb.y + sb.height * 0.6} + ${dy}, bubbles: true })); return 1 })()`);
    await at('pointerdown', sb.x + sb.width / 2);
    // (the dot's lower edge against the mark's height: the red begins at 0.8; the owner, 2026-12-03: «si el
    // cursor toca la banda roja, obviamente frena»)
    const dotEdge = () => b.evaluate("(r => (document.querySelector('.dr-touch--circle .dr-touch-dot').getBoundingClientRect().bottom - r.top) / r.height)(document.querySelector('.dr-touch--circle').getBoundingClientRect())");
    await yDown(40);
    const soft = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.input)')), softEdge = await dotEdge();
    await yDown(48);
    const touch = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.input)')), touchEdge = await dotEdge();
    // (with the 40 px steering the brake keeps its own travel; a tester, 2026-12-03: «el dedo se le va para abajo»)
    const sag = JSON.parse(await b.evaluate(`(() => { document.getElementById('stage').dispatchEvent(new PointerEvent('pointermove', { pointerId: 5, clientX: ${sb.x + sb.width / 2 + 30}, clientY: ${sb.y + sb.height * 0.6} + 55, bubbles: true })); return JSON.stringify(window.__drift.input) })()`));
    await yDown(80);
    const hard = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.input)'));
    const band = await b.evaluate("getComputedStyle(document.querySelector('.dr-touch--circle')).getPropertyValue('--brake-from').trim()");
    const hardEdge = await dotEdge();
    await b.shot(`brake-band-${width}`);
    await at('pointerup', sb.x + sb.width / 2);
    ok(soft.brake === 0 && softEdge < 0.8 && touch.brake > 0 && touchEdge > 0.8 && hardEdge > touchEdge && hardEdge <= 1.001, `${width}: auto: the dot touches the red fifth exactly when the brake begins (its edge at 40 px ${softEdge.toFixed(3)}, no brake; at 48 px ${touchEdge.toFixed(3)}, brake ${touch.brake.toFixed(2)}; at 80 px ${hardEdge.toFixed(3)})`);
    ok(soft.brake === 0 && hard.brake > 0.5 && sag.brake === 0 && band === '80%', `${width}: auto, 40 px steering: 40 px down does not brake, nor 55 px while turning, 80 px does; the mark's bottom fifth is red (${soft.brake}, ${sag.brake}, ${hard.brake.toFixed(2)}, ${band})`);
    await b.evaluate('window.__drift.pause(); window.__drift.unpause(); 1');
    ok(await gas() === false, `${width}: auto: after a pause it waits for a touch again`);
    // The lab's brake at the turn's end (the owner, 2026-12-04), as the 🔧 panel saves it: a thin red rim at the
    // mark's sides; full lock, even pushed a little further, does not brake; pushed well past it, the car brakes
    // with the wheel at full lock that way and the mark turns red; down does not brake
    await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 9, tuning: {}, view: { gas: 'auto', reach: 40, edgeBrake: true, edgePush: 20 } })); 1`);
    await b.go(URL);
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.S.live", 7000), `${width}: edge brake: the stage opens`);
    const cx = sb.x + sb.width / 2, input = async () => JSON.parse(await b.evaluate('JSON.stringify(window.__drift.input)'));
    await at('pointerdown', cx);
    await yDown(80);
    const down = await input();
    await at('pointermove', cx);
    await at('pointermove', cx - 40);
    await at('pointermove', cx - 55);
    const turning = await input(), marked = await b.evaluate("(r => r.classList.contains('dr-touch--edge') && !r.classList.contains('dr-touch--brake') && Math.abs(r.getBoundingClientRect().width - 2 * (40 + 20 + 15)) < 2 && getComputedStyle(r).opacity === '0.3')(document.querySelector('.dr-touch--circle'))");
    await b.shot(`edge-band-${width}`);
    await at('pointermove', cx - 90);
    const edge = await input(), edgeRed = await b.evaluate("document.querySelector('.dr-touch--circle').classList.contains('dr-touch--brake')");
    await b.shot(`edge-brake-${width}`);
    await at('pointerup', cx - 90);
    ok(down.brake === 0 && turning.brake === 0 && turning.steer === -1 && marked, `${width}: edge brake: down does not brake; full lock left, 15 px past, steers without braking; the mark spans the whole way out (full lock, the push, the red rim) at 30 % opacity (${down.brake}, ${turning.steer})`);
    ok(edge.brake === 1 && edge.steer === -1 && edgeRed, `${width}: edge brake: pushed well past full lock it brakes fully, the wheel at full lock left, the mark red (${edge.brake}, ${edge.steer})`);
    // The brake's cue at the screen's edge instead of the mark (the owner, 2026-12-04): no mark, a red glow on
    // the side of the bend, faint while pushing toward the brake, strong while braking
    await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 9, tuning: {}, view: { gas: 'auto', reach: 40, edgeBrake: true, edgePush: 20, cue: 'glow' } })); 1`);
    await b.go(URL);
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.S.live", 7000), `${width}: glow: the stage opens`);
    const glowAt = () => b.evaluate("JSON.stringify((g => g && { cls: g.className, a: Number(g.style.getPropertyValue('--ga')), mark: !!document.querySelector('.dr-touch--circle') })(document.querySelector('.dr-glow')))").then(JSON.parse);
    await at('pointerdown', cx); await at('pointermove', cx - 40); await at('pointermove', cx - 50);
    const nearing = await glowAt();
    await at('pointermove', cx - 90);
    const glowBrake = await glowAt(), glowIn = await input();
    await b.shot(`glow-brake-${width}`);
    await at('pointerup', cx - 90);
    ok(nearing && !nearing.mark && /dr-glow--left/.test(nearing.cls) && nearing.a > 0 && nearing.a < 0.45 && !/dr-touch--brake/.test(nearing.cls), `${width}: glow: no mark; pushing left toward the brake a faint red at the left edge (${JSON.stringify(nearing)})`);
    ok(glowBrake && /dr-touch--brake/.test(glowBrake.cls) && glowBrake.a > 0.8 && glowIn.brake === 1 && glowIn.steer === -1, `${width}: glow: braking, strong red, the wheel at full lock (${JSON.stringify(glowBrake)})`);
    // A car value nudged in the panel and kept (the owner drove a slower car a day without knowing,
    // 2026-12-02): the cover says which, one tap back; the panel folds the car's values, marked
    await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 9, tuning: { top: 38 }, view: { gas: 'hold', reach: 85 } })); 1`);
    await b.go(URL);
    ok(await b.until("document.getElementById('tuned-note')", 3000) && /top 38 \(44\)/.test(await b.evaluate("document.getElementById('tuned-note').textContent")), `${width}: tuned: the cover says the car is not the shipped one, and which value («top 38 (44)»)`);
    await b.shot(`tuned-${width}`);
    if (await b.evaluate("!!document.getElementById('btn-tune')")) {
      await b.evaluate("document.getElementById('btn-tune').click(); 1");
      ok(await b.until("document.getElementById('tune-car')?.open && document.querySelector('#tune-car .cambiado')", 2000), `${width}: tuned: in the panel the car's values are open, the changed one marked`);
      // (the car's height on the screen, the owner's to change: 10 % up by default, 2026-12-03)
      ok(await b.evaluate("(i => !!i && i.value === '10' && i.max === '24')(document.querySelector('#tuning-layer input[aria-label^=\"Altura del auto\"]'))"), `${width}: tuned: the panel offers the car's height on the screen, 10 % by default`);
      await b.evaluate("document.getElementById('btn-tune-close').click(); 1");
    }
    await b.evaluate("document.getElementById('btn-untune').click(); 1");
    ok(await b.until("!document.getElementById('tuned-note') && window.__drift.tuning.top === 44", 2000), `${width}: tuned: one tap back to the shipped car`);
    await b.go(URL);
    ok(await b.evaluate("!document.getElementById('tuned-note')"), `${width}: tuned: and it stays so`);
    ok(!b.errors.length, `${width}: 3D: no console errors` + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
  }
  // The ghost (ghost.js), on this week's circuit (the test stage never has one): a record kept on the
  // phone races the run, the HUD shows the gap to it, the result shows the record
  await b.go(SITE + '/drift/?x');
  const made = await b.evaluate(`(async () => {
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem('juegos-de-salon:drift:orient', '{"pick":"portrait"}');
    const E = await import('/drift/engine.js'), T = await import('/drift/tracks.js'), Gh = await import('/drift/ghost.js');
    const track = E.buildTrack(T.TRACKS[T.courseFor(Date.now())]), g = E.newGame({ track, mode: 'play' }), rec = Gh.recorder();
    for (let i = 0; i < 120 * 400 && g.mode !== 'done'; i++) { E.step(g, E.autopilot(g)); rec.add(g); }
    const gh = rec.ghost(g);
    // (raced in blue with flames: the ghost wears its driver's colour and design)
    return !!gh && Gh.keep({ ...gh, colour: 'blue', pattern: 'flames' }) && gh.time;
  })()`);
  ok(made > 0, `${width}: ghost: an autopilot race is kept as the circuit's record`);
  await b.go(SITE + '/drift/?x');
  // (the rivals found before the start: a tap before they arrive races the record alone, «Tu récord» with
  // no 👻 and no rivals, and the standings below failed three times on 2026-12-09, runs 48303227194,
  // 48377032763, 48432182186; the cover's rivals checks wait for them the same way)
  await b.until('!!window.__drift.rivals', 15000);
  await b.evaluate("document.getElementById('btn-play').click(); 1");
  ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.S.live", 7000), `${width}: ghost: the stage opens`);
  await b.evaluate('window.__drift.autopilot(true); window.__drift.g.mode = "play"; 1');
  // (no 👻 gap under the clock since 2026-12-02: the standings say it, the owner)
  // (20 s: driven in real frames, 3 s of race took over 8 on a slow GitHub runner, 2026-12-09; the poll returns as soon as it passes)
  ok(await b.until("window.__drift.g.t > 3000 && !document.getElementById('ghost-gap')", 20000), `${width}: ghost: no gap under the clock, the standings say it`);
  // The standings (the owner, 2026-12-01): a row for each ghost and the player, the leader's gap «Líder»,
  // the others' «+n,n»; ghosts with no name are «Fantasma n»
  ok(await b.until("window.__drift.standings.length === window.__drift.ghosts + 1 && window.__drift.standings.every(r => r[2] !== '')", 8000), `${width}: standings: a row for each car, with its gap`);
  const st = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.standings)'));
  ok(st.some(r => r[0] === 'Tú') && st.every(r => r[0] === 'Tú' || /^👻\s/.test(r[0]) || /^Fantasma( \d)?$/.test(r[0]) || STAND.test(r[0])) && st[0][2] === 'Líder' && st.slice(1).every(r => /^\+\d+[.,]\d\d$/.test(r[2])), `${width}: standings: «Tú» and the ghosts, the leader and the gaps to it (${JSON.stringify(st)})`);
  ok(await b.evaluate("window.__drift.ghostDesigns[0] === 'blue:flames'"), `${width}: ghost: the record races in its driver's colour and design, the rivals in theirs (${await b.evaluate('JSON.stringify(window.__drift.ghostDesigns)')})`);
  await b.shot(`ghost-${width}`);
  // Three laps (the redesign A4): the HUD counts them; a gate passed flashes no split against the ghost
  // (the owner, 2026-12-03: «No la incluyas porque ahora tenemos la tabla de posiciones always-on»)
  ok(/^Vuelta 1 de 2$/.test(await b.evaluate("document.getElementById('gate').textContent")), `${width}: laps: the HUD reads «Vuelta 1 de 2»`);
  await b.evaluate("window.__flashes = []; new MutationObserver(() => document.querySelectorAll('#stage .dr-flash').forEach(f => window.__flashes.push(f.textContent))).observe(document.getElementById('stage'), { childList: true }); 1");
  const gate0 = await b.evaluate('window.__drift.g.gate');
  // (60 s: driven in real frames, and a slow GitHub runner took over 30, 2026-12-05; the poll returns as soon as it passes)
  ok(await b.until(`window.__drift.g.gate > ${gate0}`, 60000), `${width}: laps: a gate passed`);
  const flashes = JSON.parse(await b.evaluate('JSON.stringify(window.__flashes)'));
  ok(!flashes.some(f => f.includes('👻')), `${width}: laps: no 👻 split over the road, the standings say it (${JSON.stringify(flashes)})`);
  // The drift's charge (the redesign, A2; the storm gauge since 2026-12-07, storm.js): the gauge shows it charging, then burning
  // (the run held still meanwhile, so the engine does not fire or drop the charge set here)
  // (and no turbo burning: the autopilot drifts by itself now and may have just fired one, which shows
  // the gauge lit, not charging; on CI's slower page it had, 2026-12-01)
  await b.evaluate('(g => { window.__drift.S.paused = true; g.mode = "play"; g.boost = 0; g.boostLevel = 0; g.drift = 1.2; g.driftLevel = 2; return 1 })(window.__drift.g)');
  const charging = await b.until("!document.getElementById('storm').hidden && document.getElementById('storm').dataset.charge === 'charging'", 3000);
  ok(charging, `${width}: drifting, the turbo gauge shows its charge` + (charging ? '' : ` (${await b.evaluate("JSON.stringify({ mode: window.__drift.g.mode, drift: window.__drift.g.drift, level: window.__drift.g.driftLevel, boost: window.__drift.g.boost, paused: window.__drift.S.paused, live: window.__drift.S.live, charge: document.getElementById('storm').dataset.charge, hidden: document.getElementById('storm').hidden })")})`));
  await b.shot(`turbo-${width}`);
  await b.evaluate('(g => { g.drift = 0; g.driftLevel = 0; g.boost = 0.8; g.boostLevel = 2; return 1 })(window.__drift.g)');
  ok(await b.until("document.getElementById('storm').dataset.charge === 'burning'", 2000), `${width}: the gauge burns with the turbo (${await b.evaluate("JSON.stringify({ mode: window.__drift.g.mode, boost: window.__drift.g.boost, charge: document.getElementById('storm').dataset.charge })")})`);
  await b.evaluate('window.__drift.S.paused = false; 1');
  // A turbo fired is a reward: its name pops over the car and the screen's edges flare in its colour
  ok(await b.until("!!document.querySelector('.dr-boom') && !!document.querySelector('.dr-flare')", 30000), `${width}: a turbo fired pops its name («${await b.evaluate("document.querySelector('.dr-boom')?.textContent || ''")}»)`);
  await b.shot(`boom-${width}`);
  // A pad on the road (pickups.js): driven over, it fires a turbo and pops its name; the race clock is untouched
  await b.evaluate(`(g => { const k = g.track.pickups.findIndex(p => p.kind === 'short'), pk = g.track.pickups[k], c = Math.cos(pk.h), s = Math.sin(pk.h);
    const x = pk.x - c * 4, y = pk.y - s * 4;
    window.__drift.autopilot(false); g.mode = 'play'; g.taken[k] = -1; g.boost = 0; g.idx = Math.max(0, pk.i - 3); g.progress = pk.s - 4;
    document.querySelectorAll('.dr-boom').forEach(x => x.remove());
    // (every name that pops is kept as it enters: it lives 0.9 s, less than two questions take on a slow GitHub runner, PR #2490, 2026-12-29)
    window.__booms = []; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList?.contains('dr-boom')) window.__booms.push(n.textContent); }))).observe(document.getElementById('stage'), { childList: true });
    Object.assign(g.car, { x, y, px: x, py: y, z: 0, th: pk.h, h: pk.h, v: 25, vx: c * 25, vy: s * 25 }); return 1 })(window.__drift.g)`);
  ok(await b.until("window.__drift.g.boost > 0", 3000), `${width}: a pad driven over fires a turbo (${await b.evaluate('window.__drift.g.boost.toFixed(2)')} s)`);
  const popped = await b.until("window.__booms.includes('⚡ ¡Turbo!')", 3000);
  await b.shot(`pad-${width}`);
  ok(popped, `${width}: and pops «⚡ ¡Turbo!» (${await b.evaluate('JSON.stringify(window.__booms)')})`);
  ok(await b.evaluate("!document.querySelector('.dr-gain')"), `${width}: no time taken off: the clock is the time`);
  await b.evaluate('window.__drift.autopilot(true); 1');
  // The pace notes (the redesign, A1): the next bend's direction and grade, before it comes
  ok(await b.until("!document.getElementById('note').hidden && /izquierda|derecha/.test(document.getElementById('note').getAttribute('aria-label'))", 40000), `${width}: a pace note reads the next bend («${await b.evaluate("document.getElementById('note').getAttribute('aria-label')")}»)`);
  ok(await b.evaluate("document.querySelectorAll('#note svg path').length >= 2"), `${width}: the note draws its arrow`);
  // (option C without the board, the owner, 2026-12-01: the arrow alone, coloured by how sharp; no number)
  ok(await b.evaluate("[...document.querySelectorAll('#note .dr-note-bend')].every(x => ['soft', 'medium', 'sharp', 'hairpin'].includes(x.dataset.band) && !/\\d/.test(x.textContent) && getComputedStyle(x).color !== getComputedStyle(document.getElementById('note')).color)"), `${width}: the note's arrow is coloured by how sharp, no number`);
  await b.shot(`note-${width}`);
  // The top widgets in line (the owner, 2026-12-02: «reorganizar los widgets superiores para que queden mejor
  // alineados»): the standings right under the clock and the lap; the note and the turbo's gauge in the gap
  // between the clock and ⏸, the turbo under the note; nothing touching anything else
  // (the storm gauge's bar where it was last drawn, in the stage's pixels: the stage fills the screen upright)
  const hud = JSON.parse(await b.evaluate(`(() => { const D = window.__drift; D.S.paused = true;
    const r = Object.fromEntries(['clock', 'gate', 'note', 'stand', 'btn-pause', 'btn-tune', 'map'].map(id => [id, (b => ({ l: b.left, t: b.top, r: b.right, b: b.bottom }))(document.getElementById(id).getBoundingClientRect())]));
    const s = D.stormBox, at = document.getElementById('stage').getBoundingClientRect(); if (s) r.turbo = { l: at.left + s.left, t: at.top + s.top, r: at.left + s.right, b: at.top + s.bottom };
    D.S.paused = false; return JSON.stringify(r); })()`));
  const apart = (a, c) => a.r <= c.l || c.r <= a.l || a.b <= c.t || c.b <= a.t;
  const ids = Object.keys(hud).filter(k => k !== 'btn-tune' || hud[k].r > hud[k].l);
  const touching = ids.flatMap((a, i) => ids.slice(i + 1).filter(c => !(a === 'gate' || c === 'gate') && !apart(hud[a], hud[c])).map(c => `${a}×${c}`));
  ok(hud.stand.t - hud.gate.b <= 12 && hud.stand.t > hud.gate.b && hud.note.t < hud.clock.b && hud.note.l > hud.clock.r && hud.note.r < hud['btn-pause'].l && !!hud.turbo && hud.turbo.t >= hud.note.b && !touching.length,
    `${width}: the top widgets in line: the standings under the clock, the note and the turbo between the clock and ⏸ (${touching.join(', ') || 'none touching'})`);
  await b.evaluate('window.__drift.drive(); 1');
  ok(await b.until("document.querySelector('#screen-result.active')", 8000), `${width}: ghost: the run reaches the result`);
  ok(await b.evaluate('(g => g.lapTimes.length === 2 && g.lap === 1 && g.lapTimes.every(t => t > 15000))(window.__drift.g)'), `${width}: laps: two laps, each timed (${await b.evaluate('JSON.stringify(window.__drift.g.lapTimes)')})`);
  ok(/(^|\n)👻 Tu récord: \d:\d\d\.\d\d\.$/.test(await b.evaluate("document.getElementById('result-ghost').hidden ? '' : document.getElementById('result-ghost').textContent")), `${width}: ghost: the result shows the standing record (the autopilot's run is never one)`);
  // The result, simple (the owner, 2026-12-02: «simplifiquemos … legible y fácil de entender»): the big time; no
  // medal line (the owner, 2026-12-05), no score, no sum, no laps, no squares, no «🏁 Llegada» over the table
  ok(await b.evaluate("!document.getElementById('result-medal') && !/Medalla de/.test(document.getElementById('screen-result').textContent) && !document.querySelector('#screen-result .dr-sum, #result-sum, #result-laps, #result-score, #result-sectors') && !/Puntaje|Llegada|🏁 \\d/.test(document.getElementById('screen-result').textContent)"), `${width}: result: the time, no medal line, nothing else above the table`);
  // The share keeps the squares, one line a lap
  ok(await b.evaluate("(m => !!m)(window.__drift.result.marks)"), `${width}: result: the stretches are still measured, for the share`);
  ok(await b.evaluate('document.documentElement.scrollWidth <= innerWidth'), `${width}: ghost: no sideways scroll`);
  await b.shot(`result-ghost-${width}`);
  ok(!b.errors.length, `${width}: ghost: no console errors` + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
  // The three rivals (rivals.js, board.js; the owner, 2026-12-01), once, at 320: a board of two real
  // players and one who could not have driven their time; this phone's record slower than all of them
  if (width === 320) {
    await b.go(SITE + '/drift/?x');
    const seeded = JSON.parse(await b.evaluate(`(async () => {
      localStorage.clear(); sessionStorage.clear(); localStorage.setItem('juegos-de-salon:drift:orient', '{"pick":"portrait"}');
      const E = await import('/drift/engine.js'), T = await import('/drift/tracks.js'), Gh = await import('/drift/ghost.js');
      const P = await import('/drift/pacer.js'), R = await import('/drift/rivals.js');
      const track = E.buildTrack(T.TRACKS[T.courseFor(Date.now())]), k = R.boardKey(track), ke = R.everKey(track);
      const ana = P.pacerGhost(track, { level: 'expert' }), luis = P.pacerGhost(track, { level: 'intermediate' }), me = P.pacerGhost(track, { level: 'novice' });
      // (a run of this week: only such a run goes on the week's board)
      Gh.keep({ ...me, sim: undefined, wk: T.weekOf(Date.now()) });
      const at = Date.now(), cheat = { ...ana, time: 30000, clock: 30000 + (ana.clock - ana.time) };
      const times = { aaaa0001: { t: ana.time, n: 'Ana', co: 'CL', at }, aaaa0002: { t: luis.time, n: 'Luis', at }, aaaa0003: { t: 30000, n: 'Rayo', at } };
      const ghosts = { aaaa0001: { t: ana.time, g: R.encode(ana) }, aaaa0002: { t: luis.time, g: R.encode(luis) }, aaaa0003: { t: 30000, g: R.encode(cheat) } };
      // (and one who drove it in another week: on the board of all time only)
      const olga = { t: luis.time + 700, n: 'Olga', at };
      localStorage.setItem('juegos-de-salon:prueba:records-db', JSON.stringify({ driftTimes: { [k]: times, [ke]: { aaaa0004: olga } }, driftGhosts: { [k]: ghosts, [ke]: { aaaa0004: { t: olga.t, g: R.encode({ ...luis, time: olga.t }) } } }, records: { todoterreno: { siempre: { bbbb0001: { n: 'Jiri', co: 'US', s: 90, ms: 1, k: 1 }, bbbb0002: { n: 'Mica', co: 'CL', s: 80, ms: 1, k: 2 }, bbbb0003: { n: 'Pedro', co: 'BR', s: 70, ms: 1, k: 3 }, bbbb0004: { n: 'Sofía', co: 'AR', s: 60, ms: 1, k: 4 } } } } }));
      // A profile on this phone (the test store), so its record goes up to the board from the cover
      const { jugador } = await import('/assets/js/jugador.js'); const J = await jugador(); await J.crear('Eva', '1234');
      return JSON.stringify({ k, ke, ana: ana.time, luis: luis.time, me: me.time, jid: J.yo().jid });
    })()`));
    await b.go(SITE + '/drift/?x');
    ok(await b.until('!!window.__drift.rivals', 15000), `320: rivals: found on the cover`);
    const rv = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.rivals.rivals.map(r => ({ kind: r.kind, n: r.n, name: r.name, t: r.t, ghost: r.ghost?.name, laps: !!r.ghost?.s })))'));
    // (the stand-ins are spread, from the fastest to one a third behind: the three nearest above a novice's
    // time are Luis and the two slower stand-ins, apart, not three times in a pack)
    ok(rv.length === 2 && rv.every(r => r.t < seeded.me) && rv.every(r => r.ghost === r.name && r.laps), `320: rivals: the two just above this phone's time, each racing a run under its name (${JSON.stringify(rv)})`);
    ok(!rv.some(r => r.name === 'Rayo'), '320: rivals: a time no person could drive is left out');
    // The rivals are the ranking's three just above the player, by the names it shows (the owner, 2026-12-01)
    ok(await b.until("document.querySelectorAll('#board .rk-fila').length >= 3", 15000), '320: cover ranking: shown under «Jugar»');
    // Each time's car beside it (lab drift-board-cars, held on for the scripts; board-car.js): one per row, left
    // of the time; one line a row while every name fits whole, else the gap under the time (game.js fitBoard;
    // the owner, 2026-12-07 and 2026-12-09: stacked on a 412 px Pixel was too tall, one line on a 393 px iPhone cut «P…»)
    const measure = () => b.evaluate(`(() => { const f = [...document.querySelectorAll('#board .rk-fila')];
      return JSON.stringify({ rows: f.length, cars: f.filter(x => x.querySelector('.dr-car canvas')?.width > 0).length,
        left: f.every(x => { const c = x.querySelector('.dr-car'), t = x.querySelector('.rk-puntos'); return c && c.getBoundingClientRect().right <= t.getBoundingClientRect().left; }),
        under: f.filter(x => x.querySelector('.rk-tiempo').textContent).every(x => x.querySelector('.rk-tiempo').getBoundingClientRect().top >= x.querySelector('.rk-puntos').getBoundingClientRect().bottom - 2),
        stack: document.getElementById('board').classList.contains('dr-board--stack'),
        cut: f.map(x => x.querySelector('.rk-n')).filter(n => n.textContent.length <= 8 && n.scrollWidth > n.clientWidth + 1).map(n => n.textContent),
        sw: document.documentElement.scrollWidth, vw: innerWidth }); })()`).then(JSON.parse);
    const cars = await measure();
    ok(cars.cars === cars.rows && cars.left && cars.under === cars.stack && !cars.cut.length && cars.sw <= cars.vw, `320: cover ranking: each time's car left of it, the gap under the time only when stacked, no short name cut (${JSON.stringify(cars)})`);
    await b.evaluate("(e => scrollTo(0, e.getBoundingClientRect().top + scrollY - 12))(document.getElementById('board')); 1");
    await b.shot('board-cars-320');
    // A wide phone (a Pixel 9 Pro, 412 px): short names fit, so one line a row
    await b.resize(412, 915); await sleep(300);
    const wide = await measure();
    ok(wide.cars === wide.rows && wide.left && !wide.stack && !wide.under && !wide.cut.length && wide.sw <= wide.vw, `412: cover ranking: one line a row while every name fits (${JSON.stringify(wide)})`);
    await b.evaluate("(e => scrollTo(0, e.getBoundingClientRect().top + scrollY - 12))(document.getElementById('board')); 1");
    await b.shot('board-cars-412');
    // A name that would be cut on one line (as «Pancho (tú)» on a 393 px iPhone): the rows stack, the gap under the time
    await b.evaluate("document.querySelector('#board .rk-fila .rk-n').textContent = 'Maximiliano Ugarte'; 1");
    await b.resize(393, 852); await sleep(300);
    const long = await measure();
    ok(long.stack && long.under && long.left && long.sw <= long.vw, `393: cover ranking: a name that does not fit stacks the rows (${JSON.stringify(long)})`);
    await b.shot('board-cars-393');
    await b.resize(); await sleep(300);
    // (the week's ranking: the rivals are this week's; «Siempre», the first tab, also has other weeks' times)
    await b.evaluate("document.querySelector('#board .rk-seg [data-p=semana]').click(); 1");
    const aboveMe = JSON.parse(await b.evaluate("(f => JSON.stringify(f.slice(Math.max(0, f.findIndex(x => x.classList.contains('yo')) - 2), f.findIndex(x => x.classList.contains('yo'))).map(x => x.querySelector('.rk-n').textContent.replace(/^\\S+\\u00a0/, ''))))([...document.querySelectorAll('#board .rk-fila')])"));
    ok(JSON.stringify(aboveMe) === JSON.stringify(rv.map(r => r.n)), `320: rivals: the very two the ranking shows above the player (${JSON.stringify(aboveMe)})`);
    await b.evaluate("document.querySelector('#board .rk-seg [data-p=siempre]').click(); 1");
    // One race, no choice (the owner, 2026-12-04): under the week, exactly who, then the record's time
    ok(!(await b.evaluate("!!document.getElementById('ghost-pick')")), '320: rivals: no choice of whom to race');
    const lines = JSON.parse(await b.evaluate("JSON.stringify([...document.querySelectorAll('#ghost-rivals span')].map(s => s.textContent.replace(/\\u00a0/g, ' ')))"));
    ok(lines[0] === `Juegas contra ti mismo y 2 jugadores mejores: ${rv[0].n} y ${rv[1].n}.` && /^Tu récord: \d+:\d{2}\.\d\d$/.test(lines[1]), `320: rivals: the cover says exactly who, and the record's time (${JSON.stringify(lines)})`);
    ok(await b.evaluate("(w => w.contains(document.getElementById('ghost-rivals')) && document.getElementById('week-name').compareDocumentPosition(document.getElementById('ghost-rivals')) & Node.DOCUMENT_POSITION_FOLLOWING)(document.getElementById('week'))"), '320: rivals: the line sits in the week\'s card, under its name');
    // The card (the owner, 2026-12-04): the circuit on the left as tall as the text, the record's clock in yellow
    const card = JSON.parse(await b.evaluate("(s => JSON.stringify({ w: s.getBoundingClientRect().width, h: s.getBoundingClientRect().height, left: s.getBoundingClientRect().right <= document.querySelector('.dr-week-text').getBoundingClientRect().left, rec: !!document.querySelector('#ghost-rivals .dr-week-record b') }))(document.getElementById('week-shape'))"));
    const next = await b.evaluate("document.getElementById('week-next').textContent");
    ok(/^Nuevo circuito en ([2-9]|1[0-4]) días$/.test(next), `320: cover: the week's card says when the next circuit comes («${next}»)`);
    // (the pill sits on the card's top-right edge, clear of the kicker, inside the card's sides: the owner, 2026-12-10)
    const pill = JSON.parse(await b.evaluate("(() => { const r = id => document.getElementById(id).getBoundingClientRect(), p = r('week-next'), k = r('week-kicker'), c = r('week'); return JSON.stringify({ edge: Math.abs((p.top + p.bottom) / 2 - c.top) < 1.5, right: c.right - p.right, inside: p.left >= c.left, gap: k.top - p.bottom }); })()"));
    ok(pill.edge && pill.inside && pill.right > 0 && pill.right < 20 && pill.gap >= 4, `320: cover: the next-course pill on the card's top-right edge, clear of the kicker (${JSON.stringify(pill)})`);
    ok(card.w >= 56 && card.h >= 56 && card.left && card.rec, `320: cover: the week's card, the circuit large on the left and the record's clock marked (${JSON.stringify(card)})`);
    await b.shot('mine-cover-320');
    // The week's course on the cover, its name and its shape (the owner, 2026-12-02: «Esta semana: Mercer Island»)
    const week = await b.evaluate("document.getElementById('week').hidden ? '' : document.getElementById('week').getAttribute('aria-label')");
    ok(/^Esta semana: \S/.test(week) && await b.evaluate("document.getElementById('week-kicker').textContent === 'Esta semana' && !!document.getElementById('week-name').textContent") && await b.evaluate("(c => c.width > 0 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0))(document.getElementById('week-shape'))"), `320: cover: the week's course by name, its shape drawn («${week}»)`);
    ok(await b.evaluate(`(k => /^[a-z0-9]{1,12}-[0-9]{2,5}$/.test(k) && /[a-z]\\d{4}-/.test(k))('${seeded.k}')`), `320: the board is the week's (${seeded.k})`);
    ok(await b.evaluate(`(r => r?.t === ${seeded.me})(JSON.parse(localStorage.getItem('juegos-de-salon:prueba:records-db')).driftTimes['${seeded.k}']['${seeded.jid}'])`), '320: rivals: the record on this phone went up to the board');
    // A better time of this player's on the week's board (driven on another phone): the cover's «Tu récord» shows it, not this phone's slower one (the owner, 2026-12-09)
    const DB = 'juegos-de-salon:prueba:records-db', kept = await b.evaluate(`localStorage.getItem('${DB}')`), faster = seeded.me - 4000;
    await b.evaluate(`(d => { d.driftTimes['${seeded.k}']['${seeded.jid}'].t = ${faster}; localStorage.setItem('${DB}', JSON.stringify(d)); return 1; })(JSON.parse(localStorage.getItem('${DB}')))`);
    await b.go(SITE + '/drift/?x');
    const want = await b.evaluate(`import('/drift/engine.js').then(E => E.clock(${faster}))`);
    ok(await b.until(`(r => r?.textContent.includes('${want}'))(document.querySelector('#ghost-rivals .dr-week-record'))`, 15000), `320: rivals: «Tu récord» is the board's better time from another phone (${want}; «${await b.evaluate("document.querySelector('#ghost-rivals .dr-week-record')?.textContent")}»)`);
    // The leader (the owner, 2026-12-15): first on the board, a time between gold and the ace: the ace's ghost
    // only, under its medal's name; past the ace, three drivers about its time
    const medals = JSON.parse(await b.evaluate(`Promise.all([import('/drift/engine.js'), import('/drift/tracks.js'), import('/drift/pacer.js'), import('/drift/season.js')]).then(([E, T, P, S]) => { const tr = E.buildTrack(T.TRACKS[T.courseFor(Date.now())]), m = P.medalsOf(P.pacerGhost(tr, { level: 'expert' }), tr.id); return JSON.stringify({ gold: m.gold, ace: S.aceOf(m) }); })`));
    for (const [t, want] of [[Math.round((medals.gold + medals.ace) / 2), 'ace'], [medals.ace - 300, 'near']]) {
      await b.evaluate(`(d => { for (const j of Object.keys(d.driftTimes['${seeded.k}'])) if (j !== '${seeded.jid}') delete d.driftTimes['${seeded.k}'][j]; d.driftTimes['${seeded.k}']['${seeded.jid}'].t = ${t}; localStorage.setItem('${DB}', JSON.stringify(d)); return 1; })(JSON.parse(localStorage.getItem('${DB}')))`);
      await b.go(SITE + '/drift/?x');
      await b.until('!!window.__drift.rivals', 15000);
      const lr = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.rivals.rivals.map(r => ({ kind: r.kind, level: r.level, near: !!r.near, name: r.name, t: r.t, ghost: r.ghost?.name, laps: !!r.ghost?.s })))'));
      const line = await b.evaluate("document.querySelector('#ghost-rivals span')?.textContent.replace(/\\u00a0/g, ' ')");
      if (want === 'ace') ok(lr.length === 1 && lr[0].kind === 'medal' && lr[0].level === 3 && lr[0].t === medals.ace && lr[0].ghost === lr[0].name && /As/.test(lr[0].name) && lr[0].laps && line === 'Juegas contra ti mismo y el fantasma As.', `320: leader: between gold and the ace, the ace's ghost only («${line}», ${JSON.stringify(lr)})`);
      else ok(lr.length === 3 && lr.every(r => r.near && r.laps) && lr.some(r => r.t < medals.ace) && lr.some(r => r.t > medals.ace) && line === 'Juegas contra ti mismo y tres pilotos cerca del As.', `320: leader: past the ace, three drivers about its time («${line}», ${JSON.stringify(lr.map(r => r.t))})`);
      await b.shot(`leader-${want}-320`);
    }
    await b.evaluate(`localStorage.setItem('${DB}', ${JSON.stringify(kept)}); 1`);
    await b.go(SITE + '/drift/?x');
    await b.until('!!window.__drift.rivals', 15000);
    // The circuit's ranking on the cover (the owner, 2026-12-01): the first three with their medals, among
    // them only real players (no made-up names since the launch), and the player's own row
    const board = JSON.parse(await b.evaluate("JSON.stringify([...document.querySelectorAll('#board .rk-fila')].map(f => f.innerText.replace(/\\s+/g, ' ').trim()))"));
    ok(/^🥇 /.test(board[0]) && /^🥈 /.test(board[1]) && /^🥉 /.test(board[2]) && board.every((x, i) => (i ? /\d:\d\d\.\d\d \+\d+,\d\d$/ : /\d:\d\d\.\d\d$/).test(x)), `320: cover ranking: medals and times (${JSON.stringify(board)})`);
    ok(!board.some(x => STAND.test(x)) && !board.some(x => /Rayo|Jiri|Mica|Pedro|Sofía/.test(x)), `320: cover ranking: real players only, no made-up name since the launch (the owner, 2026-12-05), no impossible time (${JSON.stringify(board)})`);
    ok(board.some(x => /Eva \(tú\)/.test(x)), "320: cover ranking: the player's own row");
    // As every game's cover (C-8, cover-dialogs): «Empezar», then «📖 Instrucciones» and «👤 Entrar» in one
    // row, the steps folded into a dialog; the ranking with its tabs «Siempre», «Semana» and «Amigos»
    ok(await b.evaluate("!!document.getElementById('btn-instrucciones') && !!document.getElementById('btn-cuenta') && !document.querySelector('#screen-intro details.panel')"), '320: cover: «Instrucciones» and «Entrar» as every cover, the steps not on the page');
    // The instructions show the thumb at work (how-demo.js; the owner, 2026-12-01): open, the car is driven
    // and the mark's dot moves; closed, it stops
    await b.evaluate("document.getElementById('btn-instrucciones').click(); 1");
    const dotAt = "document.querySelector('#how-demo .dr-touch-dot')?.style.transform || ''";
    const seenDots = new Set(), seenDown = new Set();
    for (let i = 0; i < 24; i++) { await sleep(250); seenDots.add(await b.evaluate(dotAt)); seenDown.add(await b.evaluate("document.getElementById('how-demo').classList.contains('dr-how--down')")); }
    ok(await b.evaluate("(c => !!c && c.width > 0 && !!document.querySelector('#portada-instrucciones #how-demo'))(document.querySelector('#how-demo canvas'))") && seenDots.size > 3 && seenDown.has(true), `320: instructions: the demo drives and the thumb's mark moves (${seenDots.size} places, pressed ${[...seenDown]})`);
    await b.evaluate("document.querySelector('#portada-instrucciones .portada-cerrar')?.click(); 1");
    await sleep(400);
    const still = await b.evaluate(dotAt); await sleep(800);
    ok(await b.evaluate(dotAt) === still, '320: instructions: closed, the demo stops');
    // «Siempre» first and on (the owner, 2026-12-02): the course's board of all time, with the week's times
    // and the one driven in another week; «Semana» without her
    ok(await b.evaluate("[...document.querySelectorAll('#board .rk-seg button')].map(x => x.textContent).join() === 'Siempre,Semana,Amigos' && document.querySelector('#board .rk-seg .on').dataset.p === 'siempre'"), '320: cover ranking: the tabs «Siempre» (on), «Semana» and «Amigos»');
    const listed = "document.querySelector('#board .rk-lista').innerText.replace(/\\s+/g, ' ')";
    const always = await b.evaluate(listed);
    ok(/Olga/.test(always) && /Luis/.test(always) && /Eva \(tú\)/.test(always) && !/Rayo/.test(always), `320: cover ranking: «Siempre» has every week's times («${always}»)`);
    ok(await b.evaluate(`(r => r?.t === ${seeded.me})(JSON.parse(localStorage.getItem('juegos-de-salon:prueba:records-db')).driftTimes['${seeded.ke}']['${seeded.jid}'])`), '320: cover ranking: the record on this phone went up to the board of all time too');
    await b.evaluate("document.querySelector('#board .rk-seg [data-p=semana]').click(); 1");
    const weekly = await b.evaluate(listed);
    ok(!/Olga/.test(weekly) && /Luis/.test(weekly) && /Eva \(tú\)/.test(weekly), `320: cover ranking: «Semana» has this week's only («${weekly}»)`);
    await b.evaluate("document.querySelector('#board .rk-seg [data-p=amigos]').click(); 1");
    const friends = await b.evaluate("document.querySelector('#board .rk-lista').innerText.replace(/\\s+/g, ' ')");
    ok(/Eva \(tú\)/.test(friends) && !/Mica|Pedro|Jiri/.test(friends), `320: cover ranking: «Amigos» has the player and no stand-in («${friends}»)`);
    await b.evaluate("document.querySelector('#board .rk-seg [data-p=siempre]').click(); 1");
    await b.evaluate("document.getElementById('board').scrollIntoView({ block: 'center' }); 1");
    await b.shot('cover-ranking-320');
    await b.evaluate("scrollTo(0, 0); 1");
    await b.shot('rivals-cover-320');
    await b.evaluate("document.getElementById('btn-play').click(); 1");
    ok(await b.until('window.__drift.S.live && window.__drift.ghosts === 3', 7000), '320: rivals: the run races three ghosts');
    await b.evaluate('window.__drift.autopilot(true); window.__drift.g.mode = "play"; 1');
    // (45 s: on GitHub's slower runner the autopilot reached a rival's name after 20 s, 2026-12-05; it passes in ~8 s here)
    ok(await b.until("[...document.querySelectorAll('.dr-ghost-name')].filter(x => !x.hidden).length >= 1", 45000), `320: rivals: a rival's name over its car («${await b.evaluate("[...document.querySelectorAll('.dr-ghost-name')].filter(x => !x.hidden).map(x => x.textContent).join(', ')")}»)`);
    // (each ghost in the colour its driver raced in: livery.js ghostColour; the owner, 2026-12-02)
    const paints = JSON.parse(await b.evaluate("JSON.stringify(window.__drift.ghostPaints)"));
    ok(paints.length === 3 && paints.every(c => ['pink', 'red', 'orange', 'green', 'blue', 'black'].includes(c)), `320: rivals: each ghost has a car colour (${paints.join(', ')})`);
    // (a real player's name over their car, see-through and quiet; a virtual driver races as a plain
    // ghost, nothing over it: the owner, 2026-12-01)
    // (watched for 3 s, not at one instant: a ghost fades as it comes between the camera and the car)
    const seen = [];
    for (let i = 0; i < 15; i++) {
      seen.push(...JSON.parse(await b.evaluate("JSON.stringify([...document.querySelectorAll('.dr-ghost-name')].filter(x => !x.hidden).map(x => [x.textContent, +x.style.opacity]))")));
      await sleep(200);
    }
    ok(seen.length && seen.every(([n, o]) => o > 0 && o <= 0.5 && !n.includes('🤖')), `320: rivals: the rivals' names float over the cars, see-through (${JSON.stringify(seen)})`);
    // The standings: four rows (the player, their record as «👻 Eva» and the two rivals by name, the ranking's stand-in too),
    // places 1 to 4, refreshed as the race goes (a gap changes within a second)
    const s1 = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.standings)'));
    ok(s1.length === 4 && s1.map(r => r[0].replace(/\u00a0/g, ' ')).sort().join() === [...rv.map(r => r.name.replace(/\u00a0/g, ' ')), '👻 Eva', 'Tú'].sort().join() && s1.map(r => r[1]).join() === '1,2,3,4' && s1[0][2] === 'Líder', `320: rivals: the standings name every car in places 1 to 4 (${JSON.stringify(s1)})`);
    // (10 s, not 3: CI's Chrome draws in software and a race second can take several there; the rows printed when it fails)
    ok(await b.until(`JSON.stringify(window.__drift.standings) !== ${JSON.stringify(JSON.stringify(s1))}`, 10000), `320: rivals: the standings follow the race (the gaps change: ${JSON.stringify(s1)} → ${await b.evaluate('JSON.stringify(window.__drift.standings)')}, race ${await b.evaluate('Math.round(window.__drift.g.t)')} ms)`);
    await b.shot('rivals-race-320');
    // The table is always there (the owner, 2026-12-01: it folded to one row for a day)
    await sleep(4000);
    ok(await b.evaluate("(st => !st.hidden && st.getBoundingClientRect().height > 90 && [...st.children].every(li => getComputedStyle(li).opacity === '1'))(document.getElementById('stand'))"), '320: rally: the standings stay open, every row shown');
    // The world in 3D: a dirt road or a paved one as the circuit's setting says, banners for the player
    // in front of the crowds, and more people for the last lap
    if (await b.evaluate("window.__drift.scene === '3d'")) {
      const w1 = JSON.parse(await b.evaluate(`(async () => { const S = await import('/drift/scenery.js'); const w = window.__drift.world; return JSON.stringify({ ...w, want: S.SETTINGS[S.settingOf(window.__drift.g.track)].surface === 'dirt' }); })()`));
      ok(w1.dirt === w1.want && w1.banners >= 2, `320: rally: the road is the setting's (${w1.dirt ? 'dirt' : 'tarmac'}), ${w1.banners} banners for the player`);
      await b.evaluate('window.__drift.g.lap = 1; 1'); await sleep(300);
      const w2 = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.world)'));
      ok(w2.fans > w1.fans, `320: rally: more people for the last lap (${w1.fans} → ${w2.fans})`);
    } else console.log('· 320: no WebGL here: the 2D fallback has no crowd to count');
    // A ghost past its finish runs on and fades, moving (the owner, 2026-12-01: «la rebasan y luego, en
    // movimiento, desaparecen»), and is gone after RUN_OUT_MS
    const run = JSON.parse(await b.evaluate(`(() => { const D = window.__drift, end = (D.rivals.rivals[0].ghost.s.length / 5 - 1) * 100;
      const at = t => D.ghostPose(1, t); const a = at(end - 1), b = at(end + 400), c = at(end + 900), z = at(end + 1700);
      return JSON.stringify({ moved: b && Math.hypot(b.x - a.x, b.y - a.y), on: c && Math.hypot(c.x - b.x, c.y - b.y), fade: [b?.vanish, c?.vanish], gone: z === null }); })()`));
    ok(run.moved > 4 && run.on > 4 && run.fade[0] < 1 && run.fade[1] < run.fade[0] && run.fade[1] > 0 && run.gone, `320: rivals: a ghost past its finish runs on, fades and is gone (${JSON.stringify(run)})`);
    await b.evaluate('window.__drift.drive(); 1');
    ok(await b.until("document.querySelector('#screen-result.active')", 8000), '320: rivals: the run reaches the result');
    // The finish (the owner, 2026-12-01): the table over the road turned into final times and gaps, the
    // result lists every car's final time and its gap to the winner, and sums the run's own: the time on
    // the road, the clocks taken, the final time (the big one)
    const st = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.standings)'));
    ok(await b.evaluate("document.getElementById('stand').classList.contains('dr-stand--final')") && st.every((r, i) => /^\d:\d\d\.\d\d$/.test(r[3]) && (i ? /^\+\d+[.,]\d\d$/.test(r[2]) : r[2] === '')), `320: finish: the standings show final times and gaps (${JSON.stringify(st)})`);
    const fin = JSON.parse(await b.evaluate('JSON.stringify(window.__drift.finish)'));
    // (no clocks to add up any more: one line a car)
    ok(await b.evaluate("!document.querySelector('#stand .dr-stand-sum')") && fin.every(r => r.length === 4), `320: finish: one line a car, over the road and in the result: the time is the time (${JSON.stringify(fin)})`);
    const mid = JSON.parse(await b.evaluate("(c => JSON.stringify({ left: c.left, top: c.top, width: c.width, transform: c.transform }))(getComputedStyle(document.getElementById('stand')))"));
    ok((mid.left === '50%' || Math.abs(parseFloat(mid.left) - 160) < 2) && parseFloat(mid.width) > 280, `320: finish: the table moved to the middle, grown (${JSON.stringify(mid)})`);
    // (with air under the clock and the corner's ⏸ and 🔧, about 106 px down, not pressed against them; the owner, 2026-12-02)
    ok(parseFloat(mid.top) >= 118, `320: finish: the table sits below the clock and the corner's buttons, with air (top ${mid.top})`);
    ok(fin.length === 4 && fin[0][0] === '🥇' && fin[0][3] === '' && fin.slice(1).every(r => /^\+\d+[.,]\d\d$/.test(r[3])) && fin.every(r => /^\d:\d\d\.\d\d$/.test(r[2])) && fin.some(r => r[1] === 'Tú'), `320: finish: the result lists the four cars' final times and gaps (${JSON.stringify(fin)})`);
    // The table says the place: the flag and the line «llegaste n.º de 4» give it their room (the
    // buttons stay on the first screen of a phone, measured with look.mjs)
    const res = await b.evaluate("document.getElementById('result-ghost').textContent");
    ok(!/Contra tus rivales/.test(res) && await b.evaluate("getComputedStyle(document.getElementById('result-trophy')).display === 'none'"), `320: finish: the table says the place, once («${res.replace(/\n/g, ' / ')}»)`);
    // The podium (the owner, 2026-12-05, «P1d»): 2nd · 1st · 3rd, the medal and the time inside each step, the name
    // over it, the 4th in a row under it; over the result, the course's shape and name
    const pod = JSON.parse(await b.evaluate("JSON.stringify({ cols: [...document.querySelectorAll('#result-final .dr-pod-col')].map(c => [c.dataset.place, c.querySelector('.dr-pod-name').textContent, c.querySelector('.dr-pod-step .dr-pod-medal').textContent, c.querySelector('.dr-pod-step .dr-pod-time').textContent, Math.round(c.querySelector('.dr-pod-step').getBoundingClientRect().height)]), rows: document.querySelectorAll('#result-final .rk-fila').length, course: document.getElementById('result-course').hidden ? null : document.getElementById('result-course-name').textContent })"));
    ok(pod.cols.map(c => c[0]).join() === '2,1,3' && pod.cols.every(c => /^\d:\d\d\.\d\d$/.test(c[3]) && c[2] === ['🥇', '🥈', '🥉'][c[0] - 1]) && pod.cols[1][4] > pod.cols[0][4] && pod.cols[0][4] > pod.cols[2][4] && pod.rows === 1, `320: finish: the podium, 2nd · 1st · 3rd, medal and time in each step, the 4th in a row (${JSON.stringify(pod)})`);
    ok(!!pod.course, `320: finish: the course's name over the result («${pod.course}»)`);
    await b.shot('rivals-result-320');
    ok(!b.errors.length, '320: rivals: no console errors' + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
    // The special stage (the rally turn): a road from A to B raced once, in its week (no choice on the
    // cover since the owner, 2026-12-02: one course a week): no laps, gates counted, its own goal in the
    // rules, and the result with no pits to roll to
    await b.go(SITE + '/drift/?z');
    ok(/^🏁 Da 2 vueltas/.test(await b.evaluate("document.getElementById('how').children[0].textContent")) && await b.evaluate("!document.getElementById('course-pick')"), '320: a circuit\'s week: its goal is two laps');
    const sb = await launch({ port: 0, dir: OUT + '/stage320', out: OUT, width: 320, height: 700, clock: STAGE_WEEK });
    await sb.go(SITE + '/drift/?z'); await sb.evaluate('localStorage.clear(); sessionStorage.clear(); 1');
    await sb.evaluate(UPRIGHT);
    await sb.go(SITE + '/drift/?z');
    ok(await sb.evaluate("!document.getElementById('course-pick') && !document.querySelector('[data-course]')"), '320: stage: no choice of circuit or stage on the cover: the week\'s course');
    ok(await sb.evaluate("(c => ['#livery', '#btn-play'].every(q => c.compareDocumentPosition(document.querySelector(q)) & Node.DOCUMENT_POSITION_FOLLOWING))(document.getElementById('ghost-rivals'))"), '320: stage: who the run races comes first, every choice above «Empezar»');
    ok(/^🚩 Corre la etapa de punta a punta/.test(await sb.evaluate("document.getElementById('how').children[0].textContent")), `320: stage: its goal says end to end («${await sb.evaluate("document.getElementById('how').children[0].textContent")}»)`);
    await sb.shot('cover-stage-320');
    await doubleTap(sb, '#btn-play');
    ok(await sb.until('window.__drift.S && window.__drift.S.live', 9000), '320: stage: «Jugar» starts it');
    ok(await sb.evaluate("(g => /^ss\\d\\d$/.test(g.track.id) && !g.track.loop && g.track.laps === 1 && g.track.pickups.length >= 1)(window.__drift.g)"), `320: stage: a road from A to B with its pads (${await sb.evaluate('window.__drift.g.track.id')})`);
    ok(/^Puerta 1 de [67]$/.test(await sb.evaluate("document.getElementById('gate').textContent")), `320: stage: the HUD counts its gates («${await sb.evaluate("document.getElementById('gate').textContent")}»)`);
    await sb.evaluate('window.__drift.autopilot(true); 1'); await sleep(2500);
    await sb.shot('stage-320');
    await sb.evaluate('window.__drift.drive(); 1');
    // (the finish table stands over the road a few seconds before the result: the owner, 2026-12-02)
    await sleep(1500);
    ok(await sb.evaluate("!document.querySelector('#screen-result.active') && document.getElementById('stand').classList.contains('dr-stand--final')"), '320: stage: the finish table stays over the road before the result');
    await sb.shot('stage-finish-320');
    ok(await sb.until("document.querySelector('#screen-result.active')", 8000), '320: stage: the run reaches the result');
    ok(await sb.evaluate("window.__drift.g.lapTimes.length === 1 && !document.getElementById('result-medal')"), '320: stage: one time, no medal line');
    ok(await sb.evaluate('document.documentElement.scrollWidth <= innerWidth'), '320: stage: no sideways scroll');
    await sb.shot('stage-result-320');
    ok(!sb.errors.length, '320: stage: no console errors' + (sb.errors.length ? ': ' + sb.errors[0].slice(0, 160) : ''));
    sb.close();
  }
  b.close();
}
// The finish on its side and upright (the owner, 2026-12-03: «la tabla final al finalizar la carrera tapa al
// vehículo … optimicemos la experiencia para modo Portrait y modo Landscape separadamente»): the finish's
// table never covers the car by the pits; and the horizon has its backdrop, a range and a volcano (backdrop.js)
for (const [w, h] of [[844, 390], [390, 844]]) {
  const fb = await launch({ port: 0, dir: OUT + `/finish${w}`, out: OUT, width: w, height: h, clock: CIRCUIT_WEEK });
  await fb.go(SITE + '/drift/?z'); await fb.evaluate('localStorage.clear(); sessionStorage.clear(); 1');
  await fb.evaluate(UPRIGHT);
  await fb.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 9, tuning: {}, view: { ghost: 'mine' } })); 1`);
  await fb.go(SITE + '/drift/?z');
  await fb.evaluate("document.getElementById('btn-play').click(); 1");
  ok(await fb.until('window.__drift.S && window.__drift.S.live', 9000), `${w}×${h}: the run starts`);
  if (await fb.evaluate("window.__drift.scene !== '3d'")) { console.log(`· ${w}×${h}: no WebGL here: the 2D fallback has no finish camera`); fb.close(); continue; }
  const bd = JSON.parse(await fb.evaluate('JSON.stringify(window.__drift.world.backdrop)'));
  ok(bd && bd.peaks >= 20 && bd.volcano && bd.solid > 300 && bd.haze > 0, `${w}×${h}: the horizon has its backdrop: a range, a volcano and its plume (${JSON.stringify(bd)})`);
  await fb.evaluate('window.__drift.autopilot(true); 1');
  // (driven by the engine to 160 m before the line, then by the page: the finish's camera turns as in a race)
  await fb.evaluate(`(async () => { const E = await import('/drift/engine.js'); const g = window.__drift.g, t = g.track, total = t.laps * t.length;
    for (let i = 0; i < 120 * 600 && g.mode !== 'done' && g.lap * t.length + g.progress < total - 160; i++) E.step(g, E.autopilot(g)); g.events.length = 0; return 1; })()`);
  ok(await fb.until("window.__drift.g.mode === 'done' && document.getElementById('stand').classList.contains('dr-stand--final')", 45000), `${w}×${h}: the finish's table`); // (45 s: the last 160 m in real frames; a slow runner took over 20)
  await sleep(2800);
  const seen = JSON.parse(await fb.evaluate("(r => JSON.stringify({ car: window.__drift.carAt, table: { l: r.left, t: r.top, r: r.right, b: r.bottom }, result: !!document.querySelector('#screen-result.active') }))(document.getElementById('stand').getBoundingClientRect())"));
  await fb.shot(`finish-${w}x${h}`);
  const { car, table } = seen, clear = car && (car.x < table.l - 20 || car.x > table.r + 20 || car.y < table.t - 20 || car.y > table.b + 20);
  ok(!seen.result && clear && car.x > 60 && car.x < w - 60 && car.y > 0 && car.y < h, `${w}×${h}: the car by the pits is in sight (its middle 60 px in from the edges), clear of the finish's table (${JSON.stringify(seen)})`);
  ok(!fb.errors.length, `${w}×${h}: no console errors` + (fb.errors.length ? ': ' + fb.errors[0].slice(0, 160) : ''));
  fb.close();
}
// Upright or sideways (orient.js; the owner, 2026-12-03: «pongamos el control que decida si se juega vertical
// u horizontal en la portada … mantén el menú en pantalla vertical y solamente cambia a horizontal una vez que
// empieza la cuenta regresiva»): the cover's choice, kept; Horizontal on an upright screen (this Chrome's
// rotation never turns: as a phone with its rotation locked) draws the race on its side from the countdown,
// a thumb read in the race's frame; the browser turned sideways, its own landscape; the menus upright
for (const [w, h] of [[390, 844], [320, 640]]) {
  const ob = await launch({ port: 0, dir: OUT + '/orient-' + w, out: OUT, width: w, height: h, clock: CIRCUIT_WEEK });
  const OURL = SITE + '/drift/?test';
  await ob.go(OURL); await ob.evaluate('localStorage.clear(); sessionStorage.clear(); 1'); await ob.go(OURL);
  const live = () => ob.until("document.querySelector('#screen-play.active') && window.__drift.S.live", 9000);
  const leave = async () => { await ob.evaluate('window.__drift.pause(); 1'); await ob.evaluate("document.getElementById('btn-leave').click(); 1"); await ob.until("document.querySelector('#screen-intro.active')", 3000); };
  const turned = () => ob.evaluate("document.body.classList.contains('dr-turned')");
  const frame = async () => JSON.parse(await ob.evaluate("(s => JSON.stringify({ w: s.clientWidth, h: s.clientHeight, canvas: [document.querySelector('#stage canvas').clientWidth, document.querySelector('#stage canvas').clientHeight] }))(document.getElementById('stage'))"));
  ok(await ob.until("document.querySelectorAll('#orient-pick button').length === 2", 5000), `orient ${w}: the cover offers «Vertical» and «Horizontal»`);
  const cover = JSON.parse(await ob.evaluate("(p => JSON.stringify({ on: document.querySelector('#orient-pick .on')?.dataset.pick, names: [...document.querySelectorAll('#orient-pick button')].map(b => b.getAttribute('aria-label')), pick: [p.left, p.right, p.top, p.bottom].map(Math.round), play: (b => [b.left, b.right, b.top, b.bottom].map(Math.round))(document.getElementById('btn-play').getBoundingClientRect()), small: Math.min(...[...document.querySelectorAll('#orient-pick button')].map(b => Math.min(b.offsetWidth, b.offsetHeight))) }))(document.getElementById('orient-pick').getBoundingClientRect())"));
  ok(cover.on === 'landscape' && cover.names.join('|') === 'Vertical|Horizontal', `orient ${w}: a new phone plays sideways (the owner, 2026-12-05) (${JSON.stringify(cover)})`);
  const words = JSON.parse(await ob.evaluate("(b => JSON.stringify({ fits: b.scrollWidth <= b.clientWidth, lines: Math.round(b.getBoundingClientRect().height / parseFloat(getComputedStyle(b).lineHeight || '0')) || 1, caps: [...document.querySelectorAll('#orient-pick .dr-orient-cap')].map(c => [c.textContent, c.scrollWidth <= c.parentElement.clientWidth]) }))(document.getElementById('btn-play'))"));
  ok(words.fits && words.caps.map(c => c[0]).join('|') === 'Vertical|Horizontal' && words.caps.every(c => c[1]), `orient ${w}: «Empezar» whole on its line; each phone named under it, inside its button (${JSON.stringify(words)})`);
  ok(cover.pick[0] >= cover.play[1] && cover.pick[1] <= w && Math.abs(cover.pick[2] - cover.play[2]) <= 8 && cover.small >= 44, `orient ${w}: the choice beside «Empezar», in its row, inside the screen, its buttons 44 px at least`);
  await ob.evaluate("document.querySelector('#orient-pick [data-pick=landscape]').click(); 1");
  ok(JSON.parse(await ob.evaluate("localStorage.getItem('juegos-de-salon:drift:orient')")).pick === 'landscape' && await ob.evaluate("document.querySelector('#orient-pick .on').dataset.pick === 'landscape'"), `orient ${w}: Horizontal picked and kept`);
  ok(!(await turned()), `orient ${w}: the cover stays upright`);
  await ob.shot('orient-cover-' + w);
  await ob.evaluate("document.getElementById('btn-play').click(); 1");
  ok(await ob.until("!!document.getElementById('cuenta') && document.body.classList.contains('dr-turned')", 3000), `orient ${w}: from the countdown, the race on its side`);
  const f = await frame();
  ok(f.w === h && f.h === w && f.canvas[0] === h && f.canvas[1] === w, `orient ${w}: the stage and its picture as wide as the screen is tall (${JSON.stringify(f)})`);
  await ob.shot('orient-count-' + w);
  // The 🔧 panel, turned with the race: the whole sheet on the screen, its circuits in reach once scrolled to
  // (the owner, 2026-12-05: sideways its top ran off the screen and no circuit could be picked); above them, in
  // the lab, the crowd's sound (the owner, 2026-12-05: «pon la opción primera en la lista»)
  await ob.evaluate("document.getElementById('btn-tune').click(); 1");
  ok(await ob.until("!!document.querySelector('.dr-tune [data-crowd=new][aria-pressed=true]')", 2000), `orient ${w}: the 🔧 panel opens on the crowd's sound, the recordings picked (lab)`);
  ok(await ob.until(`(() => { document.querySelector('.dr-tune .chip-btn')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const s = document.querySelector('.dr-tune')?.getBoundingClientRect(), c = document.querySelector('.dr-tune .chip-btn')?.getBoundingClientRect(); return !!s && !!c && s.left >= -1 && s.right <= ${w} + 1 && s.top >= -1 && s.bottom <= ${h} + 1 && c.right <= s.right + 1 && c.left >= s.left - 1; })()`, 2000), `orient ${w}: sideways, the 🔧 panel fits the screen and its circuits show`);
  await ob.shot('orient-tune-' + w);
  await ob.evaluate("document.getElementById('btn-tune-close').click(); 1");
  ok(await live(), `orient ${w}: the race goes live`);
  // A thumb, on the screen as the player holds it: its top to the left, so the race's right is the screen's
  // bottom and the race's down is the screen's left
  const sx = Math.round(w * 0.5), sy = Math.round(h * 0.6);
  const ev = (type, id, x, y) => ob.evaluate(`(() => { document.getElementById('stage').dispatchEvent(new PointerEvent('${type}', { pointerId: ${id}, clientX: ${x}, clientY: ${y}, bubbles: true, button: 0 })); return 1 })()`);
  const read = async () => JSON.parse(await ob.evaluate('JSON.stringify(window.__drift.input)'));
  await ev('pointerdown', 8, sx, sy);
  await ev('pointermove', 8, sx, sy + 30);
  let i = await read();
  ok(i.go && i.steer > 0.2 && i.brake === 0, `orient ${w}: the thumb slid toward the screen's bottom steers right (${JSON.stringify(i)})`);
  await ev('pointermove', 8, sx - 90, sy + 30);
  i = await read();
  ok(i.brake > 0, `orient ${w}: slid toward the screen's left, down in the race, it brakes (${JSON.stringify(i)})`);
  await ev('pointerup', 8, sx - 90, sy + 30);
  await ob.shot('orient-race-' + w);
  // The browser turned sideways (a phone whose rotation is unlocked): its own landscape, the same picture
  await ob.resize(h, w);
  ok(await ob.until("!document.body.classList.contains('dr-turned')", 2000) && (await frame()).w === h, `orient ${w}: the browser sideways, its own landscape`);
  await ob.resize(w, h);
  ok(await ob.until("document.body.classList.contains('dr-turned')", 2000), `orient ${w}: upright again, on its side again`);
  await leave();
  ok(!(await turned()), `orient ${w}: left the race, the cover upright`);
  await ob.evaluate("document.querySelector('#orient-pick [data-pick=portrait]').click(); document.getElementById('btn-play').click(); 1");
  ok(await live() && !(await turned()), `orient ${w}: Vertical: the race upright`);
  ok(!ob.errors.length, `orient ${w}: no console errors` + (ob.errors.length ? ': ' + ob.errors[0].slice(0, 160) : ''));
  ob.close();
}
// The last day before a new circuit the pill counts hours, not «1 día» (the owner, 2026-12-12): Saturday, the
// change at Sunday 00:00 Pacific
{
  const hb = await launch({ port: 0, dir: OUT + '/hours', out: OUT, width: 320, height: 640, clock: '2026-12-12' });
  hb.flags({ drift: 'all' });
  await hb.go(SITE + '/drift/?x'); await hb.evaluate('localStorage.clear(); 1'); await hb.go(SITE + '/drift/?x');
  await hb.evaluate("document.querySelectorAll('.splash-close, [data-close]').forEach(x => x.click()); 1");
  await hb.until("!!document.getElementById('week-next').textContent", 8000);
  const left = await hb.evaluate("document.getElementById('week-next').textContent"), want = await hb.evaluate("import('/drift/tracks.js').then(m => Math.ceil(m.msToNextCourse(Date.now()) / 36e5))");
  ok(/^Nuevo circuito en (1 hora|([2-9]|1\d|2[0-4]) horas)$/.test(left) && left.includes(String(want)), `hours: the last day the pill counts hours («${left}», ${want} h left)`);
  // (on one line, inside the card, at the narrowest phone)
  const fit = JSON.parse(await hb.evaluate("(() => { const p = document.getElementById('week-next'), r = p.getBoundingClientRect(), c = document.getElementById('week').getBoundingClientRect(); return JSON.stringify({ h: r.height, inside: r.left >= c.left && r.right <= c.right, scroll: document.documentElement.scrollWidth <= innerWidth }); })()"));
  ok(fit.h < 30 && fit.inside && fit.scroll, `hours 320: the pill on one line, inside the card (${JSON.stringify(fit)})`);
  await hb.shot('hours-cover-320');
  ok(!hb.errors.length, 'hours: no console errors' + (hb.errors.length ? ': ' + hb.errors[0].slice(0, 160) : ''));
  hb.close();
}
process.exit(failures ? 1 : 0);
