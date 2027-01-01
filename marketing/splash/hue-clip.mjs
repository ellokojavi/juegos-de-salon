// 🎨 Matiz's clip of real play (the first-visit welcome's, and the source of its «Otro juego» banner, next-clips.mjs): the
// real page with its clock driven frame by frame (croc-wobbles-clip.mjs's way: the paint is a simulation, and a headless
// browser drops frames), two paints poured through their buttons as a finger does, then Mezclar and the paddle that
// marbles them into the target's colour. From the middle of a colour, with blue already in the bowl; it stops before the
// score. The words of the page are out of the picture, so one clip serves the three languages; no camera.
//
//   python3 -m http.server 8793 -d public &
//   SITE=http://localhost:8793 node marketing/splash/hue-clip.mjs
//
// Output, in public/assets/splash/: hue-play.mp4 (480×480, 24 fps, muted, its end dissolving into its start),
// hue-play-start.jpg (the loop's first frame) and hue-play.jpg (a still from the middle of the stir).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launch } from '../../tools/e2e/cdp.mjs';
import { output } from '../../tools/e2e/output.mjs';

const SITE = process.env.SITE || 'http://localhost:8793';
const DEST = fileURLToPath(new URL('../../public/assets/splash/', import.meta.url));
const OUT = output('/tmp/hue-clip', []), FRAMES = `${OUT}/frames`;
const FPS = 24, SIDE = 480, SEAM = 12;
/** The colour it matches, a fresh green: what the presses below pour (measured once), so the mix lands on its target. */
const TARGET = [0, 1.14, 0.4, 0.82, 0];
/** What the finger does, in seconds from the start: a paint's button held, or Mezclar. */
const ACTS = [[0.35, 'down', 1], [2.1, 'up', 1], [2.45, 'down', 3], [3.95, 'up', 3], [4.9, 'mix']];
const LENGTH = 8.15;

const CLOCK = `(() => {
  let vt = 1000, s = 7; const q = [];
  performance.now = () => vt;
  Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  window.__tick = ms => { vt += ms; for (const cb of q.splice(0)) cb(vt); };
})();`;
/** The page without its words: the target over the mix, the machine and the bowl. */
const LOOK = `.topbar, .hu-meta, .hu-sw span, .hu-controls, #tester-ribbon, .season-deco, .hu-toast { visibility: hidden !important }
  .hu-meta, .topbar { display: none !important }
  #screen-play { height: ${SIDE}px; flex: none !important } .app { padding-top: 0 !important } .hu-target { border-color: transparent; background: none; box-shadow: none; padding: 14px 34px 0 } .hu-stage { min-height: 0 }
  .hu-controls { position: absolute; top: 100% }`;

const b = await launch({ port: 0, dir: `${OUT}/p`, out: OUT, width: SIDE, height: 800 });
b.flags({ hue: 'all' });
const ev = e => b.evaluate(e);
await b.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
await b.go(`${SITE}/hue/?test`, 1500);
await ev(`localStorage.clear(); document.head.insertAdjacentHTML('beforeend', ${JSON.stringify(`<style>${LOOK}</style>`)}); 1`);
await ev(`import('/hue/engine.js').then(E => { const H = window.__hue; H.startPractice(); const t = H.state().targets[0], a = ${JSON.stringify(TARGET)};
  Object.assign(t, { amounts: a, lab: E.labOf(a), hex: E.hex(E.mix(a)) }); document.getElementById('sw-target').style.background = t.hex; H.pour(2, 0.4); return 1; })`);
for (let i = 0; i < 90; i++) await ev(`__tick(16.667); 1`);
await new Promise(r => setTimeout(r, 900));
rmSync(FRAMES, { recursive: true, force: true }); mkdirSync(FRAMES, { recursive: true });
const acts = ACTS.slice(), y0 = await ev(`document.getElementById('screen-play').getBoundingClientRect().top + scrollY`);
for (let n = 0; n < LENGTH * FPS; n++) {
  while (acts.length && acts[0][0] <= n / FPS) {
    const [, what, pi] = acts.shift();
    await ev(what === 'mix' ? `window.__poured = window.__hue.state().amounts.slice(); document.getElementById('btn-mix').click(); 1`
      : `document.querySelector('.hu-pot[data-i="${pi}"]').dispatchEvent(new PointerEvent('pointer${what}', { bubbles: true, pointerId: 1 })); 1`);
  }
  await ev(`__tick(${500 / FPS}); __tick(${500 / FPS}); 1`);
  const s = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: y0, width: SIDE, height: SIDE, scale: 1 } });
  writeFileSync(`${FRAMES}/${String(n).padStart(4, '0')}.png`, Buffer.from(s.result.data, 'base64'));
}
const poured = JSON.parse(await ev(`JSON.stringify(window.__poured)`)), N = Math.floor(LENGTH * FPS);
console.log(`poured ${poured.map(v => v.toFixed(2)).join(' ')}, score ${await ev(`import('/hue/engine.js').then(E => E.scoreOf(${JSON.stringify(poured)}, E.labOf(${JSON.stringify(TARGET)})))`)} against the target`);
await b.close();
const ff = a => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
ff(['-framerate', String(FPS), '-i', `${FRAMES}/%04d.png`, '-filter_complex',
  `[0:v]format=yuv420p,trim=end_frame=${N},split[a][b];[a]trim=start_frame=${SEAM},setpts=PTS-STARTPTS[main];[b]trim=end_frame=${SEAM},setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=${SEAM / FPS}:offset=${(N - 2 * SEAM) / FPS}[v]`,
  '-map', '[v]', '-c:v', 'libx264', '-crf', '30', '-preset', 'slow', '-movflags', '+faststart', '-an', `${DEST}hue-play.mp4`]);
ff(['-i', `${DEST}hue-play.mp4`, '-frames:v', '1', '-q:v', '5', `${DEST}hue-play-start.jpg`]);
ff(['-i', `${FRAMES}/${String(Math.round(6.1 * FPS)).padStart(4, '0')}.png`, '-q:v', '5', `${DEST}hue-play.jpg`]);
console.log('✓ hue-play.mp4');
process.exit();
