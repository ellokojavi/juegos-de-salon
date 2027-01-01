/**
 * Penalties: what the finger drew, as a shot or a dive (pure; testable in node). Points are { x, y, t }: CSS px and ms.
 *
 * The shot is the drawing: it ends where the ball goes, its bend is the ball's, and the quicker it is drawn the harder
 * the kick. Nothing is added at random: a quick stroke is harder to aim, and that is the whole difficulty.
 */
import { BALL } from './flight.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** How hard the slowest and the quickest strokes kick, m/s, and the strokes' pace: times the way from ball to goal, a second. */
export const POWER = Object.freeze({ min: 11, max: 28, slow: 1.4, quick: 9 });
/** A bend this share of the stroke's length is all the curl there is; less than `dead` is a hand that shakes. */
export const BEND = Object.freeze({ dead: 0.035, full: 0.2 });

/** How far the stroke leaves the straight line from its start to its end: share of its length, to the right of its way positive. */
export function bendOf(pts) {
  const a = pts[0], b = pts.at(-1), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
  if (l < 1) return 0;
  let most = 0;
  for (const p of pts) { const d = ((p.y - a.y) * dx - (p.x - a.x) * dy) / l; if (Math.abs(d) > Math.abs(most)) most = d; }
  return most / l;
}
/**
 * The shot of a stroke, or null when it is not one (a tap, or a stroke that does not go toward the goal).
 * `ball` and `foot`: the ball and the foot of the goal on the screen, px ({ x, y }); `at(x, y)` the place of the goal's plane under a point.
 */
export function shotOf(pts, { ball, foot, at }) {
  if (pts.length < 2) return null;
  const way = ball.y - foot.y, start = pts.findIndex(p => Math.hypot(p.x - pts[0].x, p.y - pts[0].y) > 6), from = pts[Math.max(0, start - 1)], end = pts.at(-1);
  const up = pts[0].y - end.y;
  if (start < 0 || up < Math.max(24, way * 0.12)) return null;
  let long = 0;
  for (let i = 1; i < pts.length; i++) long += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  const ms = Math.max(40, end.t - from.t), pace = long / way / (ms / 1000);
  const k = clamp((pace - POWER.slow) / (POWER.quick - POWER.slow), 0, 1), v = POWER.min + (POWER.max - POWER.min) * k ** 0.62;
  const b = bendOf(pts), c = Math.abs(b) < BEND.dead ? 0 : Math.sign(b) * clamp((Math.abs(b) - BEND.dead) / (BEND.full - BEND.dead), 0, 1);
  // It ended on the grass: it rolls on the way it was going, to the foot of the goal
  if (end.y > foot.y - 2) {
    const g = (ball.y - foot.y) / Math.max(8, ball.y - end.y), x = ball.x + (end.x - ball.x) * g;
    return { x: clamp(at(x, foot.y).x, -6, 6), z: BALL, v, c };
  }
  const q = at(end.x, end.y);
  return { x: clamp(q.x, -7, 7), z: clamp(q.z, BALL, 6), v, c };
}

/** The dive of a swipe (from its first point to where the finger is): `wide` px reach a post. The goalkeeper faces the other way: his right is the goal's left. */
export const DIVE = Object.freeze({ start: 12, wide: 0.27, high: 0.2, low: 0.13 });
export function diveOf(from, to, width) {
  const w = Math.min(width, 460), dx = to.x - from.x, dy = to.y - from.y;
  if (Math.hypot(dx, dy) < DIVE.start) return null;
  const x = -clamp(dx / (w * DIVE.wide), -1, 1) * 3, z = dy < 0 ? 1.02 + clamp(-dy / (w * DIVE.high), 0, 1) * 1.4 : 1.02 - clamp(dy / (w * DIVE.low), 0, 1) * 0.88;
  // (straight to a side, the body goes a little down: what most low shots need)
  return { x, z: z - 0.25 * Math.abs(x) / 3 * (dy > -8 ? 1 : 0) };
}
