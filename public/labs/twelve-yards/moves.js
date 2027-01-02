/**
 * Twelve Yards: a person's recorded movement, as poses for body.js (pure). Recorded at Carnegie Mellon (mocap.cs.cmu.edu, free for any project),
 * put on these footballers' bones by tools/generators/twelve-yards-moves.mjs, which says which recording each one is.
 *
 *   move(name, t, { x, y, yaw })   the pose `t` s from the move's own zero (the blow in a kick, its first instant in the rest), set at a place and facing a way
 *   lasts(name)                    from when to when it goes, s
 */
import { MOVES, DATA } from './players/moves-data.js';
import { clamp, rz, by, quat, turn } from './turns.js';

/** Numbers a frame: the place of the hips, seven turns (whole body, waist, head, arms, thighs), and each elbow, knee and ankle. */
export const WIDE = 37;
const raw = (() => { const s = atob(DATA), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Int16Array(b.buffer); })();
const TURN = 1 / 32767, MM = 1 / 1000, RAD = 1 / 10000;

export const lasts = name => { const m = MOVES[name]; return [-m.zero / m.hz, (m.many - 1 - m.zero) / m.hz]; };
export function move(name, t, { x = 0, y = 0, yaw = 0 } = {}) {
  const m = MOVES[name]; let f = t * m.hz + m.zero;
  // (one that goes on for ever goes there and back)
  if (m.swings) { const n = m.many - 1; f = ((f % (2 * n)) + 2 * n) % (2 * n); if (f > n) f = 2 * n - f; }
  // (one that runs on, stride after stride)
  if (m.gait) { const n = m.many - 1; f = ((f % n) + n) % n; }
  f = clamp(f, 0, m.many - 1);
  // Between two pictures he goes along a curve through the four around (a straight line from each to the next would be a jolt at every one)
  const i = Math.min(m.many - 2, Math.floor(f)), k = f - i, row = n => (m.at + (m.gait ? (n + m.many - 1) % (m.many - 1) : clamp(n, 0, m.many - 1))) * WIDE, R = [row(i - 1), row(i), row(i + 1), row(i + 2)];
  const W = [(-k + 2 * k * k - k ** 3) / 2, (2 - 5 * k * k + 3 * k ** 3) / 2, (k + 4 * k * k - 3 * k ** 3) / 2, (k ** 3 - k * k) / 2];
  const num = (o, unit) => (raw[R[0] + o] * W[0] + raw[R[1] + o] * W[1] + raw[R[2] + o] * W[2] + raw[R[3] + o] * W[3]) * unit;
  const q = o => { const v = [0, 0, 0, 0]; for (let r = 0; r < 4; r++) { let s = 0; for (let n = 0; n < 4; n++) s += raw[R[r] + o + n] * TURN * raw[R[1] + o + n] * TURN; for (let n = 0; n < 4; n++) v[n] += raw[R[r] + o + n] * (s < 0 ? -W[r] : W[r]); } const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const px = num(0, MM) + (m.gait || 0) * t, py = num(1, MM), c = Math.cos(yaw), s = Math.sin(yaw);
  return {
    x: x + px * c - py * s, y: y + px * s + py * c, z: num(2, MM), turned: quat(by(rz(yaw), turn(q(3)))), waist: q(7), head: q(11),
    armL: { q: q(15), e: num(31, RAD) }, armR: { q: q(19), e: num(32, RAD) }, legL: { q: q(23), k: num(33, RAD), a: num(35, RAD) }, legR: { q: q(27), k: num(34, RAD), a: num(36, RAD) },
  };
}
