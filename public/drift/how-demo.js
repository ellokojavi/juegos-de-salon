/**
 * Drift: the cover's instructions show the thumb at work (the owner, 2026-12-01: «una pequeña animación
 * que muestre cómo el dedo activa o desactiva el círculo que indica la dirección del manubrio y la
 * aceleración … en una escena que muestre al auto derrapando y moviéndose»).
 *
 * The week's stage, drawn by the game's own scene, with the car driven through the real engine by the
 * expert (pacer.js `driver`), and over it the thumb's mark as a run draws it (input.js, style.css
 * `.dr-touch-dot`): a 👆 lands and its dot shows (the car accelerates), slides sideways and the dot follows
 * (it steers, a full lock into a bend drifts), slides down (it brakes); on a straight it lifts now and then
 * and the dot goes (the car coasts). Only the dot, no circle round it (the owner, 2026-12-05: the circle with
 * its red rim was the old mark). It runs only while it is on the screen.
 *
 *   howDemo(box, { track, view }) → { stop() }   `track()` the armed stage now, `view` the game's view
 *   thumbOf(input, reach)        → { down, dx, dy } where the thumb sits for an input (px from the mark's centre)
 *   lifts(g, now, last)          → whether the thumb may lift here: a straight ahead, LIFT_EVERY s since the last
 */
import * as E from './engine.js';
import { escena } from './scene.js';
import { escena3d } from './scene3d.js';
import { driver, LEVELS } from './pacer.js';
import { curve, RING_BRAKE } from './input.js';

/** The demo's thumb: lifted LIFT_S s at a time, at most once every LIFT_EVERY s, and only on a straight. */
export const LIFT_S = 0.9, LIFT_EVERY = 3.5;
/** It starts lifted (the car still), presses after START_S s; a lap of the demo is LOOP_S s at most. */
export const START_S = 1.2, LOOP_S = 45;
/** The mark's travel in the demo, px (smaller than a run's, to fit the panel), and its dot's half (style.css `.dr-how-ring .dr-touch-dot`: 20 px). */
export const REACH = 34, DOT_R = 10;
/** A bend this sharp (1/m) within the next stretch is not a straight. */
const BEND = 1 / 250;

/**
 * The thumb's offset in the mark for an input: sideways the steering's travel (the inverse of input.js `curve`),
 * down the brake: the dot's edge on the red as it begins, on the rim when it is full, as in a run (input.js `ringDrop`).
 */
export function thumbOf(input, reach = REACH) {
  if (!input?.go && !input?.brake) return { down: false, dx: 0, dy: 0 };
  const s = Math.max(-1, Math.min(1, input.steer || 0));
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (curve(m) < Math.abs(s)) lo = m; else hi = m; }
  const touch = RING_BRAKE * reach - DOT_R, rim = reach - DOT_R;
  const dy = input.brake ? touch + (rim - touch) * Math.min(1, input.brake) : 0;
  return { down: true, dx: Math.sign(s) * lo * reach, dy };
}

/** Whether the thumb may lift now: a straight for the next 50 m, and LIFT_EVERY s since it last did. */
export function lifts(g, now, last) {
  if (now - last < LIFT_EVERY) return false;
  for (let i = 0; i < 50 / E.SAMPLE; i++) if (Math.abs(E.pointAhead(g.track, g.idx, i).k || 0) > BEND) return false;
  return true;
}

export function howDemo(box, { track, view }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'dr-how-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const ring = document.createElement('div');
  ring.className = 'dr-how-ring';
  const dot = document.createElement('div');
  dot.className = 'dr-touch-dot';
  ring.append(dot);
  const finger = document.createElement('div');
  finger.className = 'dr-how-finger';
  finger.textContent = '👆';
  box.append(canvas, ring, finger);

  let sc = null, g = null, drive = null, raf = 0, last = 0, acc = 0, t = 0, liftAt = -LIFT_EVERY, liftUntil = 0;
  const restart = () => {
    const tr = track();
    g = E.newGame({ track: tr, mode: 'demo' });
    drive = driver(LEVELS.expert, { reach: 70, seed: `how:${tr.id}` });
    t = 0; acc = 0; liftAt = -LIFT_EVERY; liftUntil = START_S;
  };
  // (the thumb as the frame shows it: the input of the last step)
  let shown = E.IDLE;
  const read = x => {
    const lifted = t < liftUntil;
    if (!lifted && t > START_S && lifts(x, t, liftAt)) { liftAt = t; liftUntil = t + LIFT_S; }
    const want = drive(x);
    shown = t < liftUntil ? E.IDLE : { ...want, drift: false };
    t += E.STEP;
    return shown;
  };
  const paint = () => {
    const th = thumbOf(shown);
    box.classList.toggle('dr-how--down', th.down);
    dot.style.transform = `translate(${th.dx}px, ${th.dy}px)`;
    finger.style.transform = `translate(calc(-50% + ${th.dx}px), ${th.dy}px)`;
  };
  const frame = now => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc = E.run(g, read, dt, acc);
    g.events.length = 0;
    if (g.mode === 'done' || t > LOOP_S || g.rescues) restart();
    sc.draw(g, acc / E.STEP, view, null);
    paint();
    raf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (raf) return;
    if (!sc) { sc = escena3d(canvas) || escena(canvas); }
    sc.resize();
    if (!g || g.track !== track()) restart();
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; };
  // Only while it is on the screen: the dialog open, the cover showing
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : pause()));
  io.observe(box);
  return { stop() { pause(); io.disconnect(); sc?.dispose(); sc = null; } };
}
