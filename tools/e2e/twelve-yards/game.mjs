// Twelve Yards (lab): the cover plays itself; a whole shootout against the phone with a real finger (a kick aimed and then struck on
// the beat, a tap that is not one, a change of side in the run, the goalkeeper moved along his line and thrown, the replay and a tap that skips it); a reload that goes on where it was; a question before leaving that stops the
// time; two on a phone, where the shot one takes is the one the other sees; both results (C-19, C-22); a short phone.
// Usage: node tools/e2e/twelve-yards/game.mjs <output-folder>
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { checkResult } from '../anatomy.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
const b = await launch({ port: 0, dir: OUT + '/p', out: OUT, width: 390, height: 760 });
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true });
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };
// (the plainest picture, with no crowd: the test reads the game, not the grass, and GitHub's machines draw with no graphics card)
const ev = e => b.evaluate(e), G = 'window.__twelveYards', URL_ = SITE + '/labs/twelve-yards/?lang=es&quality=-1', J = async e => JSON.parse(await ev(`JSON.stringify(${e})`));
const until = (e, ms = 40000) => b.until(e, ms), click = q => ev(`document.querySelector('${q}').click(); 1`), match = () => J(`${G}.match()`);
const touch = (type, x, y) => b.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const stroke = async (from, to, steps = 5, ms = 80) => { await touch('touchStart', from.x, from.y); for (let i = 1; i <= steps; i++) { await touch('touchMove', from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps); await sleep(ms / steps); } await touch('touchEnd'); };
const see = p => J(`${G}.scene().see(${JSON.stringify(p)})`), BALL = [0, -11, 0.11];
const load = async () => { await b.go(URL_); await until(`${G}.scene() && ${G}.kick()`); };
// (after a few frames: a place on the screen is read from the camera of the last one drawn)
const waits = () => until(`${G}.kick().phase === 'wait' && !${G}.kick().verdict && ${G}.kick().now > 0.3`);

await b.go(URL_); await ev('localStorage.clear(); 1'); await load();
ok(await ev("[...document.querySelectorAll('.mode')].map(m => m.dataset.mode).join() === 'cpu,local'"), 'the cover offers the phone and two on one');
ok(await until(`${G}.kick().demo && ${G}.kick().verdict`), 'the penalties on the cover play themselves');
await b.shot('cover');

// A kick with the finger: first a tap, which is not one, then the mark dragged to a top corner and let go with the bar over half
const aimAt = async (x, z, hold = 450) => { const b0 = await see(BALL), m = await ev(`${G}.metre()`); await touch('touchStart', b0.x, b0.y); await touch('touchMove', b0.x + x * m / 1.5, b0.y - (z - 1.05) * m / 1.5); await sleep(hold); const at = await J(`${G}.aiming()`); await touch('touchEnd'); return at; };
await click('.mode[data-mode=cpu]'); ok(await b.active() === 'screen-play', 'the shootout starts'); await waits();
const ball = await see(BALL);
await touch('touchStart', ball.x, ball.y); await touch('touchEnd'); await sleep(200);
ok(!await ev(`${G}.kick().shot`) && /barra/.test(await ev("document.getElementById('hint').textContent")), 'a tap is not a kick, and it says what to do');
// A finger put on the goal itself aims there, which is what anybody does first
await waits(); { const c = await see([2, 0, 1.6]); await touch('touchStart', c.x, c.y); await until(`${G}.kick().phase === 'draw'`, 5000); const at = await J(`${G}.aiming()`); ok(Math.abs(at.mark.x - 2) < 0.6 && Math.abs(at.mark.z - 1.6) < 0.5, `a finger on the goal aims where it is (${at.mark.x.toFixed(2)}, ${at.mark.z.toFixed(2)})`); await b.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); }
await waits(); const said = await aimAt(2.3, 1.8); await until(`${G}.kick().shot`);
ok(/anillo/.test(await ev("document.getElementById('hint').textContent")) && !await ev(`${G}.kick().struck`), 'letting go sends him on his run, and the hint says when to tap');
// (the kick is taken to an instant of the run and held there, as the blow holds it, while the finger and the camera do their part: with no graphics card a frame can last longer than the whole beat)
const hold = t => ev(`(() => { const G = ${G}; G.run(2, k => k.t >= ${t}); G.kick().still = true; return G.kick().t; })()`), loose = () => ev(`${G}.kick().still = false; 1`), tap = async () => { await touch('touchStart', 195, 500); await touch('touchEnd'); };
await hold(-0.25); await b.shot('ring'); await loose(); await hold(-0.07); await tap(); await until(`${G}.kick().hit !== null`, 10000); await loose();
ok(await until(`${G}.kick().struck`) && await ev(`${G}.kick().hit !== null && ${G}.kick().beat.grade === 'perfect'`), `the tap is the strike (${await ev(`${G}.kick().beat.grade + ' at ' + ${G}.kick().hit`)})`);
const off = await ev(`${G}.kick().beat.k`), shot = await J(`${G}.kick().shot`);
ok(said.power > 0 && Math.abs(shot.x - 2.3) < 1.2 + off && shot.x > 1 && shot.v >= 8 && shot.v <= 28, `the ball goes where the mark was, as hard as the bar said (${shot.x.toFixed(2)}, ${shot.z.toFixed(2)})`);
ok(await until(`${G}.kick().verdict`), 'the kick ends'); await b.shot('kicked');
ok((await match()).kicks.length === 1, 'and it is written down');
ok(await ev("performance.getEntriesByType('resource').filter(e => /twelve-yards\\/sounds\\//.test(e.name)).length >= 10"), 'the recorded sounds are fetched');
// What mattered is seen again, slower and from elsewhere (not a ball that only went out), and a tap goes on
const shown = await J(`${G}.kick().show.map(s => s.kind)`); ok(shown[0] === 'live' && (shown.length > 1 || /wide|over/.test((await match()).kicks[0])), `after it, more than it as it was: ${shown.join(', ')}`);
if (shown.includes('again')) { ok(await until(`${G}.kick().show[${G}.kick().part]?.kind !== 'live' && (${G}.kick().again || ${G}.kick().show.every(s => s.kind !== 'again'))`), 'the replay runs, from where the ball is seen'); await sleep(300); await b.shot('replay'); }
else await until(`${G}.kick().since > 0.7`);
await touch('touchStart', 195, 500); await touch('touchEnd'); ok(await ev(`${G}.kick().role === 'keep' && !${G}.kick().verdict`), 'and a tap goes on to the save');

// The save: the ball on its spot shows over his head; a swipe is a dive to that side, once
await until(`${G}.kick().role === 'keep' && ${G}.kick().now > 0.6`);
ok(await ev(`(() => { const S = ${G}.scene(); return S.see([0, -11, 0]).y < S.see([0, -0.35, 1.72]).y; })()`), 'who keeps goal sees the ball over his own goalkeeper');
// The finger down before the kick moves him along his line, and never throws him; the same finger, once the ball has left, does
await touch('touchStart', 250, 520); await touch('touchMove', 200, 520); await until(`${G}.kick().guard.x0 > 0.2`);
ok(await ev(`${G}.kick().struck || !${G}.kick().guard.goal`), 'before the kick the finger moves him along his line, and he stays on his feet');
await until(`${G}.kick().struck && ${G}.kick().stop <= 0`); await touch('touchMove', 120, 560); await touch('touchEnd');
ok(await ev(`${G}.kick().guard.goal?.x > 1.5 && ${G}.kick().guard.goal.z < 0.8`), 'a swipe to the left and down sends him low to that side'); await b.shot('save');
ok(await until(`${G}.match().kicks.length === 2`), 'the phone has kicked');
// The second kick says how to change one's mind; a swipe to the other side during the run does it, once
await waits(); ok(await ev(`${G}.kick().role`) === 'shoot', 'and it is the player\'s turn again');
await aimAt(2.2, 0.6); await until(`${G}.kick().phase === 'go'`); await hold(-0.9); await touch('touchStart', 250, 500); await touch('touchMove', 190, 500); await touch('touchEnd'); await until(`${G}.kick().turned`, 10000);
ok(await ev(`${G}.kick().turned && ${G}.kick().shot.x < -1 && ${G}.kick().hit === null`), 'a swipe in the run sends it to the other side, and is not the strike'); await loose();
ok(await until(`${G}.kick().verdict`) && await ev(`${G}.kick().beat.grade === 'late'`), 'never tapped, it is struck late');

// The phone's goalkeeper waits for the ball (the owner, 2027-01-01): through a long aim and the run, in twenty kicks, he never leaves before it is struck
ok(await ev(`(() => { const G = ${G}; for (let i = 0; i < 20; i++) { G.start('cpu', ['', ''], 100 + i); const k = G.kick(); k.from = k.to = { x: 195, y: 500 }; k.phase = 'draw'; G.run(2.5); if (k.guard.goal) return false; G.shoot({ x: 2, z: 1, v: 22, c: 0 }); G.run(3, q => q.t >= -0.01); if (k.guard.goal) return false; G.run(3, q => q.verdict); if (!k.guard.goal) return false; } return true; })()`), 'the goalkeeper never leaves before the kick, however long the aim');
await load(); await click('#btn-resume').catch(() => 0); await ev(`${G}.start('cpu', ['', ''], 11); ${G}.shoot({ x: 2.6, z: 1.9, v: 24, c: 0 }); ${G}.run(6, k => k.verdict); ${G}.next(); ${G}.run(9, k => k.verdict); ${G}.next(); 1`);

// A reload: the match goes on where it was, and a new one asks before it throws it away
await until(`${G}.kick().role === 'shoot'`); const before = await match(); await load();
await click('.mode[data-mode=cpu]'); ok(await b.active() === 'screen-intro', 'a new match asks before it throws the saved one away');
await click('#btn-resume'); ok(JSON.stringify((await match()).kicks) === JSON.stringify(before.kicks) && (await match()).seed === before.seed, 'after a reload it goes on');
// Leaving asks, and nothing moves meanwhile
await waits(); await click('#btn-menu'); await sleep(300); const now = await ev(`${G}.kick().now`); await sleep(400);
ok(await ev(`${G}.kick().now`) === now && await b.active() === 'screen-play', 'leaving asks first, with the time stopped');
await load(); await click('#btn-resume');

// The rest of the five, as fast as the machine goes, to the result
const playOut = () => ev(`(() => { const G = ${G}; for (let i = 0; i < 40 && G.match().winner === null; i++) { G.pause(false); const k = G.kick(); if (k.role === 'shoot') G.shoot({ x: 2.7, z: 1.9, v: 27, c: 0 }); else { G.run(4, q => q.t > 0.1); G.dive({ x: G.kick().shot.x, z: G.kick().shot.z }); } G.run(6, q => q.verdict); if (!G.kick().verdict) return 'stuck'; G.next(); } return document.querySelector('.screen.active').id; })()`);
ok(await playOut() === 'screen-result', 'it reaches the result'); await sleep(700);
ok(await ev("/^\\d+\\/100$/.test(document.getElementById('result-score').textContent)"), 'with its points out of a hundred');
ok(await ev("!!document.querySelector('#fin-salidas a[href$=\"labs/\"]')"), 'the result goes back to the lab (C-19)');
await b.shot('result'); failures += await checkResult(b, 'twelve-yards');

// Two on a phone: the shot is taken, the phone is passed, and the same shot is saved by the other
await click('#btn-mode'); ok(await b.active() === 'screen-intro', 'changing the mode goes to the cover'); await click('.mode[data-mode=local]'); await sleep(200);
await click('#btn-start'); ok(await b.active() === 'screen-setup' && /Faltan/.test(await ev("document.getElementById('form-error').textContent")), 'two names are asked for');
await ev("[...document.querySelectorAll('#setup-form input')].forEach((i, k) => { i.value = ['Ana', 'Beto'][k]; }); 1"); await click('#btn-start'); await waits();
await aimAt(-2, 0.6); ok(await until("!document.getElementById('handoff').hidden"), 'after the kick the phone is passed');
ok(/Beto/.test(await ev("document.getElementById('handoff').textContent")) && !(await match()).kicks.length, 'to the other one, with the end not seen yet'); await b.shot('pass');
const sent = (await match()).shot; await load(); await click('#btn-resume'); await sleep(200);
ok(await ev(`${G}.kick().role`) === 'keep' && (await J(`${G}.kick().shot`)).x === sent.x, 'who saves sees that same shot, also after a reload');
await ev(`${G}.run(8, k => k.verdict); 1`); // (the kick by hand, at any pace of drawing; what follows is the game's own)
ok(await until(`${G}.match().kicks.length === 1`) && await until(`${G}.kick().role === 'shoot' && !${G}.kick().verdict`) && await ev("document.getElementById('handoff').hidden"), 'and then kicks, with the phone still in hand');
await ev(`${G}.result(['goal', 'save', 'goal', 'save', 'great', 'goal', 'goal'], 'local'); 1`); await sleep(700);
ok(/Ana/.test(await ev("document.getElementById('result-title').textContent")), 'the winner by name'); await b.shot('result-local'); failures += await checkResult(b, 'twelve-yards');
ok(!b.errors.length, 'no console errors' + (b.errors.length ? ': ' + b.errors[0].slice(0, 200) : ''));
b.close();

// A short phone: the goal, the ball and the hint are all in sight, and nothing scrolls
const s = await launch({ port: 1, dir: OUT + '/s', out: OUT, width: 320, height: 568 });
await s.go(URL_); await s.until(`${G}.scene() && ${G}.kick()`, 15000); await s.evaluate(`${G}.start('cpu', ['', ''], 11); 1`); await sleep(500);
ok(await s.evaluate(`(() => { const S = ${G}.scene(), y = p => S.see(p).y, board = document.getElementById('board').getBoundingClientRect(), hint = document.getElementById('hint').getBoundingClientRect(); return board.bottom < y([0, 0, 2.44]) && y([0, -11, 0]) < hint.top && hint.bottom <= innerHeight && document.documentElement.scrollHeight <= innerHeight && S.see([-3.2, 0, 0]).x > 0 && S.see([3.2, 0, 0]).x < innerWidth; })()`), 'at 320 × 568 the scoreboard, the goal, the ball and the hint do not cover each other');
await s.shot('short');
await s.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await s.go(URL_); await s.until(`${G}.scene() && ${G}.kick()`, 15000);
ok(await s.evaluate(`(() => { const G = ${G}; G.start('cpu', ['', ''], 11); G.shoot({ x: 2.6, z: 1.9, v: 27, c: 0 }); G.run(6, k => k.verdict); return G.kick().verdict && G.kick().show.length === 1; })()`), 'with less motion asked for, no replay');
s.close();

// Phones whose graphics are fussier than this machine's (the owner's Pixel, 2027-01-01: «no puede mostrar el estadio», with no cause
// given): one that refuses the shadows, one that refuses every extra, one that loses its graphics at first, one that has none
const FAKE = {
  shadows: "const no = new WeakSet(), src = P.shaderSource, ask = P.getShaderParameter; P.shaderSource = function (s, t) { if (/sampler2DShadow/.test(t) && !/define PLAIN/.test(t)) no.add(s); return src.call(this, s, t); }; P.getShaderParameter = function (s, q) { return q === this.COMPILE_STATUS && no.has(s) ? false : ask.call(this, s, q); };",
  extras: "const no = new WeakSet(), src = P.shaderSource, ask = P.getShaderParameter; P.shaderSource = function (s, t) { if (/uKind|uPush|uHype|uCheer|aAt|uSeed|uLens/.test(t)) no.add(s); return src.call(this, s, t); }; P.getShaderParameter = function (s, q) { return q === this.COMPILE_STATUS && no.has(s) ? false : ask.call(this, s, q); };",
  // A chip that answers «infinite» to exp() of a very negative number, and whose directions measure a hair over 1: the owner's Pixel showed the pitch all white (2027-01-01) where every computer was right
  chip: "const src = P.shaderSource, k = 'precision highp int;', L = '\\nfloat exp_(float x) { return x < -87.0 ? 1.0 / max(x + 1e9 - 1e9 - x, 0.0) : exp(x); }\\nvec3 norm_(vec3 v) { return normalize(v) * 1.0005; }\\nfloat pow_(float x, float y) { return x < 0.0 ? 1.0e30 : pow(x, y); } vec3 pow_(vec3 x, vec3 y) { return pow(x, y); }\\n#define exp exp_\\n#define normalize norm_\\n#define pow pow_\\n'; P.shaderSource = function (s, t) { return src.call(this, s, t.replace(k, k + L)); };",
  // One that answers the lawn's photograph with what is not a number (the pitch all black there, the day after it was white): a plainer pitch is drawn, green, and the sum that failed is named; and one that burns it
  nan: "const src = P.shaderSource; P.shaderSource = function (s, t) { return src.call(this, s, t.replace('photo *= photo;', 'photo *= photo / (0.0 * far);')); };",
  burnt: "const src = P.shaderSource; P.shaderSource = function (s, t) { return src.call(this, s, /uSlope/.test(t) ? t.replace('o = vec4(tone(haze(l, vW)), 1.0);', 'o = vec4(vec3(24.0), 1.0);') : t); };",
  // One that puts the whole picture together in black: the high range goes off, and the pitch is the good one
  black: "const src = P.shaderSource; P.shaderSource = function (s, t) { return src.call(this, s, /uSeed/.test(t) ? t.replace('o = vec4(c, 1.0);', 'o = vec4(0.0, 0.0, 0.0, 1.0);') : t); };",
  lost: "let n = 0; const make = P.createProgram; P.createProgram = function () { if (!n++) { this.getExtension('WEBGL_lose_context').loseContext(); } return make.call(this); };",
  none: "const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return /webgl/.test(k) ? null : get.call(this, k, o); };",
};
for (const [name, code] of Object.entries(FAKE)) {
  const f = await launch({ port: 2, dir: OUT + '/f-' + name, out: OUT, width: 390, height: 760 });
  await f.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const P = WebGL2RenderingContext.prototype; ${code} })()` });
  await f.go(`${SITE}/labs/twelve-yards/?lang=es&quality=${/chip|nan|burnt|black/.test(name) ? 3 : 1}`);
  if (name === 'none') {
    ok(await f.until("document.getElementById('no-3d') && document.getElementById('btn-retry')", 15000) && /no WebGL 2/.test(await f.evaluate("document.getElementById('why-3d').textContent")), 'with no 3D at all it says what failed and offers to try again');
  } else {
    ok(await f.until(`${G}.scene() && ${G}.kick()`, 15000), `${name}: the stadium is built all the same`);
    await f.evaluate(`${G}.start('cpu', ['', ''], 11); ${G}.shoot({ x: 2.6, z: 1.9, v: 24, c: 0 }); ${G}.run(6, k => k.t > 0.2); 1`);
    // (the clock is moved by hand: with no graphics card a frame can take a second. What counts is that frames with a ball in the air are drawn)
    const at = await f.evaluate(`${G}.kick().now`); ok(await f.until(`${G}.kick().now > ${at} + 0.06`, 30000) && await f.evaluate(`${G}.run(6, k => k.verdict); !!${G}.kick().verdict`) && !f.errors.filter(e => !/twelve-yards 3D/.test(e)).length, `${name}: and a kick is drawn and played to its end`);
    const notes = await f.evaluate(`${G}.scene().notes.join()`); ok(name === 'lost' || name === 'chip' ? !notes : notes && await f.evaluate("!!document.getElementById('why-3d')"), `${name}: what this phone did not take is ${name === 'lost' ? 'nothing, the second time' : name === 'chip' ? 'nothing: its pitch is as green as any' : 'told'}`);
  }
  if (name === 'nan' || name === 'burnt') { const n = await f.evaluate(`${G}.scene().notes.join(' · ')`); ok(/pitch 0 not green/.test(n) && !/pitch 1 not green/.test(n) && (name === 'burnt' || /photo (NaN|infinite|huge)/.test(n)), `${name}: the plainer pitch comes out green${name === 'nan' ? ', and the sum that failed is named' : ''} (${n.slice(0, 150)})`); }
  if (name === 'black') ok(await f.until(`/high range off/.test(${G}.scene().notes.join())`, 30000) && await sleep(1500) === undefined && !/off.*not green/.test(await f.evaluate(`${G}.scene().notes.join()`)), 'black: without the high range the pitch is green again');
  await f.shot('fussy-' + name); f.close();
}
// A mode tapped while the stadium is still being built waits its turn and says so; the cover's demo does not take its place
{
  const f = await launch({ port: 4, dir: OUT + '/early', out: OUT, width: 390, height: 760 });
  await f.send('Page.addScriptToEvaluateOnNewDocument', { source: "localStorage.clear(); const t = setInterval(() => { const m = document.querySelector('.mode[data-mode=cpu]'); if (m && window.__twelveYards) { clearInterval(t); window.__early = !window.__twelveYards.scene(); m.click(); window.__said = !!document.getElementById('building'); } }, 5);" });
  await f.go(URL_); await f.until(`${G}?.scene() && ${G}.kick()`, 20000); await sleep(400);
  const so = await f.evaluate(`JSON.stringify([window.__early, window.__said, ${G}.match()?.mode, !${G}.kick().demo, !document.getElementById('building'), document.querySelector('.screen.active').id])`);
  ok(so === '[true,true,"cpu",true,true,"screen-play"]', `a mode tapped before the stadium stands says so, and the match begins by itself (${so})`); f.close();
}
// A phone that draws so slowly that each frame looks like a pause (over 250 ms) still steps down to what it can draw, down to the plainest
{
  const f = await launch({ port: 3, dir: OUT + '/slow', out: OUT, width: 390, height: 760 });
  await f.send('Page.addScriptToEvaluateOnNewDocument', { source: "const ext = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { return /debug_renderer/.test(n) ? null : ext.call(this, n); }; const next = requestAnimationFrame.bind(window); let t = 0; window.requestAnimationFrame = fn => next(() => fn(t += 400));" });
  await f.go(SITE + '/labs/twelve-yards/?lang=es'); ok(await f.until(`${G}.scene() && ${G}.scene().tier < 0`, 60000), 'a very slow phone goes down to the plainest picture');
  ok(!f.errors.length, 'with no error'); await f.shot('slow'); f.close();
}
process.exit(failures ? 1 : 0);
