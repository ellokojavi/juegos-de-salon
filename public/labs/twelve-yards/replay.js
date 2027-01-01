/**
 * Twelve Yards: the cameras of what is seen after a kick (pure; testable in node). A replay is there to show the ball: each place a camera can stand is tried on the play as it was,
 * and only one from which the ball is in the picture, big enough and with nobody in front of it, is used. With none, there is no replay.
 *
 *   replayOf(tape, { verdict, aspect, r, last }) → { from, until, moment, lasts, when(s), camera(t) } or null
 *                                           (`last`: the camera of the one before, to change)
 *   frameAt(tape, t)                       the play between two of its pictures
 *   closeOn(pose, yaw, side)               a camera in front of somebody
 */
import { BALL } from './flight.js';
import { clamp, mix, sub, dot, cross, unit } from './turns.js';

const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

/** The play at `t`, between the two pictures on either side: at a third of its pace, the nearest one would jump. */
export function frameAt(tape, t) {
  let i = tape.findIndex(f => f.t >= t); if (i < 0) return tape.at(-1); if (i === 0) return tape[0];
  const a = tape[i - 1], b = tape[i], k = (t - a.t) / (b.t - a.t || 1), g = a.guard, h = b.guard;
  // (a dive begins between two pictures: then, the second)
  if (!!g.goal !== !!h.goal) return b;
  return { t, lean: mix(a.lean || 0, b.lean || 0, k), play: { ...b.play, p: lerp(a.play.p, b.play.p, k), v: a.play.v, t: mix(a.play.t, b.play.t, k) }, guard: { ...h, ...Object.fromEntries(['x0', 'since', 'p', 'fall', 'land'].map(n => [n, mix(g[n] || 0, h[n] || 0, k)])), ...Object.fromEntries(['hands', 'hips', 'up', 'leg'].map(n => [n, lerp(g[n], h[n], k)])) } };
}

/** Where a place falls in a camera's picture: -1 to 1 each way, up positive, and how far it is. */
export function project({ eye, to, half }, aspect, p) {
  const f = unit(sub(to, eye)), right = unit(cross(f, [0, 0, 1])), up = cross(right, f), d = sub(p, eye), near = dot(d, f);
  return { u: dot(d, right) / near / half, v: dot(d, up) / near / half * aspect, near };
}
/** Whether something round (`c`, `r`) is between the eye and a place. */
function hides(eye, p, c, r) { const d = sub(p, eye), l = Math.hypot(...d), u = d.map(v => v / l), k = dot(sub(c, eye), u); return k > 0.2 && k < l - 0.16 && Math.hypot(...sub(c, eye.map((v, i) => v + u[i] * k))) < r; }

/** Where the cameras stand. `half` is the tangent of half the width; `hold` how much of the look stays where it ends instead of going with the ball. */
const PLACES = {
  boot: s => ({ eye: [1.75, -13.6, 0.85], half: 0.17, hold: 0.1, before: 0.62, drift: [0, 0.5, 0] }),
  net: s => ({ eye: [s * 0.9, 4.6, 1.25], half: 0.34, hold: 0.45, before: 0.34, drift: [0, -0.3, 0] }),
  front: s => ({ eye: [s * 0.4, -6.2, 0.9], half: 0.25, hold: 0.55, before: 0.2, drift: [0, 0.4, 0] }),
  post: s => ({ eye: [s * 5.2, -4.2, 1.35], half: 0.34, hold: 0.55, before: 0.36, drift: [-s * 0.3, 0, 0] }),
  across: s => ({ eye: [-s * 4.9, -3.6, 1.5], half: 0.3, hold: 0.55, before: 0.36, drift: [s * 0.3, 0, 0] }),
};
const ORDER = { save: ['front', 'across', 'boot', 'post'], goal: ['net', 'boot', 'across', 'post', 'front'], post: ['front', 'boot', 'net', 'across'] };
const AFTER = 0.3, SLOW = 0.34, QUICK = 0.9, NEAR = 0.13;

export function replayOf(tape, { verdict, aspect = 0.5, r = Math.random, last = null } = {}) {
  if (tape.length < 6) return null;
  const goal = verdict === 'goal' || verdict === 'great', hit = tape.find(f => f.play.touched), wood = tape.find(f => f.play.wood), cross_ = tape.find(f => f.play.p[1] > -0.12);
  const key = (verdict === 'post' ? wood : !goal && hit) || cross_ || hit; if (!key) return null;
  const moment = key.t, at = key.play.p, s = Math.sign(at[0]) || 1, kind = goal ? 'goal' : verdict === 'post' ? 'post' : 'save', end = Math.min(moment + AFTER, tape.at(-1).t);
  const names = ORDER[kind].filter(n => n !== last), turned = Math.floor(r() * 3) % names.length, tries = [...names.slice(turned), ...names.slice(0, turned)];
  let best = null;
  for (const name of tries) {
    const P = PLACES[name](s), from = Math.max(tape[0].t, moment - P.before), last = frameAt(tape, end).play.p, aim = lerp(at, last, 0.4);
    const camera = t => {
      const q = frameAt(tape, clamp(t, from, end)).play.p, k = smooth((t - from) / (end - from)), ahead = frameAt(tape, clamp(t + 0.05, from, end)).play.p, look = lerp(lerp(q, ahead, 0.5), aim, P.hold);
      const eye = P.eye.map((v, i) => v + P.drift[i] * k), near = Math.hypot(...sub(look, eye));
      // (a little over the middle: the words are up there)
      return { eye, to: [look[0], look[1], look[2] + 0.1 * near * P.half / aspect], half: P.half, plane: null, tan: P.half, focus: [Math.max(6, near + 7), near + 24, 0.8] };
    };
    const seen = ballSeen(tape, { from, until: end, camera }, aspect, moment), one = { name, from, until: end, moment, camera, seen: seen.part, sharp: seen.key };
    if (one.seen >= 0.95 && one.sharp) { best = one; break; }
    if (one.sharp && (!best || one.seen > best.seen)) best = one;
  }
  if (!best || best.seen < 0.9) return null;
  // Quick until it matters, then slow
  const steps = []; let s_ = 0; for (let t = best.from; t < best.until; t += 1 / 240) { steps.push([s_, t]); const d = Math.abs(t - best.moment), rate = mix(SLOW, QUICK, smooth((d - NEAR) / 0.14)); s_ += 1 / 240 / rate; }
  return { ...best, lasts: s_, when: x => { const i = steps.findIndex(q => q[0] >= x); return i < 0 ? best.until : steps[i][1]; } };
}
/** How much of the time the ball is seen, and whether it is all through the moment that matters. */
export function ballSeen(tape, { from, until, camera }, aspect, moment) {
  let n = 0, good = 0, key = true;
  for (let t = from; t <= until; t += 1 / 60) {
    const f = frameAt(tape, t), p = f.play.p, c = camera(t), { u, v, near } = project(c, aspect, p), g = f.guard, [hx, hz] = g.hips, neck = [hx + g.up[0] * 0.55, hz + g.up[1] * 0.55], y = -0.35;
    const body = [[[hx, y, hz], 0.17], [[neck[0], y, neck[1]], 0.19], [[mix(hx, neck[0], 0.5), y, mix(hz, neck[1], 0.5)], 0.17], [[hx + g.up[0] * 0.85, y, hz + g.up[1] * 0.85], 0.12], [[hx + g.leg[0] * 0.45, y, Math.max(0.1, hz + g.leg[1] * 0.45)], 0.1], [[-0.45, -11.2, 1.1], 0.3], [[-0.35, -11, 0.6], 0.2]];
    const ok = near > 0.5 && Math.abs(u) < 0.86 && v < 0.52 && v > -0.78 && BALL / near / c.half > 0.026 && !body.some(([at, r]) => hides(c.eye, p, at, r));
    n++; good += ok; if (!ok && Math.abs(t - moment) < 0.07) key = false;
  }
  return { part: good / n, key };
}

/** In front of somebody who stands at a place and looks along `yaw`: from a little to a `side`, at the height of his chest wherever he has it, going along with him. */
export function closeOn([x, y, z = 0.98], yaw, side, k = 0) {
  const a = yaw + side * (0.42 - 0.12 * k), far = 3.6 - 0.3 * k, up = 0.36 + 0.86 * Math.min(1.05, z), eye = [x + Math.cos(a) * far, y + Math.sin(a) * far, 0.3 + up * 0.78];
  return { eye, to: [x, y, up], tan: 0.25, plane: null, focus: [far + 2.5, far + 16, 0.9] };
}
