/**
 * Twelve Yards: turns in space (pure). Matrices are 3 × 3, column-major; quaternions [x, y, z, w]. What a person's recorded movement and a pose
 * made by hand have in common: both can be written as quaternions, and so can go from one into the other without a joint taking the long way round.
 */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const rx = a => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)];
export const ry = a => [Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)];
export const rz = a => [Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1];
export const by = (a, b) => { const r = new Array(9); for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r[c * 3 + i] = a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2]; return r; };
export const on = (m, v) => [0, 1, 2].map(i => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2]);
export const across = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
export const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], times = (a, k) => a.map(v => v * k);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

/** A matrix as a quaternion, and back. */
export function quat(m) {
  const [a, b, c, d, e, f, g, h, i] = m, t = a + e + i;
  const q = t > 0 ? [f - h, g - c, b - d, t + 1] : a > e && a > i ? [1 + a - e - i, b + d, g + c, f - h] : e > i ? [b + d, 1 + e - a - i, f + h, g - c] : [g + c, f + h, 1 + i - a - e, b - d];
  const l = Math.hypot(...q); return q.map(v => v / l);
}
export const turn = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
/** From one quaternion to another, the short way. */
export function between(a, b, k) { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => mix(v, b[i] * s, k)), l = Math.hypot(...q) || 1; return q.map(v => v / l); }
