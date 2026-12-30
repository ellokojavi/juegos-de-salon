/**
 * Drift's people in the realistic light (lab `drift-realism`; the owner, 2026-12-28: «la gente se ve poco realista …
 * saltan al mismo tiempo y parecen hechos de segmentos o poliedros bastante rústicos»), in place of props3d.js's boxes.
 * Loaded with realism.js, so nothing of it reaches a phone without the flag. How a crowd stays cheap:
 *
 * - One body, drawn many times (instancing): every person near is one entry of a list, and the whole crowd is two
 *   draws, however many they are; a box person was a draw each.
 * - It bends in the vertex shader: eleven bones, each vertex knowing its own and how near its joint it is, so an elbow
 *   or a knee bends round, not broken. The poses are worked out here, one person at a time (`act`), and are only angles.
 * - Its detail is painted by formula from where a point is on the body at rest: the face, the hair, sleeves, stripes,
 *   a belt, soles. No pictures, and what is far pays for none of it.
 * - Three bodies, by how far a person is (`NEAR`, `FAR`): the last has a tenth of the first's triangles. Each point of a
 *   body is worked out once, however many triangles meet at it (an index).
 * - Hats, hair, a flag, a camera are parts of the same body that a person without them folds to nothing.
 *
 *   body(level) → { data, index, count }  the mesh, 0 the finest, 2 the simplest: x y z nx ny nz (floats), bone, bend, paint, part (bytes)
 *   dress(v, ph, style) → person       who they are, from a fan's variant and phase: clothes, build, temper
 *   act(person, seen, dt)              moves their pose toward what they do now
 *   folk(R) → { see, set, draw, cast, free }  the crowd on the screen; null without WebGL 2
 */
import { compile } from './gl3d.js';
import { PRECISION, NOISE, SKY, SHADED } from './realism.js';
import { fanPose, PHOTO, BANNER } from './scenery.js';

/** Within NEAR m of the camera a person is the finest body, within FAR the middle one; over REACH (a grandstand's: STAND_REACH) nobody is drawn. */
export const NEAR = 11, FAR = 34, REACH = 120, STAND_REACH = 170;
/** The most drawn at once. */
export const MOST = 640;

export const BONE = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, thighL: 7, shinL: 8, thighR: 9, shinR: 10 };
const PAINT = { skin: 0, top: 1, legs: 2, shoe: 3, hair: 4, hat: 5, dark: 6, flag: 7, face: 8, arm: 9, pole: 10 };
/** Parts only some have: hair or a hat (one of 1 to 5), a thing in the hand or at the eyes (6 to 8). */
export const PART = { all: 0, short: 1, long: 2, cap: 3, brim: 4, beanie: 5, flag: 6, camera: 7, phone: 8 };
/** The joints at rest, m: a person 1.77 m tall facing +x, arms down. */
export const JOINT = { shoulder: [0, 0.182, 1.4], elbow: 1.13, hip: [0, 0.088, 0.9], knee: 0.49, neck: 1.5, waist: 1.02 };

/* ---------------- The body ---------------- */
/** The mesh of one person: 0 near, 1, 2 far; `gear`, what else it may wear or hold (pit-people.js). */
export function body(level = 0, gear = null) {
  const fine = level === 0, bare = level === 2, V = [], put = (p, n, bone, bend, paint, part) => V.push([p, n, bone, bend, paint, part]);
  /**
   * A tube through `rings` [x, y, z, rx, ry], `n` round, closed at both ends, smooth all over: each point's normal
   * from its neighbours. `bone(z, point)` → [bone, bend]; bend 0…1 is how much of the joint's turn it takes.
   */
  const tube = (rings, n, bone, paint, part = 0, pull = null) => {
    const at = (i, k) => {
      const [x, y, z, rx, ry] = rings[i], a = k / n * Math.PI * 2, p = [x + Math.cos(a) * rx, y + Math.sin(a) * ry, z];
      return pull ? pull(p) : p;
    };
    const G = rings.map((_, i) => Array.from({ length: n }, (_, k) => at(i, k)));
    const N = G.map((ring, i) => ring.map((p, k) => {
      const u = G[Math.min(i + 1, G.length - 1)][k], d = G[Math.max(i - 1, 0)][k], l = ring[(k + 1) % n], r = ring[(k + n - 1) % n];
      const a = l.map((v, j) => v - r[j]), b = u.map((v, j) => v - d[j]);
      let c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const m = Math.hypot(...c); c = m > 1e-9 ? c.map(v => v / m) : [0, 0, i ? 1 : -1];
      return c;
    }));
    const up = Math.sign(rings.at(-1)[2] - rings[0][2]) || 1;
    const v = (i, k) => { const p = G[i][k % n], q = N[i][k % n]; put(p, up > 0 ? q : q.map(x => -x), ...bone(p[2], p), paint, part); };
    const tri = (a, b, c) => { for (const q of up > 0 ? [a, b, c] : [a, c, b]) v(...q); };
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { tri([i, k], [i, k + 1], [i + 1, k + 1]); tri([i, k], [i + 1, k + 1], [i + 1, k]); }
    for (const [i, s] of [[0, -up], [rings.length - 1, up]]) {
      const c = pull ? pull(rings[i].slice(0, 3)) : rings[i].slice(0, 3), b = bone(c[2], c);
      for (let k = 0; k < n; k++) { const [e, f] = s > 0 ? [k, k + 1] : [k + 1, k]; put(c, [0, 0, s], ...b, paint, part); put(G[i][e % n], [0, 0, s], ...bone(c[2], c), paint, part); put(G[i][f % n], [0, 0, s], ...bone(c[2], c), paint, part); }
    }
  };
  const thin = a => (fine ? a : bare && a.length > 6 ? [a[0], a[a.length >> 1], a.at(-1)] : a.length > 6 ? [a[0], a[a.length >> 2], a[a.length * 3 >> 2], a.at(-1)] : [a[0], a[a.length >> 1], a.at(-1)]);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const S = fine ? 12 : bare ? 5 : 6, L = fine ? 8 : bare ? 3 : 4, H = fine ? 14 : bare ? 5 : 7;

  // The trunk: hips, a waist, the chest, shoulders that slope to the neck; it bends at the waist
  const trunk = z => [BONE.chest, smooth(JOINT.waist - 0.1, JOINT.waist + 0.12, z)];
  tube(thin([[0, 0, 0.8, 0.07, 0.1], [0, 0, 0.84, 0.105, 0.155], [0, 0, 0.92, 0.112, 0.166]]), S, trunk, PAINT.legs);
  tube(thin([[0, 0, 0.9, 0.118, 0.17], [0, 0, 0.98, 0.112, 0.16], [0.005, 0, 1.08, 0.108, 0.155], [0.01, 0, 1.2, 0.12, 0.172], [0.008, 0, 1.31, 0.122, 0.182], [0, 0, 1.38, 0.1, 0.192], [-0.002, 0, 1.425, 0.082, 0.165], [-0.004, 0, 1.455, 0.068, 0.105], [-0.004, 0, 1.478, 0.06, 0.066]]), S, trunk, PAINT.top);
  tube([[-0.006, 0, 1.44, 0.05, 0.05], [0.002, 0, 1.5, 0.047, 0.046], [0.008, 0, 1.55, 0.048, 0.046]], L, z => (z > 1.5 ? [BONE.head, 1] : [BONE.chest, 1]), PAINT.skin);
  // The head: a chin, the jaw, cheeks, temples, a crown longer at the back; the nose and the ears
  const head = () => [BONE.head, 1];
  tube(thin([[0.045, 0, 1.512, 0.022, 0.02], [0.03, 0, 1.524, 0.052, 0.04], [0.018, 0, 1.55, 0.072, 0.056], [0.008, 0, 1.59, 0.086, 0.067], [0.002, 0, 1.64, 0.094, 0.074], [-0.004, 0, 1.69, 0.096, 0.077], [-0.01, 0, 1.73, 0.084, 0.069], [-0.014, 0, 1.76, 0.056, 0.047], [-0.015, 0, 1.772, 0.02, 0.018]]), H, head, PAINT.face);
  if (fine) {
    tube([[0.096, 0, 1.6, 0.012, 0.016], [0.098, 0, 1.608, 0.02, 0.017], [0.094, 0, 1.63, 0.012, 0.01], [0.09, 0, 1.655, 0.005, 0.006]], 5, head, PAINT.skin);
    for (const y of [-0.076, 0.076]) tube([[0, y, 1.6, 0.008, 0.006], [-0.004, y * 1.06, 1.62, 0.016, 0.009], [-0.006, y * 1.08, 1.645, 0.019, 0.01], [-0.004, y * 1.02, 1.662, 0.01, 0.006]], 5, head, PAINT.skin);
  }
  // The arms: a shoulder, down to the wrist, and a hand with its thumb; the legs, and shoes
  for (const s of [1, -1]) {
    const y = JOINT.shoulder[1] * s, [arm, fore] = s > 0 ? [BONE.armL, BONE.foreL] : [BONE.armR, BONE.foreR], bend = z => [z > JOINT.elbow + 0.06 ? arm : fore, 1 - smooth(JOINT.elbow - 0.06, JOINT.elbow + 0.06, z)];
    tube(thin([[0, y * 0.88, 1.446, 0.026, 0.026], [0, y * 0.95, 1.43, 0.05, 0.046], [0, y, 1.395, 0.058, 0.052], [0, y * 1.03, 1.33, 0.05, 0.045], [0, y * 1.04, 1.22, 0.044, 0.04], [0, y * 1.05, 1.16, 0.041, 0.037], [0, y * 1.05, 1.13, 0.04, 0.036], [0.002, y * 1.05, 1.09, 0.04, 0.036], [0.004, y * 1.05, 1.0, 0.037, 0.033], [0.006, y * 1.05, 0.9, 0.027, 0.024]]), L, bend, PAINT.arm);
    const palm = () => [fore, 1];
    tube(thin([[0.006, y * 1.05, 0.905, 0.024, 0.02], [0.01, y * 1.05, 0.87, 0.034, 0.018], [0.013, y * 1.05, 0.83, 0.036, 0.016], [0.013, y * 1.05, 0.785, 0.03, 0.012], [0.012, y * 1.05, 0.765, 0.014, 0.008]]), L, palm, PAINT.skin);
    if (fine) tube([[0.036, y * 1.04, 0.872, 0.01, 0.01], [0.052, y * 1.02, 0.845, 0.011, 0.01], [0.056, y * 1.01, 0.815, 0.007, 0.007]], 5, palm, PAINT.skin);
    const h = JOINT.hip[1] * s, [thigh, shin] = s > 0 ? [BONE.thighL, BONE.shinL] : [BONE.thighR, BONE.shinR], knee = z => [z > JOINT.knee + 0.08 ? thigh : shin, 1 - smooth(JOINT.knee - 0.08, JOINT.knee + 0.08, z)];
    tube(thin([[0, h * 0.95, 0.93, 0.07, 0.06], [0, h, 0.86, 0.09, 0.08], [0.004, h, 0.74, 0.083, 0.074], [0.006, h, 0.6, 0.066, 0.06], [0.006, h, 0.53, 0.059, 0.055], [0.006, h, 0.49, 0.057, 0.053], [0, h, 0.45, 0.055, 0.052], [-0.008, h, 0.34, 0.058, 0.053], [-0.008, h, 0.2, 0.045, 0.042], [-0.006, h, 0.07, 0.04, 0.038]]), L, knee, PAINT.legs);
    const foot = () => [shin, 1];
    tube(thin([[0.045, h * 1.05, 0, 0.128, 0.046], [0.045, h * 1.05, 0.03, 0.132, 0.049], [0.03, h * 1.05, 0.06, 0.112, 0.045], [0.004, h * 1.03, 0.088, 0.072, 0.042], [-0.008, h, 0.12, 0.048, 0.042]]), L, foot, PAINT.shoe);
  }
  // Hair and hats: shells a little off the skull, sunk into it over the face
  const shell = (part, paint, top, low, out, front, back = low) => {
    const rings = [[-0.012, 0, 1.6, 0.09, 0.074], [-0.01, 0, 1.64, 0.096, 0.077], [-0.01, 0, 1.69, 0.099, 0.08], [-0.013, 0, 1.73, 0.089, 0.073], [-0.016, 0, 1.765, 0.062, 0.052], [-0.016, 0, 1.782, 0.022, 0.02]].map(([x, y, z, a, b]) => [x, y, low + (z - 1.6) / 0.182 * (top - low), a * out, b * out]);
    // (over the brow it starts at `front`; below, the shell hides inside the head)
    tube(thin(rings), fine ? 12 : H, head, paint, part, ([x, y, z]) => {
      const face = x > 0.02 && z < front, nape = x < -0.02 ? (1 - smooth(-0.09, -0.02, x)) * (back - low) * (1 - smooth(low, low + 0.08, z)) : 0;
      return face ? [x * 0.6, y * 0.75, z] : [x, y, z + nape];
    });
  };
  shell(PART.short, PAINT.hair, 1.79, 1.61, 1.05, 1.715, 1.57);
  shell(PART.long, PAINT.hair, 1.792, 1.6, 1.1, 1.72, 1.6);
  tube(thin([[-0.05, 0, 1.36, 0.03, 0.075], [-0.058, 0, 1.42, 0.042, 0.092], [-0.05, 0, 1.52, 0.05, 0.092], [-0.04, 0, 1.62, 0.066, 0.086], [-0.03, 0, 1.68, 0.066, 0.08]]), L, head, PAINT.hair, PART.long);
  for (const [part, top, low, out] of [[PART.cap, 1.805, 1.675, 1.1], [PART.brim, 1.835, 1.68, 1.12], [PART.beanie, 1.845, 1.645, 1.12]]) {
    shell(part, PAINT.hat, top, low, out, 0);
    // (under a hat, hair at the nape and the sides)
    if (fine) shell(part, PAINT.hair, 1.76, 1.6, 1.03, 1.72, 1.57);
  }
  const disc = (part, x, z, rx, ry, drop) => tube([[x, 0, z - 0.006, rx * 0.96, ry * 0.96], [x, 0, z, rx, ry], [x, 0, z + 0.008, rx * 0.96, ry * 0.96]], H, head, PAINT.hat, part, ([a, b, c]) => [a, b, c - drop * Math.max(0, Math.hypot(a, b) - 0.08)]);
  disc(PART.cap, 0.09, 1.688, 0.095, 0.074, 0.15);
  disc(PART.brim, -0.01, 1.69, 0.185, 0.17, 0.12);
  if (fine) tube([[-0.014, 0, 1.835, 0.012, 0.012], [-0.014, 0, 1.853, 0.026, 0.026], [-0.014, 0, 1.878, 0.014, 0.014]], 6, head, PAINT.hat, PART.beanie);
  // In the left hand, a flag on its stick; at the eyes, a camera or a phone
  const hand = () => [BONE.foreL, 1], hy = JOINT.shoulder[1] * 1.05;
  tube([[0.02, hy, 0.9, 0.006, 0.006], [0.02, hy, 0.8, 0.006, 0.006], [0.02, hy, 0.12, 0.005, 0.005]], 4, hand, PAINT.pole, PART.flag);
  const W = fine ? 6 : 2;
  for (let i = 0; i < W; i++) for (const side of [1, -1]) {
    const x0 = 0.02 - 0.46 * i / W, x1 = 0.02 - 0.46 * (i + 1) / W, q = [[x0, hy, 0.14], [x1, hy, 0.14], [x1, hy, 0.44], [x0, hy, 0.44]];
    for (const j of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) put(q[j], [0, side, 0], ...hand(), PAINT.flag, PART.flag);
  }
  const box = (x, z, hx, hy_, hz, part, paint = PAINT.dark) => {
    const c = [-1, 1];
    for (const axis of [0, 1, 2]) for (const s of c) {
      const u = (axis + 1) % 3, w = (axis + 2) % 3, H = [hx, hy_, hz], P = (a, b) => { const p = [x, 0, z]; p[axis] += s * H[axis]; p[u] += a * H[u]; p[w] += b * H[w]; return p; }, n = [0, 0, 0]; n[axis] = s;
      const q = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)];
      for (const j of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) put(q[j], n, BONE.head, 1, paint, part);
    }
  };
  box(0.15, 1.65, 0.026, 0.056, 0.036, PART.camera);
  // (the lens, along the look)
  if (fine) tube([[0.18, 0, 1.62, 0.001, 0.001], [0.2, 0, 1.622, 0.03, 0.026], [0.2, 0, 1.676, 0.03, 0.026], [0.18, 0, 1.678, 0.001, 0.001]], L, head, PAINT.dark, PART.camera);
  box(0.24, 1.66, 0.005, 0.075, 0.038, PART.phone);

  if (typeof gear === 'function') gear({ put, tube, fine, bare });

  // Each point once, and the triangles by its number
  const seen = new Map(), own = [], index = new Uint16Array(V.length);
  V.forEach((v, i) => { const k = v.map(q => (Array.isArray(q) ? q.map(x => x.toFixed(4)).join() : (+q).toFixed(3))).join('|'); let n = seen.get(k); if (n === undefined) { n = own.length; own.push(v); seen.set(k, n); } index[i] = n; });
  const data = new ArrayBuffer(own.length * 28), f = new Float32Array(data), b = new Uint8Array(data);
  own.forEach(([p, n, bone, bend, paint, part], i) => { f.set(p, i * 7); f.set(n, i * 7 + 3); b.set([bone, Math.round(bend * 255), paint, part], i * 28 + 24); });
  return { data, index, count: V.length, points: own.length };
}

/* ---------------- Who they are ---------------- */
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
/** A person's own dice: the same number for the same person and question. */
export const roll = (seed, k) => { let h = Math.imul(Math.floor(seed * 65536) ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const QUIET = ['#e9e7e1', '#2b3142', '#6d7480', '#8a6f57', '#3f5a4b', '#a9b4c2', '#1f2026', '#7b3b3b'];
const TROUSERS = ['#2f3e5c', '#3c4f73', '#27272d', '#5b5348', '#8a7c63', '#454a55', '#6b7a94', '#1f2a3d'];
const HAIR = ['#1d1611', '#2f2118', '#4a3020', '#6e4a2c', '#a57b45', '#c9a566', '#8d8a86', '#15130f'], SKIN = ['#f0c8a8', '#e3b08a', '#c98f66', '#a56f4a', '#7f5236', '#5f3c28'];
/** How a person behaves when nothing excites them, and what they do most when it does. */
export const TEMPER = ['jumps', 'waves', 'claps', 'pumps', 'calm'];

/** Who fan `v` (0…31) with phase `ph` is, in clothes of `style` (scenery.js `crowd`); `at` a grandstand's place: they sit. */
export function dress(v, ph = 0, style = {}, { stand = false } = {}) {
  const seed = (v * 0.618034 + ph * 0.7548777 + 0.137) % 1, r = k => roll(seed, k), pick = (a, k) => a[Math.floor(r(k) * a.length) % a.length];
  const pose = stand ? 0 : fanPose(v), child = !stand && pose !== PHOTO && pose !== 2 && r(1) < 0.1;
  const bare = r(2) < 0.45, hatted = r(3) < 0.42, hat = PART[style.hat] || PART.cap;
  const shirts = style.shirts || QUIET;
  return {
    seed, stand, tall: child ? 0.66 + r(4) * 0.12 : 0.93 + r(4) * 0.14, wide: (child ? 1.08 : 0.9) + r(5) * 0.26,
    head: hatted ? hat : r(6) < 0.38 ? PART.long : r(6) < 0.94 ? PART.short : 0,
    hold: pose === 2 ? PART.flag : pose === PHOTO ? (v % 2 ? PART.camera : PART.phone) : 0,
    // (sleeves and trousers end somewhere: m over the ground at rest; the pattern of the top)
    sleeve: bare ? 1.2 + r(7) * 0.06 : 0.905, hem: r(8) < 0.28 ? 0.5 + r(9) * 0.08 : 0.08, print: Math.floor(r(10) * 6),
    top: hex(r(11) < 0.7 ? pick(shirts, 12) : pick(QUIET, 12)), legs: hex(pick(TROUSERS, 13)), skin: hex(pick(SKIN, 14)), hair: hex(pick(HAIR, 15)), hat: hex(pick(style.hats || QUIET, 16)),
    temper: pose === 2 ? 'waves' : TEMPER[Math.floor(r(17) ** 1.15 * TEMPER.length)], energy: 0.35 + 0.65 * r(18), tempo: 0.82 + 0.4 * r(19),
    leap: 0.1 + 0.26 * r(20), rest: 0.12 + 0.9 * r(21), idle: Math.floor(r(22) * 4), off: r(23) * 40,
    // The pose now: both arms (forward, out, elbow), the hips and the knees, the lean, the head's turn and nod, the trunk's turn, and off the ground
    now: new Float32Array(13), joy: 0, fresh: true,
  };
}

/* ---------------- What they do ---------------- */
/** The pose's places: `now[AT.x]`. */
export const AT = { lf: 0, lo: 1, le: 2, rf: 3, ro: 4, re: 5, hip: 6, knee: 7, lean: 8, turn: 9, nod: 10, twist: 11, up: 12 };
/** One leap: a crouch, the air (its time is what its height takes), the landing, and a breath of their own before the next. `t` s → { hip, up } */
export function leap(p, t) {
  const air = Math.sqrt(8 * p.leap / 9.8), down = 0.17, land = 0.2, whole = down + air + land + p.rest;
  const n = Math.floor(t / whole), u = t - n * whole;
  if (u < down) return { n, hip: 0.55 * Math.sin(u / down * Math.PI * 0.5), up: 0 };
  if (u < down + air) { const k = (u - down) / air; return { n, hip: 0.55 * Math.max(0, 1 - k * 5) + 0.18 * k * k, up: 4 * p.leap * k * (1 - k) }; }
  if (u < down + air + land) return { n, hip: 0.18 + 0.32 * Math.sin((u - down - air) / land * Math.PI) - 0.18 * (u - down - air) / land, up: 0 };
  return { n, hip: 0, up: 0 };
}
/**
 * Moves person `p` on by `dt` s. `seen`: `t` the time, s; `to` where the car is from the way they face, rad, and `d` how
 * far, m; `hype` how lifted their crowd is, 0…1; `duck`, the car just hit the barrier before them; `still`, reduced
 * motion: they stand and look. Each has a temper, a tempo and a height of their own, and each leap is their own choice.
 */
export function act(p, { t, to = 0, d = 999, hype = 0, duck = false, still = false }, dt = 1 / 60) {
  const T = t * p.tempo + p.off, W = new Array(13).fill(0), near = Math.max(0, Math.min(1, (95 - d) / 25)), wild = Math.max(0, Math.min(1, (46 - d) / 26)), heat = Math.min(1, wild * (0.5 + 0.5 * p.energy) + hype * 0.5);
  const wave = (f, o = 0) => Math.sin(T * f + p.seed * 40 + o), set = (arm, f, o, e) => { const i = arm === 'l' ? 0 : 3; W[i] = f; W[i + 1] = o; W[i + 2] = e; };
  // Arms at rest: down, folded, loose, or one hand holding the other
  if (p.idle === 1) { set('l', 0.62, -0.72, 1.5); set('r', 0.5, -0.76, 1.62); } else if (p.idle === 2) { set('l', 0.1, 0.2, 0.32); set('r', -0.05, 0.14, 0.55); } else if (p.idle === 3) { set('l', 0.22, -0.34, 0.8); set('r', 0.22, -0.34, 0.8); } else { set('l', 0.06, 0.09, 0.18); set('r', 0.02, 0.09, 0.2); }
  W[AT.hip] = 0.03; W[AT.lean] = 0.03;
  let flying = 0;
  if (!still) { W[AT.lean] += 0.02 * wave(0.9); W[AT.twist] = 0.1 * wave(0.35) * (1 - near); W[AT.lo] += 0.03 * wave(0.8); W[AT.ro] += 0.03 * wave(0.7, 2); }
  // The car in sight: the head on it, the trunk half way, never further than a neck goes
  const side = Math.max(-2, Math.min(2, to)), about = Math.max(-0.75, Math.min(0.75, side * 0.5)) * near;
  W[AT.twist] += about; W[AT.turn] = Math.max(-1.1, Math.min(1.1, side - about)) * near + (still ? 0 : 0.55 * wave(0.45, 1) * (1 - near)); W[AT.nod] = 0.05 * near + (still ? 0 : 0.04 * wave(1.3));
  if (!still && near > 0.15 && heat < 0.22 && (p.temper === 'claps' || p.temper === 'jumps' || p.idle === 3)) {
    // Clapping: the forearms up in front, the hands meeting on their own beat
    const c = Math.max(0, wave(11 + 3 * p.energy)); set('l', 0.6, -0.1 - 0.2 * c, 1.5); set('r', 0.6, -0.1 - 0.2 * c, 1.5);
  }
  if (!still && heat >= 0.22) {
    const k = p.temper, b = wave(5.5 + 2.5 * p.energy);
    if (k === 'waves') { set('r', 2.55 + 0.12 * b, 0.35 + 0.38 * b, 0.35 + 0.25 * b); if (heat > 0.7) set('l', 2.4, 0.4 - 0.3 * b, 0.4); }
    else if (k === 'claps') { const c = Math.max(0, wave(14)); set('l', 2.3, -0.1 - 0.26 * c, 0.8); set('r', 2.3, -0.1 - 0.26 * c, 0.8); }
    else if (k === 'pumps') { const c = 0.5 + 0.5 * b; set('r', 1.7 + 0.9 * c, 0.15, 1.7 - 1.3 * c); set('l', 0.7, 0.1, 1.9); W[AT.lean] += 0.1 * c; }
    else if (k === 'jumps') { set('l', 2.6 + 0.15 * b, 0.4 + 0.12 * wave(4), 0.3); set('r', 2.7 - 0.15 * b, 0.38 + 0.12 * wave(4, 2), 0.28); }
    else { const c = Math.max(0, wave(9)); set('l', 0.7, -0.1 - 0.2 * c, 1.5); set('r', 0.7, -0.1 - 0.2 * c, 1.5); }
    // Who leaps, and when: a jumper most times, the rest now and then, more as it gets hotter; nobody twice the same
    const j = leap(p, T), odds = (k === 'jumps' ? 0.95 : k === 'calm' ? 0.05 : 0.38) * heat * (p.stand ? 0.6 : 1);
    if (roll(p.seed, 100 + (j.n & 1023)) < odds) { W[AT.hip] = Math.max(W[AT.hip], j.hip); flying = j.up * (0.7 + 0.5 * hype); } else W[AT.hip] += 0.07 + 0.07 * wave(4.5);
  }
  // A thing in the hands: the flag up and swung, the camera held to the eyes with both
  if (p.hold === PART.flag) { const b = still ? 0 : wave(3 + 3 * heat); set('l', 2.75, 0.18 + (0.12 + 0.3 * heat) * b, 0.12); W[AT.lo] = Math.max(-0.15, W[AT.lo]); }
  if (p.hold === PART.camera || p.hold === PART.phone) { set('l', 1.12, -0.22, 1.66); set('r', 1.12, -0.22, 1.66); if (p.hold === PART.phone) { W[AT.lf] = W[AT.rf] = 1.2; W[AT.le] = W[AT.re] = 1.4; } W[AT.twist] = Math.max(-1.1, Math.min(1.1, side)) * near; W[AT.turn] = W[AT.nod] = 0; W[AT.hip] = 0.05; flying = 0; W[AT.lean] = 0.04; }
  // In a grandstand they sit until it gets hot, each at their own point
  if (p.stand && !duck && (still || heat < 0.18 + 0.4 * p.rest)) { W[AT.hip] = 1.5; W[AT.knee] = 1.5; W[AT.lean] = 0.06; flying = 0; if (heat < 0.22 && W[AT.lf] < 0.3) { set('l', 0.55, 0.02, 0.7); set('r', 0.55, 0.02, 0.7); } } else W[AT.knee] = 2 * W[AT.hip];
  if (duck) { W[AT.hip] = 0.95; W[AT.knee] = 1.9; W[AT.lean] = 0.55; set('l', 2.5, -0.05, 2.1); set('r', 2.5, -0.05, 2.1); W[AT.nod] = 0.5; flying = 0; }
  return settle(p, W, flying, duck ? 0.15 : Math.min(1, 0.25 * near + heat), dt);
}
/** Limbs have weight: `p` eases to the pose `W` (AT) and to its `joy`, the legs and a leap (`flying`, m) at once. */
export function settle(p, W, flying, joy, dt) {
  const N = p.now, ease = p.fresh ? 1 : 1 - Math.exp(-dt * 13), quick = p.fresh ? 1 : 1 - Math.exp(-dt * 30);
  for (let i = 0; i < 12; i++) N[i] += (W[i] - N[i]) * (i === AT.hip || i === AT.knee ? quick : ease);
  N[AT.up] = flying; p.joy += (joy - p.joy) * ease; p.fresh = false;
  return N;
}

/* ---------------- On the screen ---------------- */
const HEAD_VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec4 aKind;
attribute vec4 iAt; attribute vec4 iWho; attribute vec4 iL; attribute vec4 iR; attribute vec4 iTurn; attribute vec4 iTop; attribute vec4 iLegs; attribute vec4 iSkin; attribute vec4 iHair; attribute vec4 iHat;
uniform mat4 uVP;
vec3 P; vec3 N;
void ry(vec3 o, float a) { float c = cos(a), s = sin(a); vec3 p = P - o; P = o + vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); N = vec3(c * N.x - s * N.z, N.y, s * N.x + c * N.z); }
void rx(vec3 o, float a) { float c = cos(a), s = sin(a); vec3 p = P - o; P = o + vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); N = vec3(N.x, c * N.y - s * N.z, s * N.y + c * N.z); }
void rz(vec3 o, float a) { float c = cos(a), s = sin(a); vec3 p = P - o; P = o + vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); N = vec3(c * N.x - s * N.y, s * N.x + c * N.y, N.z); }
/** The body bent: limbs from their ends in, then the trunk, then the hips down as the legs fold, the feet on the ground. */
void bend() {
  P = aPos; N = aNor;
  float bone = floor(aKind.x * 255.0 + 0.5), k = aKind.y;
  float part = floor(aKind.w * 255.0 + 0.5), hold = floor(iWho.w / 16.0), hat = iWho.w - hold * 16.0;
  // Stouter or slighter: the trunk and the limbs, not the head
  if (bone < 1.5) P.xy *= iWho.y;
  float s = (bone < 4.5 && bone > 2.5) || (bone > 6.5 && bone < 8.5) ? 1.0 : -1.0;
  if (bone > 2.5 && bone < 6.5) {
    vec4 a = s > 0.0 ? iL : iR; vec3 o = vec3(0.0, ${JOINT.shoulder[1]} * s, ${JOINT.shoulder[2]});
    // (a forearm that turns in, across the body: hands that meet, folded arms)
    vec3 e = vec3(0.0, o.y, ${JOINT.elbow});
    ry(e, a.z * k); rz(e, min(a.y, 0.0) * 1.7 * s * k);
    // (out, then forward: an arm raised in front goes up by the ear)
    rx(o, max(a.y, -0.12) * s); ry(o, a.x);
    P.y += ${JOINT.shoulder[1]} * s * (iWho.y - 1.0);
  }
  if (bone > 6.5) {
    vec3 o = vec3(0.0, ${JOINT.hip[1]} * s, ${JOINT.hip[2]});
    ry(vec3(0.0, o.y, ${JOINT.knee}), -iR.w * k); rx(o, 0.045 * s); ry(o, iL.w);
  } else {
    if (bone > 1.5 && bone < 2.5 && k > 0.5) { ry(vec3(0.0, 0.0, 1.54), -iTurn.z); rz(vec3(0.0), iTurn.y); }
    float w = bone < 1.5 ? k : 1.0;
    ry(vec3(0.0, 0.0, ${JOINT.waist}), -iTurn.x * w); rz(vec3(0.0), iTurn.w * w);
  }
  P.z -= 0.41 * (1.0 - cos(iL.w)) + 0.41 * (1.0 - cos(iR.w - iL.w));
  P *= iWho.x;
  // (what this person does not wear or hold folds to nothing)
  if (part > 0.5 && abs(part - hat) > 0.5 && abs(part - hold) > 0.5) P = vec3(0.0, 0.0, 0.3);
  float c = cos(iAt.w), q = sin(iAt.w);
  P = iAt.xyz + vec3(c * P.x - q * P.y, q * P.x + c * P.y, P.z); N = vec3(c * N.x - q * N.y, q * N.x + c * N.y, N.z);
}`;
const drawVs = () => `${HEAD_VS}
uniform vec3 uEye; uniform vec2 uFog; uniform mat4 uShadeM; uniform mat4 uCarM; uniform vec3 uShadeTo;
varying float vFog; varying vec3 vNor; varying vec3 vW; varying vec3 vShade; varying vec3 vCarShade; varying vec3 vRest; varying vec4 vTop; varying vec4 vLegs; varying vec3 vSkin; varying vec3 vHair; varying vec4 vKind; varying float vJoy;
void main() {
  vJoy = iHat.a;
  bend();
  vNor = N; vW = P; vRest = aPos;
  float paint = floor(aKind.z * 255.0 + 0.5);
  vTop = iTop; vLegs = iLegs; vSkin = iSkin.rgb; vHair = paint > 4.5 && paint < 5.5 ? iHat.rgb : iHair.rgb;
  vKind = vec4(paint, iWho.z, iSkin.a * 2.0, iHair.a * 255.0);
  vFog = clamp((distance(P, uEye) - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
  float slant = 1.0 - max(dot(N, uShadeTo), 0.0);
  vShade = (uShadeM * vec4(P + N * (0.05 + 0.12 * slant), 1.0)).xyz; vCarShade = (uCarM * vec4(P, 1.0)).xyz;
  gl_Position = uVP * vec4(P, 1.0);
}`;
/** `gear`: the paints and the suit of the pits' people (pit-people.js), in a program of their own. */
const drawFs = (gear = null) => `${PRECISION}
uniform vec3 uSun; uniform vec3 uEye; uniform vec3 uSky; uniform vec3 uGround; uniform float uClear;
varying float vFog; varying vec3 vNor; varying vec3 vW; varying vec3 vRest; varying vec4 vTop; varying vec4 vLegs; varying vec3 vSkin; varying vec3 vHair; varying vec4 vKind; varying float vJoy;
${NOISE}${SKY}${SHADED}
float spot(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; return 1.0 - smoothstep(0.7, 1.15, length(q)); }
void main() {
  vec3 n = normalize(vNor), p = vRest, to = uEye - vW; float far = length(to), fine = 1.0 - smoothstep(14.0, 34.0, far), paint = floor(vKind.x + 0.5), seed = vKind.y;
  vec3 V = to / far, c = vSkin; float gloss = 0.12, cloth = 0.0, soft = 0.0;
  if (!gl_FrontFacing) n = -n;
  if (paint > 0.5 && paint < 1.5 || paint > 8.5 && paint < 9.5) {
    // The top: a sleeve that ends, a hem and a collar, and one of six ways: plain, striped, a band, a zip, two colours, a number's patch
    float arm = step(8.5, paint), way = floor(vTop.a * 255.0 + 0.5);
    c = vTop.rgb; cloth = 1.0; gloss = 0.0;
    vec3 other = mix(vec3(0.95), vec3(0.12, 0.13, 0.17), step(0.55, dot(c, vec3(0.35, 0.5, 0.15))));
    if (way > 0.5 && way < 1.5) c = mix(c, other, step(0.5, fract(p.z * 14.0)));
    else if (way > 1.5 && way < 2.5) c = mix(c, other, step(1.17, p.z) * step(p.z, 1.27));
    else if (way > 2.5 && way < 3.5) c = mix(c, c * 0.45, (1.0 - arm) * step(abs(p.y), 0.008) * step(0.0, p.x));
    else if (way > 3.5 && way < 4.5) c = mix(c, other, step(1.3, p.z));
    else if (way > 4.5) c = mix(c, other, (1.0 - arm) * step(0.0, p.x) * spot(p.yz, vec2(0.0, 1.24), vec2(0.07, 0.06)));
    c *= 1.0 - 0.25 * (1.0 - arm) * (step(1.455, p.z) + step(p.z, 0.925));
    float bare = arm * (1.0 - smoothstep(vKind.z - 0.004, vKind.z + 0.004, p.z));
    c *= 1.0 - 0.3 * arm * (1.0 - smoothstep(0.0, 0.014, abs(p.z - vKind.z - 0.012)));
    c = mix(c, vSkin, bare); cloth *= 1.0 - bare; soft = bare;
  } else if (paint > 1.5 && paint < 2.5) {
    // Trousers to the ankle or shorts to the knee, the skin and a sock under them; a belt, a seam down the side
    c = vLegs.rgb * (0.93 + 0.14 * noise(p.yz * 90.0) * fine); cloth = 1.0; gloss = 0.0;
    c = mix(c, vec3(0.1, 0.08, 0.07), smoothstep(0.888, 0.892, p.z) * step(p.z, 0.925));
    c *= 1.0 - 0.18 * fine * (1.0 - smoothstep(0.0, 0.006, abs(p.x))) * step(0.12, abs(p.y));
    float bare = 1.0 - smoothstep(vLegs.a - 0.004, vLegs.a + 0.004, p.z);
    c = mix(c, mix(vSkin, vec3(0.92), step(p.z, 0.16)), bare); cloth *= 1.0 - bare; soft = bare;
  } else if (paint > 2.5 && paint < 3.5) { c = mix(mix(vec3(0.93), vec3(0.1, 0.1, 0.12), step(0.45, fract(seed * 7.0))), vec3(0.95), step(p.z, 0.022)); gloss = 0.2; }
  else if (paint > 3.5 && paint < 4.5) { c = vHair * (0.75 + 0.5 * noise(vec2(atan(p.y, p.x) * 26.0, p.z * 14.0))); gloss = 0.35; }
  else if (paint > 4.5 && paint < 5.5) { c = vHair * (1.0 - 0.2 * step(abs(p.z - 1.69), 0.012)); cloth = 0.6; gloss = 0.0; }
  else if (paint > 5.5 && paint < 6.5) { c = vec3(0.06, 0.06, 0.075); gloss = 0.9; }
  else if (paint > 6.5 && paint < 7.5) { c = mix(vTop.rgb, vec3(0.96), step(0.33, fract((p.z - 0.14) / 0.3)) * step(fract((p.z - 0.14) / 0.3), 0.66)); gloss = 0.0; }
  ${gear ? gear.PAINTS : ''}else if (paint > 9.5) { c = vec3(0.85); }
  else {
    soft = 1.0;
    if (paint > 7.5 && paint < 8.5 && p.x > 0.02) {
      // The face, drawn on the front of the head: brows, eyes, the shade of the lids, cheeks, lips; a beard on some
      vec2 f = vec2(abs(p.y), p.z);
      float beard = step(0.72, fract(seed * 13.0)) * step(1.5, vKind.w) * (1.0 - step(2.5, vKind.w)) * smoothstep(1.6, 1.575, p.z) + step(0.8, fract(seed * 13.0)) * step(2.5, vKind.w) * smoothstep(1.6, 1.575, p.z);
      c = mix(c, vHair * 1.1, beard * 0.75);
      c = mix(c, c * vec3(1.04, 0.8, 0.76), 0.5 * spot(f, vec2(0.042, 1.6), vec2(0.022, 0.018)));
      c *= 1.0 - 0.28 * spot(f, vec2(0.03, 1.652), vec2(0.024, 0.014));
      c = mix(c, vHair * 0.8, 0.85 * spot(f, vec2(0.032, 1.672), vec2(0.02, 0.0052)));
      c = mix(c, vec3(0.95), spot(f, vec2(0.031, 1.648), vec2(0.0135, 0.0068)));
      c = mix(c, vec3(0.1, 0.07, 0.05), spot(f, vec2(0.031, 1.648), vec2(0.0062, 0.0066)));
      // (the mouth: a line that curves up as they enjoy it, then open, with its teeth)
      vec2 m = vec2(f.x, f.y - f.x * f.x * (4.0 + 16.0 * vJoy)); float wide = 0.024 + 0.01 * vJoy, gape = 0.013 * smoothstep(0.45, 0.95, vJoy);
      c = mix(c, vec3(0.62, 0.27, 0.25), 0.8 * spot(m, vec2(0.0, 1.562 - gape * 0.5), vec2(wide, 0.0062 + gape)));
      c = mix(c, vec3(0.25, 0.05, 0.06), step(0.002, gape) * spot(m, vec2(0.0, 1.561 - gape * 0.5), vec2(wide * 0.8, gape)));
      c = mix(c, vec3(0.95), step(0.004, gape) * spot(m, vec2(0.0, 1.5635 + gape * 0.1), vec2(wide * 0.7, gape * 0.38)));
    }
  }
${gear ? gear.SUIT : ''}
  // Cloth folds where it hangs and bends: the light tilted, no shape added
  if (cloth > 0.0 && fine > 0.0) n = normalize(n + (vec3(noise(p.yz * 21.0 + seed * 50.0), noise(p.xz * 19.0 + seed * 30.0 + 7.0), noise(p.xy * 23.0 + p.z * 9.0)) - 0.5) * 0.55 * cloth * fine);
  // Where little sky reaches: under the chin, the arms, between the legs, at the feet
  float dim = 1.0 - 0.4 * smoothstep(1.53, 1.47, p.z) * smoothstep(1.42, 1.47, p.z) * step(paint, 0.5) - 0.3 * smoothstep(0.075, 0.0, abs(p.y)) * smoothstep(0.86, 0.8, p.z) * step(1.5, paint) * step(paint, 2.5);
  float s = uShadows > 0.0 ? sunlight() : 1.0, lee = 0.66 + 0.34 * s, d = dot(n, uSun);
  // (skin lets light through: its shade is warm and begins later)
  float sun = max(mix(d, (d + 0.35) / 1.35, soft), 0.0) * s;
  vec3 lit = c * (mix(uGround, uSky, n.z * 0.5 + 0.5) * lee * dim + (vec3(0.62) + vec3(0.12, 0.0, -0.05) * soft * (1.0 - max(d, 0.0))) * sun);
  lit += uSunCol * pow(max(dot(n, normalize(uSunDir + V)), 0.0), 24.0) * gloss * s * 0.6 + uSky * pow(1.0 - max(dot(n, V), 0.0), 3.0) * 0.16 * lee * c;
  lit *= vec3(1.0) + (uSunCol - 0.6) * 0.22;
  if (vFog > 0.0) {
    float g = max(dot(normalize(-V.xy), normalize(uSunDir.xy)), 0.0);
    lit = mix(lit, skyOf(normalize(vec3(-V.xy, max(-V.z, 0.02)))), max((1.0 - exp(-vFog * (0.7 + 0.8 * g))) * uClear, vFog * vFog));
  }
  gl_FragColor = vec4(lit, 1.0);
}`;
const castVs = () => `${HEAD_VS}\nvoid main() { bend(); gl_Position = uVP * vec4(P, 1.0); }`;
const CAST_FS = 'precision mediump float; void main() { gl_FragColor = vec4(1.0); }';

/** A person's entry in the list: 20 floats and 20 bytes. */
const ENTRY = 100, FLOATS = ['iAt', 'iWho', 'iL', 'iR', 'iTurn'], BYTES = ['iTop', 'iLegs', 'iSkin', 'iHair', 'iHat'];
/** The crowd drawn by `R` (realism.js): `set(list)` who is there and how, `draw()` on the picture, `cast(vp)` on the shadows'. Null where a phone has no instancing. `pits` (pit-people.js), the pits' people too: bodies and a program of their own. */
export function folk(R, pits = null) {
  const gl = R.gl;
  if (typeof gl.drawArraysInstanced !== 'function') return null;
  // (a phone that does not build the pits' program keeps the old people there: `pits` says so)
  let geared = null;
  if (pits) { try { geared = compile(gl, drawVs(), drawFs(pits)); } catch (_) { pits = null; } }
  const show = compile(gl, drawVs(), drawFs()), shade = compile(gl, castVs(), CAST_FS), bodies = [0, 1, 2, ...(pits ? [3, 4, 5] : [])].map(level => { const m = body(level % 3, level > 2 ? pits.gear : null), b = gl.createBuffer(), e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW); return { b, e, count: m.count }; });
  const list = gl.createBuffer(), data = new ArrayBuffer(ENTRY * MOST), f = new Float32Array(data), u = new Uint8Array(data);
  gl.bindBuffer(gl.ARRAY_BUFFER, list); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  // (how many of the list are drawn with each body, near first; the pits' people come after everybody, `team` of them)
  let many = [0, 0, 0], all = 0, crew = [0, 0, 0], team = 0;
  function write(i, { p, x, y, z, h }) {
    const N = p.now, o = i * ENTRY / 4, b = i * ENTRY + 80;
    f.set([x, y, z + N[AT.up], h, p.tall, p.wide, p.seed, p.head + 16 * p.hold, N[0], N[1], N[2], N[AT.hip], N[3], N[4], N[5], N[AT.knee], N[AT.lean], N[AT.turn], N[AT.nod], N[AT.twist]], o);
    u.set([...p.top, p.print, ...p.legs, p.hem * 255, ...p.skin, p.sleeve * 127.5, ...p.hair, p.head, ...p.hat, p.joy * 255], b);
  }
  function pass(P, simplest, set, first = 0, counts = many, start = 0, total = all) {
    gl.useProgram(P.p); set(P.u);
    for (let i = 0; i < 16; i++) gl.disableVertexAttribArray(i);
    const run = (body, from, n) => {
      if (n <= 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, body.b);
      for (const [k, size, type, norm, at] of [['aPos', 3, gl.FLOAT, false, 0], ['aNor', 3, gl.FLOAT, false, 12], ['aKind', 4, gl.UNSIGNED_BYTE, true, 24]]) if (P.a[k] >= 0) { gl.enableVertexAttribArray(P.a[k]); gl.vertexAttribPointer(P.a[k], size, type, norm, 28, at); gl.vertexAttribDivisor(P.a[k], 0); }
      gl.bindBuffer(gl.ARRAY_BUFFER, list);
      FLOATS.forEach((k, i) => { if (P.a[k] >= 0) { gl.enableVertexAttribArray(P.a[k]); gl.vertexAttribPointer(P.a[k], 4, gl.FLOAT, false, ENTRY, from * ENTRY + i * 16); gl.vertexAttribDivisor(P.a[k], 1); } });
      BYTES.forEach((k, i) => { if (P.a[k] >= 0) { gl.enableVertexAttribArray(P.a[k]); gl.vertexAttribPointer(P.a[k], 4, gl.UNSIGNED_BYTE, true, ENTRY, from * ENTRY + 80 + i * 4); gl.vertexAttribDivisor(P.a[k], 1); } });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, body.e);
      gl.drawElementsInstanced(gl.TRIANGLES, body.count, gl.UNSIGNED_SHORT, 0, n);
    };
    if (simplest) run(bodies[first + 2], start, total); else counts.reduce((from, n, k) => { run(bodies[first + k], from, n); return from + n; }, start);
    for (let i = 0; i < 16; i++) { gl.vertexAttribDivisor(i, 0); gl.disableVertexAttribArray(i); }
  }
  const api = {
    /**
     * Everybody of `world` (scene3d.js buildWorld) near the camera, moved on by `dt` and set: the fans `crowd` (cheer.js)
     * says are there, the grandstands' (`seats`), and the two who hold each banner.
     */
    see(world, crowd, { eye, ca, sa, x, y, t, dt, still, plain, crew: others = [] }) {
      const out = [], all = (list, reach, stand) => {
        for (const f of list) {
          const dx = f.x - eye[0], dy = f.y - eye[1], d = Math.hypot(dx, dy);
          if (d > reach || (d > 20 && (dx * ca + dy * sa) / d < 0) || (!stand && !f.holds && !crowd.shown(f))) continue;
          const p = f.who ||= Object.assign(dress(f.v, f.ph, world.S.crowd, { stand }), f.holds ? { hold: 0, temper: 'waves' } : {}), a = Math.atan2(y - f.y, x - f.x) - f.h;
          act(p, { t, to: Math.atan2(Math.sin(a), Math.cos(a)), d: Math.hypot(x - f.x, y - f.y), hype: f.crowd?.hype || 0, duck: f.crowd?.duck > 0, still }, dt);
          out.push({ p, x: f.x, y: f.y, z: f.z, h: f.h, d });
        }
      };
      world.holders ||= world.banners.flatMap((b, i) => [-1, 1].map(s => { const a = -0.34, l = s * (BANNER.len / 2 - 0.12), c = Math.cos(b.h), q = Math.sin(b.h); return { x: b.x + c * a - q * l, y: b.y + q * a + c * l, z: b.z, h: b.h, v: (i * 5 + s + 9) & 31, ph: i + s * 0.4, holds: true }; }));
      all(world.fans, REACH, false); all(world.seats, STAND_REACH, true); all(world.holders, REACH, false);
      api.set(out, plain, others);
    },
    /** `people`: [{ p (dress), x, y, z, h, d (m from the camera) }], who are drawn from now on, each with the body its distance asks; `plain`, nobody with the finest; `others`, the pits' people, the same way. */
    set(people, plain = false, others = []) {
      const band = (q, close = NEAR) => (q.d < close && !plain ? 0 : q.d < FAR ? 1 : 2), T = pits ? others.sort((a, b) => a.d - b.d) : [], L = people.sort((a, b) => a.d - b.d).slice(0, MOST - T.length);
      many = [0, 0, 0]; all = L.length;
      L.forEach((q, i) => { write(i, q); many[band(q)]++; });
      crew = [0, 0, 0]; team = T.length;
      T.forEach((q, i) => { write(all + i, q); crew[band(q, pits.CLOSE)]++; });
      if (all + team) { gl.bindBuffer(gl.ARRAY_BUFFER, list); gl.bufferSubData(gl.ARRAY_BUFFER, 0, u.subarray(0, (all + team) * ENTRY)); }
    },
    draw() {
      // (nobody gives light: the draw before may have been a lamp's, whose blending marks what it draws as glowing, realism.js `draw`)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      if (all) pass(show, false, set => R.tell(set)); if (team) pass(geared, false, set => R.tell(set), 3, crew, all, team);
      R.forget();
    },
    cast(m) { const light = set => gl.uniformMatrix4fv(set.uVP, false, m); if (all) pass(shade, true, light); if (team) pass(shade, true, light, 3, crew, all, team); },
    pits: !!pits,
    get count() { return { many, all, ...(pits ? { crew, team } : {}) }; },
    free() { for (const b of [list, ...bodies.flatMap(q => [q.b, q.e])]) gl.deleteBuffer(b); },
  };
  return api;
}
