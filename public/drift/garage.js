/**
 * Drift: the cover's car in 3D, turning on a turntable (the owner, 2026-12-01: «una vista de lado en 3
 * dimensiones y con rotación constante, cosa de que pueda ver cómo se ve el auto con el color y con el
 * nombre y el número»). The same car the race draws (car3d.js), on the same renderer (gl3d.js).
 *
 *   garage(canvas) → { show(livery), dispose() }  or null on a phone without WebGL
 *
 * It turns only while the canvas is on screen and the page is shown (an IntersectionObserver and the
 * page's visibility); with reduced motion it stands still, three-quarters from the front, its name side
 * toward the viewer.
 */
import { renderer, Mesh, mat4, rgb } from '../assets/js/stage3d/gl3d.js';
import { carMeshes } from './car3d.js';
import { key } from './livery.js';

/** The studio: its colours, the camera, the turn. */
const LOOK = { top: '#1c1735', low: '#3b3170', floor: '#2b2550', rim: '#8a7cff', light: [0.35, 0.55, 0.75] };
const CAM = { look: 0.45, rise: Math.atan2(2.15, 5.2), fov: 30 * Math.PI / 180 };
/**
 * How much room the turning car is given, m either side of its middle: across (its length, side on)
 * and up and down (its length foreshortened and its roof). The camera stands back until both fit, for
 * any shape of the box (the owner, 2026-12-01: «limitado por los bordes»; it was 5.6 m away, nose and
 * tail touching the folded box's edges).
 */
const ROOM = { across: 2.75, up: 1.75 };
export function distanceFor(aspect, fov = CAM.fov) {
  const t = Math.tan(fov / 2);
  return Math.max(ROOM.across / (t * aspect), ROOM.up / t);
}
/** Radians a second: a whole turn in about 9 s. */
const TURN = 0.7;
const quiet = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function garage(canvas) {
  let bufs = null, floor = null, lv = null, shown = '', raf = 0, seen = true, angle = 0.6, last = 0;
  const R = renderer(canvas, { lost: () => { bufs = null; floor = null; shown = ''; }, restored: () => draw(performance.now()) });
  if (!R) return null;
  const vp = mat4.create(), proj = mat4.create(), view = mat4.create(), M = mat4.create(), MW = mat4.create();

  function build() {
    if (bufs && shown === key(lv)) return;
    if (bufs) Object.values(bufs).forEach(b => R.free(b));
    bufs = Object.fromEntries(Object.entries(carMeshes(lv)).map(([k, m]) => [k, R.buffer(m)]));
    shown = key(lv);
    if (!floor) {
      // The turntable: a disc with a lit rim, a hair under the tyres
      const m = new Mesh(), n = 48, r = 2.9, f = rgb(LOOK.floor), rim = rgb(LOOK.rim);
      for (let i = 0; i < n; i++) {
        const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
        m.tri([0, 0, 0], [Math.cos(a0) * r, Math.sin(a0) * r, 0], [Math.cos(a1) * r, Math.sin(a1) * r, 0], f);
        m.quad([Math.cos(a0) * r, Math.sin(a0) * r, 0], [Math.cos(a0) * (r + 0.12), Math.sin(a0) * (r + 0.12), 0.002], [Math.cos(a1) * (r + 0.12), Math.sin(a1) * (r + 0.12), 0.002], [Math.cos(a1) * r, Math.sin(a1) * r, 0], rim);
      }
      floor = R.buffer(m);
    }
  }

  function size() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  function draw(now) {
    if (!lv || R.lost) return;
    build(); size();
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    if (!quiet()) angle += TURN * dt; else angle = 0.6;
    // The camera stays; the car turns under it
    const d = distanceFor(canvas.width / canvas.height);
    const eye = [d * Math.cos(CAM.rise), 0, CAM.look + d * Math.sin(CAM.rise)], target = [0, 0, CAM.look];
    mat4.perspective(proj, CAM.fov, canvas.width / canvas.height, 0.5, 60);
    mat4.lookAt(view, eye, target, [0, 0, 1]);
    mat4.multiply(vp, proj, view);
    const sunL = Math.hypot(...LOOK.light), sun = LOOK.light.map(v => v / sunL);
    R.begin({ vp, eye, sun, fog: [40, 60], fogColour: rgb(LOOK.low), skyTop: rgb(LOOK.top), horizon: 0.35, ambient: [[0.7, 0.68, 0.8], [0.4, 0.36, 0.5]] });
    R.draw(floor, { lit: 0 });
    mat4.pose(M, 0, 0, 0.01, angle);
    R.draw(bufs.shadow, { m: M, lit: 0, depth: false });
    mat4.pose(M, 0, 0, 0, angle);
    R.draw(bufs.body, { m: M, shine: 0.55 });
    R.draw(bufs.trim, { m: M, shine: 0.25 });
    R.draw(bufs.glass, { m: M, shine: 1 });
    R.draw(bufs.lights, { m: M, lit: 0 });
    R.draw(bufs.brake, { m: M, lit: 0, tint: [...rgb('#5a1010'), 1] });
    for (const [fx, front] of [[4.2 * 0.31, true], [-4.2 * 0.3, false]]) for (const side of [-1, 1]) {
      mat4.pose(MW, fx, side * (1.8 / 2 - 0.05), 0.36, 0, 0);
      mat4.multiply(MW, M, MW);
      R.draw(front ? bufs.wheelFront : bufs.wheelBack, { m: MW, shine: 0.3 });
    }
  }

  function loop(now) {
    raf = 0;
    if (!seen || document.hidden) { last = 0; return; }
    draw(now);
    if (!quiet()) raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(loop); };
  const io = globalThis.IntersectionObserver ? new IntersectionObserver(es => { seen = es.some(e => e.isIntersecting); wake(); }) : null;
  io?.observe(canvas);
  document.addEventListener('visibilitychange', wake);

  return {
    show(livery) { lv = livery; wake(); if (quiet()) requestAnimationFrame(draw); },
    dispose() { if (raf) cancelAnimationFrame(raf); io?.disconnect(); document.removeEventListener('visibilitychange', wake); },
    /** The angle it has turned to (radians), for the e2e: it moves while shown. */
    get angle() { return angle; },
  };
}
