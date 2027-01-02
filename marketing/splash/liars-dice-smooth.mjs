// 🎲 Dudo's dice tumbling, smooth (the icon view's turning tile, icon-flip.js SHOTS; the owner, 2026-12-12: «haz que la
// animación de los dados sea más fluida»). group-clips.mjs films Dudo with Chrome's screencast, which sent a frame
// every 65 ms (114 ms at the 90th) while the 3D dice spun: the dice jumped. Here the page's clock is driven instead
// (clips.md, «Drive the page's clock»): requestAnimationFrame and performance.now stand still between frames, each
// frame is moved on 1/30 s and shot, so the take is smooth whatever the machine. The play is the same as
// group-clips.mjs's: the dice wait face down, a shake rolls them (the phone's own motion events), they land.
//
//   python3 -m http.server 8793 -d public &
//   SITE=http://localhost:8793 node marketing/splash/liars-dice-smooth.mjs
//
// Output, in public/assets/splash/: liars-dice-smooth.mp4 (480×480, 30 fps, muted, looping) and liars-dice-smooth-start.jpg.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { launch, sleep } from '../../tools/e2e/cdp.mjs';

const SITE = process.env.SITE || 'http://localhost:8793';
const DEST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'assets', 'splash');
const WORK = '/tmp/liars-dice-smooth';
const W = 520, H = 700, TOP = 180, SIZE = 480, FPS = 30, STEP = 1000 / FPS, SEAM = 0.5;
const SEEDED = seed => `(() => { let a = ${seed} >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;
// The game's timers run on that clock too: «the hand stopped» is a 350 ms timer, and a real one fired between two
// slow frames, so the dice landed after a second of the take
const CLOCK = `(() => {
  let vt = 1000, ids = 1; const q = [], timers = new Map();
  performance.now = () => vt;
  window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  const realSet = window.setTimeout.bind(window), realClear = window.clearTimeout.bind(window);
  window.__virtual = false;
  window.setTimeout = (fn, ms = 0, ...a) => { if (!window.__virtual) return realSet(fn, ms, ...a); const id = 1e6 + ids++; timers.set(id, { at: vt + (+ms || 0), fn, a }); return id; };
  window.clearTimeout = id => { if (timers.has(id)) timers.delete(id); else realClear(id); };
  window.__tick = ms => {
    vt += ms;
    for (let due; (due = [...timers].filter(([, t]) => t.at <= vt).sort((x, y) => x[1].at - y[1].at)[0]);) { timers.delete(due[0]); try { typeof due[1].fn === 'function' && due[1].fn(...due[1].a); } catch (e) { console.error(e); } }
    for (const cb of q.splice(0)) { try { cb(vt); } catch (e) { console.error(e); } }
  };
})();`;
const CLEAN = `(() => { const s = document.createElement('style'); s.textContent = '#tester-ribbon { display: none !important }'; document.head.append(s); return 1; })()`;

rmSync(WORK, { recursive: true, force: true }); mkdirSync(join(WORK, 'f'), { recursive: true });
const b = await launch({ dir: join(WORK, 'p'), out: WORK, width: W, height: H });
const ev = e => b.evaluate(e);
await b.send('Page.addScriptToEvaluateOnNewDocument', { source: SEEDED(11) + CLOCK });
const url = `${SITE}/liars-dice/?test&lang=es`;
await b.go(url, 1500);
await ev(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', 'es'); 1`);
await b.go(url, 2000);
await ev(CLEAN);
const idle = async n => { for (let i = 0; i < n; i++) { await ev(`__tick(${STEP}); 1`); await sleep(15); } };
await idle(20);
await ev(`document.querySelectorAll('.mode')[2].click(); 1`); await idle(15);
await ev(`(()=>{[...document.querySelectorAll('#setup-form input')].forEach(i=>{i.value='Javi';i.dispatchEvent(new Event('input',{bubbles:true}))});return 1})()`);
await ev(`document.querySelector('#setup-actions .btn--yellow').click(); 1`); await idle(10);
// A phone streams readings even when still: one calm reading says there is a sensor, so the dice wait for a shake
await ev(`window.__virtual = true; window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0.1, y: 0, z: 0.2 }, interval: 16 })); navigator.vibrate = () => true; 1`);
await idle(30);

let n = 0;
const shot = async () => {
  await ev(`__tick(${STEP}); 1`);
  const s = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, clip: { x: 0, y: TOP, width: W, height: W, scale: 1 } });
  writeFileSync(join(WORK, 'f', `${String(n++).padStart(5, '0')}.jpg`), Buffer.from(s.result.data, 'base64'));
};
const film = async frames => { for (let i = 0; i < frames; i++) await shot(); };
// Sixteen jolts, one every 6 frames (0.2 s): the dice spin a while; the hand stops and they land. The take ends as they
// settle on the felt, before the screen turns to the hand and the bid (the tile shows the roll, nothing else)
await film(6);
for (let i = 0; i < 16; i++) {
  await ev(`window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: ${i % 2 ? -22 : 22}, y: 4, z: 1 }, accelerationIncludingGravity: { x: 22, y: 13, z: 1 }, interval: 16 })); 1`);
  await film(6);
}
for (let i = 0; i < 150 && !(await ev(`!!document.querySelector('.pinta')`)); i++) await film(1);
// The last frame is the hand's screen arriving: it goes
n = Math.max(1, n - 1);
b.close();
if (b.errors.length) console.log(`✗ page errors: ${JSON.stringify(b.errors)}`);

// The take, its last SEAM seconds fading into its first: the end joins the start
const total = n / FPS, mp4 = join(DEST, 'liars-dice-smooth.mp4');
const square = `scale=${SIZE}:${SIZE}:flags=lanczos`;
const seamFrames = Math.round(SEAM * FPS);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-start_number', String(seamFrames), '-i', join(WORK, 'f', '%05d.jpg'),
  '-framerate', String(FPS), '-t', String(SEAM), '-i', join(WORK, 'f', '%05d.jpg'), '-filter_complex',
  `[0:v]${square}[main];[1:v]${square}[head];[main][head]xfade=transition=fade:duration=${SEAM}:offset=${(total - 2 * SEAM).toFixed(3)},format=yuv420p[v]`,
  '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-movflags', '+faststart', mp4]);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-frames:v', '1', '-q:v', '4', join(DEST, 'liars-dice-smooth-start.jpg')]);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf', `select='not(mod(n,10))',scale=200:-1,tile=8x3`, '-frames:v', '1', join(WORK, 'sheet.png')]);
console.log(`✓ liars-dice-smooth: ${n} frames, ${(total - SEAM).toFixed(1)} s at ${FPS} fps → public/assets/splash/liars-dice-smooth.mp4 (sheet: ${WORK}/sheet.png)`);
