// Culebrita (lab): the cover's garden plays itself; the snake waits for a swipe, turns with the finger (a whole path
// without lifting it) and the keys; it sheds, a closed corner flowers, the butterfly clears a skin; a crash costs a life
// and waits; pause, a reload mid-game, the end and its result (C-22).
// Usage: node tools/e2e/snake/game.mjs <output-folder>
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { checkResult } from '../anatomy.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
const b = await launch({ port: 0, dir: OUT + '/p', out: OUT, width: 390, height: 760 });
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };
const ev = e => b.evaluate(e);
const S = async () => JSON.parse(await ev('JSON.stringify(window.__snake.state())'));
const phase = () => ev('window.__snake.phase()');
/** The finger: down in the middle of `sel`, through each leg, up. */
const drag = (legs, sel = '#board') => ev(`(() => { const n = document.querySelector('${sel}'), r = n.getBoundingClientRect(); let x = r.left + r.width / 2, y = r.top + r.height / 2;
  const at = t => n.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 5, bubbles: true }));
  at('pointerdown'); for (const [dx, dy] of ${JSON.stringify(legs)}) { x += dx; y += dy; at('pointermove'); } at('pointerup'); return 1; })()`);
/** Lays out a garden: `make(E, s, at)` returns what changes over a new game. */
const lay = make => ev(`import('/labs/snake/engine.js').then(E => { const s = E.newGame('lay'), at = (c, r) => r * s.cols + c; window.__snake.set({ ...s, ...(${make})(E, s, at) }); return 1; })`);

await b.go(SITE + '/labs/snake/'); await ev('localStorage.clear(); 1'); await b.go(SITE + '/labs/snake/?lang=es'); await sleep(600);

// The cover: one yellow start, and the stage that plays itself, silent and never tapped
ok(await ev("document.querySelectorAll('#screen-intro .btn--yellow').length === 1 && document.getElementById('btn-start').textContent === 'Empezar'"), 'the cover has one yellow start');
const frame = "(() => { const c = document.getElementById('demo'); return c.width > 100 ? c.toDataURL().length + c.toDataURL().slice(-400) : ''; })()";
const one = await ev(frame); await sleep(700);
ok(one && one !== await ev(frame) && await ev("document.querySelector('.sk-demo').getAttribute('aria-hidden') === 'true'"), 'the garden on the cover plays itself');
await b.shot('cover');

// The start: nothing moves until the first swipe, which is also the first turn
await ev("document.getElementById('btn-start').click(); 1"); await sleep(400);
ok(await b.active() === 'screen-play' && await phase() === 'wait' && await ev("!document.getElementById('plaque').hidden"), 'the snake waits, and the board says what for');
const still = await S(); await sleep(500);
ok((await S()).steps === still.steps, 'it does not move on its own');
ok(await ev("document.querySelectorAll('#pips i').length === 4 && document.querySelectorAll('#lives i').length === 3"), 'four fruits to the first shed, three lives');
await drag([[0, 40]]);
ok(await b.until("window.__snake.state().steps > 0", 2000) && (await S()).dir === 'down' && await ev("document.getElementById('plaque').hidden"), 'a swipe starts it, towards the finger');
await drag([[40, 0], [0, -40]], '#play-actions + *, #tip');
ok(await b.until("window.__snake.state().dir === 'up'", 2000), 'two turns drawn without lifting the finger, off the board too');
await ev("dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' })); 1");
ok(await b.until("window.__snake.state().dir === 'left'", 2000), 'the arrow keys turn it');

// A turn that comes just after a step takes that step again; one step before a crash, there is a moment more to turn
await lay('(E, s, at) => ({ fruit: 0 })'); await ev("window.__snake.steer('right'); 1");
const late = JSON.parse(await ev(`new Promise(done => { const G = window.__snake; let was = G.state(); const look = () => { const s = G.state(); if (s.steps < 2 || s.steps === was.steps) { was = s; return requestAnimationFrame(look); }
  G.steer('up'); const t = G.state(); done(JSON.stringify({ same: t.steps === s.steps, dir: t.dir, up: (t.snake[0] + t.cols) === was.snake[0] })); }; look(); })`));
ok(late.same && late.dir === 'up' && late.up, 'a turn a moment late is taken at the square just passed');
await lay('(E, s, at) => ({ fruit: 0, skins: [{ id: 0, cells: [s.snake[0] + 2], soft: 0 }] })');
// On a clock held by the test: a slow machine must not eat the 60 ms
const saved = JSON.parse(await ev(`(async () => { const G = window.__snake, real = performance.now, frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
  let t = performance.now(); performance.now = () => t;
  try { G.steer('right'); await frames(); const one = G.state().steps; t += 175 + 40; await frames(); const held = G.state().steps === one && G.state().lives === 3;
    G.steer('up'); await frames(); const s = G.state(); return JSON.stringify({ one, held, lives: s.lives, dir: s.dir, steps: s.steps }); } finally { performance.now = real; } })()`));
ok(saved.one === 1 && saved.held && saved.steps === 2 && saved.lives === 3 && saved.dir === 'up', `a turn a moment late still saves it from a crash ${JSON.stringify(saved)}`);

// Pause, and a reload mid-game: it comes back as it was, waiting
await ev("document.getElementById('btn-pause').click(); 1");
const held = await S(); await sleep(500);
ok(await phase() === 'wait' && (await S()).steps === held.steps, 'the pause holds it');
await b.go(SITE + '/labs/snake/?lang=es'); await sleep(600);
ok(await ev("!!document.getElementById('btn-resume')"), 'a game left halfway is offered');
await ev("document.getElementById('btn-start').click(); 1");
ok(await b.active() === 'screen-intro', 'Empezar asks before it throws that game away');
await ev("document.getElementById('btn-resume').click(); 1"); await sleep(300);
ok(JSON.stringify((await S()).snake) === JSON.stringify(held.snake) && await phase() === 'wait', 'it goes on from the same place');

// The shed: a ring of skin around a corner. The head leaves it soft, it sets, and the corner flowers
await lay(`(E, s, at) => { const p = []; for (let c = 9; c >= 3; c--) p.push(at(c, 4)); for (let r = 5; r <= 9; r++) p.push(at(3, r)); for (let c = 4; c <= 8; c++) p.push(at(c, 9)); for (let r = 8; r >= 5; r--) p.push(at(8, r)); p.push(at(9, 5));
  return { snake: [at(12, 4), at(11, 4), at(10, 4), ...p], dir: 'right', fruit: at(13, 4), skins: [{ id: 0, cells: [at(1, 15), at(2, 15), at(3, 15)], soft: 0 }], sheds: 1, eaten: E.needFor(1) - 1, score: 300 }; }`);
ok(await ev("import('/labs/snake/engine.js').then(E => E.buds(window.__snake.state()).length)") === 16, 'the board already shows buds in the 16 squares it would close');
await b.shot('buds');
await ev("window.__snake.steer('right'); 1");
ok(await b.until("window.__snake.state().sheds === 2", 2000), 'the last fruit sheds the skin');
ok((await S()).snake.length === 4 && /blanda/.test(await ev("document.getElementById('tip').textContent")), 'the snake is short again, and the tip says the skin is soft');
await ev("window.__snake.steer('up'); 1"); await b.shot('shed');
ok(await b.until("window.__snake.state().garden.length === 16", 4000), 'the corner it closed flowers: 16 squares');
// What hurts has thorns, what you win has flowers (the owner, 2026-12-24): bone-coloured points around a set skin, none on a soft one
const bone = "(() => { const c = document.getElementById('garden'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 215 && d[i + 1] > 200 && d[i + 2] > 235 && d[i + 2] < 254 && d[i] < 245) n++; return n; })()";
await sleep(700); await b.shot('garden');
const thorny = await ev(bone);
ok((await S()).score === 300 + 10 + 50 + 16 * 5 && await ev("document.getElementById('score').textContent === '440'"), 'and pays 5 points a square');

await lay('(E, s, at) => ({ skins: [], fruit: 0 })'); await sleep(200);
const bare = await ev(bone);
ok(thorny > bare + 400, `a set skin grows thorns (${thorny} bone pixels, ${bare} with no skin)`);

// The butterfly takes the oldest skin away
await lay(`(E, s, at) => ({ skins: [{ id: 0, cells: [at(1, 2), at(2, 2)], soft: 0 }, { id: 1, cells: [at(1, 16), at(2, 16)], soft: 0 }], sheds: 2, fruit: at(1, 9), bug: { at: s.snake[0] + 1, left: 40 } })`);
await ev("window.__snake.steer('right'); 1");
ok(await b.until("window.__snake.state().bugs === 1", 2000) && (await S()).skins.map(k => k.id).join() === '1', 'the butterfly clears the oldest skin');
await ev('window.__snake.pause(); 1');

// A crash costs a life and waits for the finger; the last one ends on the result
const wall = lives => lay(`(E, s, at) => ({ lives: ${lives}, fruit: 0, sheds: 3, score: 420, fruits: 12, skins: [{ id: 0, cells: [s.snake[0] + 1, s.snake[0] + 2], soft: 0 }] })`);
await wall(3); await ev("window.__snake.steer('right'); 1");
ok(await b.until("window.__snake.phase() === 'wait' && window.__snake.state().lives === 2", 4000), 'running into a skin costs a life, and the new snake waits');
ok((await S()).skins.length === 0, 'the skin it ran into breaks');
ok(/2 vidas/.test(await ev("document.getElementById('plaque').textContent")) && await ev("document.querySelectorAll('#lives i.lost').length === 1"), 'the board says how many are left');
ok(await ev(`(() => { const s = window.__snake.state(), p = document.getElementById('plaque').getBoundingClientRect(), g = document.getElementById('garden').getBoundingClientRect(), h = g.height / s.rows; return s.snake.every(i => { const y = g.top + (Math.floor(i / s.cols) + 0.5) * h; return y < p.top || y > p.bottom; }); })()`), 'the notice does not cover the snake');
await b.shot('life');
await wall(1); await ev("window.__snake.steer('right'); 1");
ok(await b.until("document.getElementById('screen-result').classList.contains('active')", 6000), 'the third life ends on the result');
ok(await ev("document.getElementById('result-score').textContent === '420' && document.getElementById('garden-picture').naturalWidth > 200"), 'with the points and a picture of the garden');
ok(await ev("!!document.getElementById('new-best') && JSON.parse(localStorage.getItem('juegos-de-salon:snake:record-solo')).best === 420"), 'the best score is kept');
await sleep(2500); await b.shot('result');
failures += await checkResult(b, 'snake');

// Signed in, the record is said once, by the ranking, and the table under it holds this score, not the one it beat; the
// picture and the shared image hold every skin of the run, also those a crash or the butterfly took (the owner, 2026-12-24)
await ev(`import('/assets/js/jugador.js').then(m => m.jugador()).then(J => J.crear('Sierpe', '4321')).then(() => 1)`);
const run = score => lay(`(E, s, at) => ({ lives: 1, fruit: 0, sheds: 3, score: ${score}, fruits: 12, laid: [0, 1, 2].map(id => ({ id, cells: [1, 2, 3, 4, 5, 6].map(c => at(c + id * 3, 3 + id * 4)) })), skins: [{ id: 2, cells: [1, 2, 3, 4, 5, 6].map(c => at(c + 6, 11)), soft: 0 }], snake: [9, 9, 9, 9].map((c, k) => at(c, 10 - k)), dir: 'down' })`);
for (const score of [500, 640]) {
  await ev("window.__snake.start('rec'); 1"); await run(score); await ev("window.__snake.steer('down'); 1");
  await b.until("document.getElementById('screen-result').classList.contains('active') && document.getElementById('result-score').textContent === '" + score + "'", 8000);
  await b.until("!!document.querySelector('#screen-result .rk-resultado p')", 8000);
}
ok(await ev("!!JSON.parse(localStorage.getItem('juegos-de-salon:jugador') || 'null')"), 'a player signed in');
ok(await ev("[...document.querySelectorAll('#screen-result .result-hero p, #screen-result .rk-resultado p')].filter(p => /🏆|🔥/.test(p.textContent)).length === 1"), `the record is said once: «${await ev("[...document.querySelectorAll('#screen-result .result-hero p, #screen-result .rk-resultado p')].map(p => p.textContent).join(' | ')")}»`);
ok(await b.until("/640/.test(document.querySelector('#screen-result .rk-ranking').textContent) && !/500/.test(document.querySelector('#screen-result .rk-ranking').textContent)", 8000), 'the ranking under it has the new score');
ok(await ev("!!document.getElementById('next-time') && !/Casillas/.test(document.getElementById('result-how').textContent)"), 'with nothing closed off, it says how to, not a zero');
const three = JSON.parse(await ev(`new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const z = c.width / 15;
  ok(JSON.stringify([0, 1, 2].map(id => { const d = g.getImageData((3 + id * 3) * z, (3 + id * 4) * z, z, z).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 330) n++; return n > z * z * 0.12; }))); }; im.src = document.getElementById('garden-picture').src; })`));
ok(three.every(Boolean), 'the picture holds the three skins of the run, two of them gone from the board');
await sleep(2500); await b.shot('result-signed-in');
failures += await checkResult(b, 'snake');

// Giving up takes two taps; again starts a new garden
await ev("document.getElementById('btn-again').click(); 1"); await sleep(300);
ok((await S()).score === 0 && await phase() === 'wait', 'another game starts from an empty garden');
await ev("document.getElementById('btn-give-up').click(); 1"); ok(await b.active() === 'screen-play', 'Terminar asks first');
await ev("document.getElementById('btn-give-up').click(); 1"); ok(await b.active() === 'screen-result', 'and ends on the second tap');

// The whole play screen fits with no scroll on a short phone, eight dots included, in every language
await b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 2, mobile: true });
for (const lang of ['es', 'en', 'pt']) {
  await b.go(`${SITE}/labs/snake/?lang=${lang}`); await sleep(500);
  await ev("window.__snake.start('fit'); 1"); await lay('() => ({ sheds: 9, eaten: 3, score: 12345 })'); await sleep(200);
  const fit = JSON.parse(await ev(`(() => { const r = q => document.querySelector(q).getBoundingClientRect(), out = [...document.querySelectorAll('.hud-box')].filter(x => x.scrollWidth > x.clientWidth + 1).length;
    return JSON.stringify({ end: r('#play-actions').bottom, out, board: r('#board').width, side: document.documentElement.scrollWidth <= innerWidth }); })()`));
  ok(fit.end <= 568 && !fit.out && fit.side && fit.board >= 240, `320×568 ${lang}: the garden (${Math.round(fit.board)} px), its counters and its buttons fit (end at ${Math.round(fit.end)})`);
  // A tip on two lines would push the buttons mid-game
  const long = JSON.parse(await ev(`import('/labs/snake/rules.js').then(m => { const t = document.getElementById('tip'), T = m.LOCALES['${lang}'].ui, line = parseFloat(getComputedStyle(t).lineHeight) || 20;
    const out = Object.keys(T).filter(k => k.startsWith('tip')).filter(k => { t.textContent = T[k].replace('{n}', 4); const r = document.createRange(); r.selectNodeContents(t); return new Set([...r.getClientRects()].map(q => Math.round(q.top / 8))).size > 1 && r.getBoundingClientRect().height > line * 1.6; }); t.textContent = ''; return JSON.stringify(out); })`));
  ok(!long.length, `320×568 ${lang}: every tip fits one line${long.length ? `: ${long}` : ''}`);
  if (lang === 'es') await b.shot('short-phone');
}

ok(!b.errors.length, `no console errors ${JSON.stringify(b.errors).slice(0, 300)}`);
b.close();
if (failures) { console.log(`✗ ${failures} failures`); process.exit(1); }
console.log('✓ snake/game.mjs');
