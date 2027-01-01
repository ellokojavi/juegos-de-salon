/**
 * Penalties: a footballer (pure: numbers only; scene.js draws them). One mesh with thirteen bones, from Derrape's people
 * (assets/js/stage3d/people.js), finer and dressed for a match, with knees and arms that each move on their own and arms that
 * reach for a place (`reach`), which Derrape's crowd does not need.
 *
 * At rest he stands 1.77 m tall on z = 0, facing +x, his left at +y, arms down.
 *
 *   footballer(keeper) → { data, index, count }   x y z nx ny nz (floats), bone a, bone b, how much of b, paint (bytes)
 *   skeleton(pose, out)                            the thirteen matrices of a pose, column-major
 *   kickerPose(t, …), readyPose(t), divePose(k, t) the poses
 */
import { JOINT } from '../../assets/js/stage3d/people.js';
import { KEEPER, smooth } from './flight.js';

export const BONES = 13;
const B = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, thighL: 7, shinL: 8, thighR: 9, shinR: 10, footL: 11, footR: 12 };
export const PAINT = { skin: 0, shirt: 1, shorts: 2, sock: 3, boot: 4, hair: 5, glove: 6, face: 7, sleeve: 8 };
const ANKLE = 0.085, WRIST = 0.86;
/** How much bigger than the mesh at rest they are: 1.87 m tall. */
export const TALL = 1.055;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (a, b, x) => smooth((x - a) / (b - a));

/* ---------------- The mesh ---------------- */
export function footballer(keeper = false) {
  const V = [];
  /** A tube through `rings` [x, y, z, rx, ry], `n` round, closed at both ends, smooth; `bone(z)` → [a, b, how much of b]. */
  const tube = (rings, n, bone, paint, pull = null) => {
    const G = rings.map(([x, y, z, rx, ry]) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, p = [x + Math.cos(a) * rx, y + Math.sin(a) * ry, z]; return pull ? pull(p) : p; }));
    const N = G.map((ring, i) => ring.map((p, k) => {
      const u = G[Math.min(i + 1, G.length - 1)][k], d = G[Math.max(i - 1, 0)][k], l = ring[(k + 1) % n], r = ring[(k + n - 1) % n];
      const a = l.map((v, j) => v - r[j]), b = u.map((v, j) => v - d[j]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], m = Math.hypot(...c);
      return m > 1e-9 ? c.map(v => v / m) : [0, 0, i ? 1 : -1];
    }));
    const up = Math.sign(rings.at(-1)[2] - rings[0][2]) || 1;
    const put = (p, q) => V.push([p, q, bone(p[2], p), paint]);
    const v = (i, k) => put(G[i][k % n], up > 0 ? N[i][k % n] : N[i][k % n].map(x => -x));
    const tri = (a, b, c) => { for (const q of up > 0 ? [a, b, c] : [a, c, b]) v(...q); };
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { tri([i, k], [i, k + 1], [i + 1, k + 1]); tri([i, k], [i + 1, k + 1], [i + 1, k]); }
    for (const [i, s] of [[0, -up], [rings.length - 1, up]]) {
      const c = G[i].reduce((a, p) => a.map((x, j) => x + p[j] / n), [0, 0, 0]);
      for (let k = 0; k < n; k++) { const [e, f] = s > 0 ? [k, k + 1] : [k + 1, k]; put(c, [0, 0, s]); put(G[i][e % n], [0, 0, s]); put(G[i][f % n], [0, 0, s]); }
    }
  };
  const S = 22, L = 14, trunk = z => [B.hips, B.chest, ease(JOINT.waist - 0.1, JOINT.waist + 0.12, z)], head = () => [B.head, B.head, 0];
  // The shirt hangs off the chest and over the shorts; the shoulders slope to the neck
  tube([[0, 0, 0.865, 0.132, 0.178], [0, 0, 0.9, 0.137, 0.184], [0, 0, 0.98, 0.128, 0.174], [0.006, 0, 1.08, 0.124, 0.17], [0.012, 0, 1.18, 0.133, 0.184], [0.012, 0, 1.27, 0.138, 0.197], [0.006, 0, 1.34, 0.126, 0.205], [0, 0, 1.39, 0.105, 0.198], [-0.004, 0, 1.43, 0.088, 0.165], [-0.006, 0, 1.462, 0.072, 0.108], [-0.006, 0, 1.487, 0.061, 0.068], [-0.006, 0, 1.49, 0.05, 0.055]], S, trunk, PAINT.shirt);
  tube([[-0.006, 0, 1.43, 0.056, 0.056], [0.0, 0, 1.49, 0.054, 0.053], [0.008, 0, 1.56, 0.054, 0.052]], L, z => [B.chest, B.head, ease(1.46, 1.54, z)], PAINT.skin);
  tube([[0.045, 0, 1.512, 0.022, 0.02], [0.03, 0, 1.522, 0.052, 0.04], [0.018, 0, 1.548, 0.073, 0.057], [0.01, 0, 1.58, 0.085, 0.066], [0.004, 0, 1.62, 0.093, 0.073], [0, 0, 1.66, 0.096, 0.076], [-0.006, 0, 1.7, 0.095, 0.076], [-0.011, 0, 1.735, 0.082, 0.067], [-0.014, 0, 1.76, 0.056, 0.047], [-0.015, 0, 1.772, 0.02, 0.018]], S, head, PAINT.face);
  tube([[0.096, 0, 1.6, 0.012, 0.016], [0.098, 0, 1.608, 0.02, 0.017], [0.094, 0, 1.63, 0.012, 0.01], [0.09, 0, 1.655, 0.005, 0.006]], 7, head, PAINT.skin);
  for (const y of [-0.076, 0.076]) tube([[0, y, 1.6, 0.008, 0.006], [-0.004, y * 1.06, 1.62, 0.016, 0.009], [-0.006, y * 1.08, 1.645, 0.019, 0.01], [-0.004, y * 1.02, 1.662, 0.01, 0.006]], 7, head, PAINT.skin);
  // Short hair: a shell a little off the skull, sunk into it over the face, lower at the nape
  const hair = [[-0.012, 0, 1.58, 0.088, 0.072], [-0.01, 0, 1.63, 0.099, 0.08], [-0.01, 0, 1.68, 0.103, 0.083], [-0.013, 0, 1.73, 0.096, 0.078], [-0.016, 0, 1.768, 0.07, 0.058], [-0.016, 0, 1.79, 0.024, 0.022]];
  tube(hair, S, head, PAINT.hair, ([x, y, z]) => (x > 0.025 && z < 1.716 ? [x * 0.55, y * 0.72, z] : [x, y, z]));
  for (const s of [1, -1]) {
    const y = JOINT.shoulder[1] * s, [arm, fore] = s > 0 ? [B.armL, B.foreL] : [B.armR, B.foreR], bend = z => [arm, fore, 1 - ease(JOINT.elbow - 0.06, JOINT.elbow + 0.06, z)];
    tube([[0, y * 0.9, 1.44, 0.026, 0.026], [0, y * 0.96, 1.425, 0.052, 0.046], [0, y, 1.39, 0.06, 0.054], [0, y * 1.03, 1.33, 0.053, 0.048], [0, y * 1.04, 1.24, 0.048, 0.044], [0, y * 1.05, 1.17, 0.043, 0.039], [0, y * 1.05, 1.13, 0.041, 0.037], [0.002, y * 1.05, 1.08, 0.043, 0.039], [0.004, y * 1.05, 1.0, 0.038, 0.034], [0.006, y * 1.05, 0.9, 0.028, 0.025], [0.007, y * 1.05, 0.86, 0.026, 0.021]], L, bend, PAINT.sleeve);
    // The sleeve, loose: to the elbow, or to the wrist for who keeps goal
    const cuff = keeper ? [[0.006, y * 1.05, 0.885, 0.036, 0.034], [0.005, y * 1.05, 0.96, 0.046, 0.043], [0.002, y * 1.05, 1.08, 0.053, 0.049], [0, y * 1.05, 1.14, 0.055, 0.05]] : [[0, y * 1.06, 1.175, 0.066, 0.062], [0, y * 1.06, 1.18, 0.07, 0.066]];
    tube([...cuff, [0, y * 1.04, 1.25, 0.066, 0.062], [0, y * 1.01, 1.33, 0.068, 0.062], [0, y * 0.97, 1.4, 0.069, 0.06], [-0.002, y * 0.9, 1.44, 0.05, 0.045], [-0.004, y * 0.72, 1.462, 0.02, 0.02]], L, bend, PAINT.shirt);
    // The hand: a palm, four fingers a little curled and a thumb; the gloves, half as big again
    const palm = () => [fore, fore, 0], big = keeper ? 1.45 : 1, paint = keeper ? PAINT.glove : PAINT.skin, w = z => WRIST - (WRIST - z) * (keeper ? 1.16 : 1), hy = y * 1.05;
    if (keeper) tube([[0.007, hy, 0.905, 0.036, 0.034], [0.007, hy, 0.9, 0.04, 0.038], [0.007, hy, 0.85, 0.039, 0.036], [0.007, hy, 0.845, 0.034, 0.03]], L, palm, paint);
    tube([[0.008, hy, w(0.872), 0.024 * big, 0.018 * big], [0.01, hy, w(0.84), 0.036 * big, 0.019 * big], [0.012, hy, w(0.8), 0.041 * big, 0.018 * big], [0.012, hy, w(0.772), 0.038 * big, 0.016 * big], [0.012, hy, w(0.765), 0.03 * big, 0.012 * big]], L, palm, paint);
    for (let i = 0; i < 4; i++) { const x = (-0.027 + i * 0.0185) * big + 0.012, l = [0.052, 0.07, 0.074, 0.064][i], r = 0.0092 * big, q = -s * 0.012; tube([[x, hy, w(0.778), r, r], [x, hy + q * 0.3, w(0.778 - l * 0.5), r, r], [x, hy + q, w(0.778 - l * 0.9), r * 0.9, r * 0.9], [x, hy + q * 1.2, w(0.778 - l), r * 0.45, r * 0.45]], 7, palm, paint); }
    tube([[0.036 * big, hy, w(0.852), 0.011 * big, 0.011 * big], [0.054 * big, hy - s * 0.006, w(0.826), 0.0115 * big, 0.011 * big], [0.062 * big, hy - s * 0.01, w(0.795), 0.01 * big, 0.01 * big], [0.064 * big, hy - s * 0.01, w(0.782), 0.005, 0.005]], 7, palm, paint);

    const h = JOINT.hip[1] * s, [thigh, shin, foot] = s > 0 ? [B.thighL, B.shinL, B.footL] : [B.thighR, B.shinR, B.footR], knee = z => [thigh, shin, 1 - ease(JOINT.knee - 0.08, JOINT.knee + 0.08, z)];
    tube([[0, h * 0.95, 0.93, 0.07, 0.06], [0, h, 0.86, 0.094, 0.082], [0.006, h, 0.74, 0.09, 0.08], [0.01, h, 0.63, 0.075, 0.067], [0.008, h, 0.55, 0.062, 0.057], [0.01, h, 0.5, 0.06, 0.055], [0.002, h, 0.45, 0.056, 0.052]], L, knee, PAINT.skin);
    // The sock, over the shin and its guard, turned down under the knee
    tube([[0.002, h, 0.455, 0.055, 0.051], [0, h, 0.45, 0.062, 0.058], [-0.004, h, 0.42, 0.063, 0.058], [-0.012, h, 0.35, 0.067, 0.061], [-0.012, h, 0.26, 0.06, 0.054], [-0.008, h, 0.17, 0.047, 0.043], [-0.006, h, 0.1, 0.043, 0.04], [-0.006, h, 0.06, 0.04, 0.038]], L, z => (z > 0.12 ? knee(z) : [shin, foot, 1 - ease(0.05, 0.12, z)]), PAINT.sock);
    // The boot: a toe, the laces' slope, a heel, the sole
    tube([[0.052, h * 1.05, 0.0, 0.128, 0.041], [0.052, h * 1.05, 0.012, 0.137, 0.048], [0.05, h * 1.05, 0.035, 0.134, 0.048], [0.034, h * 1.05, 0.06, 0.112, 0.045], [0.01, h * 1.03, 0.085, 0.077, 0.043], [-0.004, h, 0.105, 0.055, 0.043], [-0.006, h, 0.118, 0.05, 0.043]], L, () => [foot, foot, 0], PAINT.boot);
  }
  // The shorts: the hips, and a loose leg each
  tube([[0, 0, 0.77, 0.05, 0.06], [0, 0, 0.8, 0.112, 0.155], [0, 0, 0.86, 0.128, 0.176], [0, 0, 0.95, 0.122, 0.17], [0, 0, 1.0, 0.116, 0.162]], S, z => [B.hips, B.chest, ease(0.95, 1.14, z)], PAINT.shorts);
  for (const s of [1, -1]) {
    const h = JOINT.hip[1] * s, thigh = s > 0 ? B.thighL : B.thighR, w = z => [B.hips, thigh, 1 - ease(0.8, 0.9, z)];
    tube([[0.006, h * 1.1, 0.6, 0.102, 0.09], [0.006, h * 1.1, 0.606, 0.112, 0.1], [0.004, h * 1.07, 0.7, 0.113, 0.099], [0, h * 1.02, 0.8, 0.113, 0.092], [0, h * 0.95, 0.89, 0.1, 0.075], [0, h * 0.9, 0.93, 0.08, 0.055]], L, w, PAINT.shorts);
  }
  const seen = new Map(), own = [], index = new Uint16Array(V.length);
  V.forEach((v, i) => { const k = v.flat(2).map(x => x.toFixed(4)).join(); let n = seen.get(k); if (n === undefined) { n = own.length; own.push(v); seen.set(k, n); } index[i] = n; });
  const data = new ArrayBuffer(own.length * 28), f = new Float32Array(data), b = new Uint8Array(data);
  own.forEach(([p, n, [u, w, k], paint], i) => { f.set(p, i * 7); f.set(n, i * 7 + 3); b.set([u, w, Math.round(k * 255), paint], i * 28 + 24); });
  return { data, index, count: V.length, points: own.length };
}

/* ---------------- The skeleton ---------------- */
const rx = a => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)];
const ry = a => [Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)];
const rz = a => [Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1];
/** 3 × 3, column-major. */
const by = (a, b) => { const r = new Array(9); for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r[c * 3 + i] = a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2]; return r; };
const on = (m, v) => [0, 1, 2].map(i => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2]);
const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], times = (a, k) => a.map(v => v * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
/** A bone: how it is turned (`r`) and where its joint at rest (`o`) went (`t`): p → r (p - o) + t. */
const bone = (up, o, r) => ({ r: by(up.r, r), o, t: add(on(up.r, sub(o, up.o)), up.t) });
export const place = (b, p) => add(on(b.r, sub(p, b.o)), b.t);

const SH = s => [0, JOINT.shoulder[1] * s, JOINT.shoulder[2]], EL = s => [0, JOINT.shoulder[1] * 1.05 * s, JOINT.elbow], HIP = s => [0, JOINT.hip[1] * s, JOINT.hip[2]], KN = s => [0, JOINT.hip[1] * s, JOINT.knee], AN = s => [0, JOINT.hip[1] * s, ANKLE];
const ROOT = [0, 0, 0.92];
/** How far over the ground the hips are with the legs so, at rest's size: the lower foot is on the grass. */
export const standing = (l, r) => Math.max(...[l, r].map(q => 0.41 * Math.cos(q.f) * Math.cos(q.o || 0) + 0.405 * Math.cos(q.k - q.f) * Math.cos(q.o || 0))) + ANKLE + 0.02;

/**
 * A pose: `x`, `y`, `z` the hips (m), `yaw`, `lean` (forward) and `roll` (to his left) of the whole body; `waist` and
 * `head` [lean, turn, tilt]; `armL`, `armR` { f forward, o out, e elbow } or { to: [x, y, z] in the world, pole }; `legL`, `legR`
 * { f forward, o out, k knee, a ankle }. Writes the thirteen matrices into `out`.
 */
export function skeleton(q, out = new Float32Array(BONES * 16)) {
  const root = { r: by(by(rz(q.yaw || 0), ry(q.lean || 0)), rx(-(q.roll || 0))).map(v => v * TALL), o: ROOT, t: [q.x, q.y, q.z] };
  const w = q.waist || [0, 0, 0], h = q.head || [0, 0, 0], M = [];
  M[B.hips] = root;
  const chest = M[B.chest] = bone(root, [0, 0, JOINT.waist], by(by(rz(w[1] || 0), ry(w[0] || 0)), rx(-(w[2] || 0))));
  M[B.head] = bone(chest, [0, 0, 1.52], by(by(rz(h[1] || 0), ry(h[0] || 0)), rx(-(h[2] || 0))));
  for (const s of [1, -1]) {
    const arm = (s > 0 ? q.armL : q.armR) || { f: 0, o: 0.1, e: 0.2 }, [ua, fa] = s > 0 ? [B.armL, B.foreL] : [B.armR, B.foreR];
    if (arm.to) {
      // Reaching: the two lengths of the arm between the shoulder and the place, the elbow to the side of `pole`
      const S = place(chest, SH(s)), a = Math.hypot(...sub(EL(s), SH(s))) * TALL, b = 0.33 * TALL, d0 = sub(arm.to, S), d = clamp(Math.hypot(...d0), 0.12, a + b - 0.004), u = unit(d0);
      const pole = on(chest.r, arm.pole || [-0.4, 0.6 * s, -0.7]), side = unit(sub(pole, times(u, dot(pole, u)))), c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), n = Math.sqrt(1 - c * c);
      const up = add(times(u, c), times(side, n)), E = add(S, times(up, a)), down = unit(sub(add(S, times(u, d)), E)), hinge = unit(cross(up, down)), y = Math.hypot(...cross(up, down)) < 1e-4 ? unit(cross(up, side)).map(v => -v) : hinge.map(v => -v);
      // (the palm's side stays with the bend: y along the hinge)
      const turn = z => { const Z = times(z, -1), X = unit(cross(y, Z)); return [...X, ...cross(Z, X), ...Z].map(v => v * TALL); };
      M[ua] = { r: turn(up), o: SH(s), t: S }; M[fa] = { r: turn(down), o: EL(s), t: E };
    } else {
      M[ua] = bone(chest, SH(s), by(rx(arm.o * s), by(ry(-arm.f), rz((arm.t || 0) * s))));
      M[fa] = bone(M[ua], EL(s), by(rz(-(arm.i || 0) * s), ry(-arm.e)));
    }
    const leg = (s > 0 ? q.legL : q.legR) || { f: 0, o: 0.05, k: 0 }, [t, k, f] = s > 0 ? [B.thighL, B.shinL, B.footL] : [B.thighR, B.shinR, B.footR];
    M[t] = bone(root, HIP(s), by(rx((leg.o || 0) * s), by(ry(-leg.f), rz((leg.t || 0) * s))));
    M[k] = bone(M[t], KN(s), ry(leg.k));
    M[f] = bone(M[k], AN(s), ry(leg.a ?? clamp(leg.f - leg.k, -0.5, 0.6)));
  }
  M.forEach(({ r, o, t }, i) => {
    const d = sub(t, on(r, o));
    out.set([r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, d[0], d[1], d[2], 1], i * 16);
  });
  return out;
}

/* ---------------- The poses ---------------- */
/** A value through keys [t, v], eased between each two. */
export function keys(list, t) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (t < list[i][0]) { const [a, x] = list[i - 1], [b, y] = list[i], k = smooth((t - a) / (b - a)); return mix(x, y, k); }
  return list.at(-1)[1];
}
/** Between two poses of the same shape. */
export function blend(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const out = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const u = a[n], v = b[n];
    out[n] = u === undefined ? v : v === undefined ? u : typeof u === 'number' ? mix(u, v, k) : Array.isArray(u) ? u.map((x, i) => mix(x, v[i], k)) : u.to || v.to ? (k < 0.5 ? u : v) : blend(u, v, k);
  }
  return out;
}

/** The run to the ball: how long it takes, s, and where it begins, from the ball. */
export const RUN = 0.74, FROM = [-1.08, -2.35];
const STRIKE = [-0.15, -0.16];
/**
 * Who kicks, `t` s from the strike (before it, negative; -RUN or less, waiting). `ball` where it is, `cue` (-1 to 1) how his run leans:
 * to the right, he comes in wider; `aim` (rad) where the kick goes, to his right positive; `mood` 'joy' or 'grief' and for how long (`since`, s).
 */
export function kickerPose(t, { ball = [0, -11], cue = 0, aim = 0, now = 0, mood = '', since = 0 } = {}) {
  const from = [FROM[0] - 0.55 * cue, FROM[1] + 0.2 * Math.abs(cue)], heading = Math.atan2(STRIKE[1] - from[1], STRIKE[0] - from[0]);
  const s = clamp((t + RUN) / RUN, 0, 1), k = s ** 1.3, after = Math.max(0, t), go = ease(-RUN, -RUN + 0.12, t) * (1 - ease(-0.26, -0.16, t));
  const slide = 0.55 * (1 - Math.exp(-after * 4.5));
  const x = ball[0] + mix(from[0], STRIKE[0], k) + Math.cos(1.35) * slide, y = ball[1] + mix(from[1], STRIKE[1], k) + Math.sin(1.35) * slide;
  const ph = (t + 0.11) / 0.235 * Math.PI, st = Math.cos(ph), sw = Math.sin(ph);
  const run = s2 => { const c = st * s2, v = -sw * s2; return { f: 0.25 + 0.72 * c, k: 0.35 + 0.95 * Math.max(0, v) + 0.2 * Math.max(0, -c), o: 0.03 }; };
  const calm = 0.02 * Math.sin(now * 1.7);
  const wait = { f: 0.02, k: 0.05, o: 0.11 };
  const kickR = { f: keys([[-0.24, -0.35], [-0.12, -0.95], [-0.045, -0.3], [0, 0.42], [0.07, 1.05], [0.17, 1.4], [0.42, 0.45], [0.66, 0.05]], t), k: keys([[-0.24, 0.9], [-0.1, 1.6], [-0.045, 1.25], [0, 0.35], [0.05, 0.08], [0.2, 0.2], [0.42, 0.6], [0.66, 0.08]], t), o: keys([[-0.2, 0.12], [-0.05, 0.3], [0.1, 0.08], [0.25, -0.12], [0.66, 0.08]], t), a: keys([[-0.15, 0.6], [0.02, 0.75], [0.3, 0.2], [0.66, 0]], t) };
  const kickL = { f: keys([[-0.26, 0.5], [-0.12, 0.62], [0, 0.18], [0.18, -0.2], [0.42, -0.1], [0.66, 0.02]], t), k: keys([[-0.26, 0.5], [-0.12, 0.22], [0, 0.35], [0.18, 0.12], [0.42, 0.25], [0.66, 0.05]], t), o: 0.1 };
  const w = ease(-0.27, -0.17, t), legL = blend(blend(wait, run(1), go), kickL, w), legR = blend(blend(wait, run(-1), go), kickR, w);
  let q = {
    x, y, yaw: mix(mix(heading, heading - 0.05, k), 1.38 - aim * 0.5, w), lean: keys([[-RUN, 0.03], [-RUN + 0.15, 0.24], [-0.24, 0.16], [-0.1, -0.1], [0, 0.06], [0.16, 0.2], [0.66, 0.04]], t), roll: keys([[-0.25, 0], [-0.06, 0.2], [0.05, 0.2], [0.4, 0]], t),
    waist: [keys([[-0.2, 0.05], [-0.08, -0.16], [0.08, 0.28], [0.5, 0.05]], t) + calm, keys([[-0.24, 0], [-0.08, -0.45], [0.1, 0.4], [0.6, 0]], t) + 0.25 * st * go, 0],
    head: [keys([[-RUN - 0.2, 0], [-0.4, 0.2], [-0.05, 0.45], [0.1, 0.3], [0.35, -0.1]], t), keys([[-0.1, 0.1], [0.4, 0]], t), 0],
    armL: blend(blend({ f: 0.05, o: 0.16, e: 0.25 }, { f: -0.75 * st, o: 0.2, e: 1.25 }, go), { f: keys([[-0.2, -0.3], [-0.06, 0.2], [0.08, 0.7], [0.5, 0.05]], t), o: keys([[-0.2, 0.7], [-0.05, 1.35], [0.1, 0.9], [0.55, 0.2]], t), e: keys([[-0.2, 0.7], [0, 0.35], [0.5, 0.3]], t) }, w),
    armR: blend(blend({ f: 0.05, o: 0.16, e: 0.25 }, { f: 0.75 * st, o: 0.2, e: 1.25 }, go), { f: keys([[-0.2, 0.5], [0, -0.3], [0.12, -0.75], [0.5, 0.05]], t), o: keys([[-0.2, 0.3], [0, 0.6], [0.5, 0.16]], t), e: 0.45 }, w),
    legL, legR,
  };
  if (mood) {
    const g = smooth((since - 0.05) / 0.35), hop = mood === 'joy' ? Math.max(0, Math.sin(since * 7.5)) : 0;
    const end = mood === 'joy'
      ? { ...q, lean: -0.05, roll: 0, waist: [-0.12, 0.2 * Math.sin(since * 4), 0], head: [-0.2, 0, 0], armL: { f: 2.75, o: -0.42 + 0.1 * Math.sin(since * 9), e: 0.2 }, armR: { f: 2.65 + 0.2 * Math.sin(since * 13), o: -0.35, e: 0.35 }, legL: { f: 0.1 + 0.3 * hop, k: 0.15 + 0.7 * hop, o: 0.12 }, legR: { f: 0.05 + 0.1 * hop, k: 0.15 + 0.4 * hop, o: 0.12 } }
      : { ...q, lean: 0.12, roll: 0, waist: [0.3, 0, 0], head: [0.42, 0, 0], armL: { f: 2.1, o: 0.55, e: 2.25, i: 0.5 }, armR: { f: 2.1, o: 0.55, e: 2.25, i: 0.5 }, legL: { f: 0.1, k: 0.18, o: 0.12 }, legR: { f: 0.04, k: 0.12, o: 0.12 } };
    q = blend(q, end, g); q.hop = hop * 0.34 * g;
  }
  q.z = standing(q.legL, q.legR) * TALL + (q.hop || 0);
  return q;
}

/** Who keeps goal, waiting: low, on his toes, the gloves open in front; `lean` (-1 to 1) his weight to a side (the world's x). */
export function readyPose(now, { lean = 0, tense = 1, still = false } = {}) {
  const b = still ? 0 : Math.sin(now * 5.2), a = 0.66 + 0.05 * b * tense, x = 0.16 * lean;
  const leg = s => ({ f: a + 0.14 * s * lean, k: 2 * a * 0.93 + 0.12 * s * lean, o: 0.26 });
  const legL = leg(-1), legR = leg(1), z = standing(legL, legR) * TALL, g = [0.47 + 0.02 * b, 0.02 * (still ? 0 : Math.sin(now * 2.6))];
  return {
    x, y: KEEPER.y, z, yaw: -Math.PI / 2, lean: 0.34, roll: 0.06 * lean, waist: [0.12, 0, 0], head: [-0.4, 0, 0], legL, legR,
    armL: { to: [x + g[0], KEEPER.y - 0.36, 1.1 + g[1]], pole: [-0.5, 0.9, -0.5] }, armR: { to: [x - g[0], KEEPER.y - 0.36, 1.1 + g[1]], pole: [-0.5, -0.9, -0.5] },
  };
}
/** The dive of `k` (flight.js): what the eye sees is where the ball meets him. `ball` [x, y, z], once it is held. */
export function divePose(k, now, { ball = null } = {}) {
  const [ux, uz] = k.up, side = Math.sign(k.goal?.x || 1) || 1, wide = clamp(Math.abs(k.goal?.x || 0) / 1.5, 0, 1), p = smooth(k.p * 1.2), down = clamp(k.fall / 0.35, 0, 1), low = clamp((1 - (k.goal?.z || 1)) / 0.9, 0, 1);
  const roll = Math.atan2(ux, uz), perp = [-uz, ux], g = k.held ? 0.1 : 0.15;
  const [hx, hz] = k.hands, reachY = KEEPER.y - 0.24;
  // (his left is the world's +x: he faces the shooter)
  const lead = { f: mix(0.7, 0.35, down), k: mix(1.35, 0.9, down), o: 0.18 }, trail = { f: mix(-0.25, 0.2, down), k: mix(0.3, 0.55, down), o: 0.28 }, up = { f: 0.25 + 0.9 * low, k: 0.55 + 1.5 * low, o: 0.2 + 0.25 * low };
  const ready = readyPose(now), legs = s => blend(blend(s > 0 ? ready.legL : ready.legR, up, p), s === side ? lead : trail, p * wide);
  const at = s => { const q = [hx - perp[0] * g * s, reachY, hz - perp[1] * g * s]; return k.held && ball ? [ball[0] - perp[0] * 0.135 * s, ball[1] + 0.02, ball[2] - perp[1] * 0.135 * s] : q; };
  return {
    x: mix(ready.x, k.hips[0], p), y: KEEPER.y, z: Math.max(0.17, mix(ready.z, k.hips[1], p)), yaw: -Math.PI / 2, lean: mix(0.34, 0.1, p), roll, waist: [mix(0.12, 0.05, p), 0, 0.12 * side * wide * p], head: [mix(-0.4, -0.15, p), 0.1 * side * p, 0.15 * side * p * wide],
    legL: legs(1), legR: legs(-1), armL: { to: at(1), pole: [0.55, 0.5, -0.6] }, armR: { to: at(-1), pole: [0.55, -0.5, -0.6] },
  };
}
