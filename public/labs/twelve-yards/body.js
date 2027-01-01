/**
 * Twelve Yards: a footballer's skeleton and his poses (pure: numbers only; scene.js draws him). The body is MakeHuman's (CC0), baked by
 * tools/generators/twelve-yards-players.mjs: a mesh of 25 bones (fifteen, two collarbones, and a half of each big joint) with two people's shapes (`who` 0 and 1) and both roles' clothes.
 *
 * At rest he stands 1.84 m tall on z = 0, facing +x, his left at +y, arms and legs straight down (`PEOPLE[who].bind` takes the mesh there).
 *
 *   skeleton(pose, out)                            the matrices of a pose, column-major
 *   kickerPose(t, …), readyPose(t), divePose(k, t) the poses
 */
import { KEEPER, smooth } from './flight.js';
import { PEOPLE } from './players/body-data.js';

export const BONES = 25;
const B = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, thighL: 7, shinL: 8, thighR: 9, shinR: 10, footL: 11, footR: 12, handL: 13, handR: 14, collarL: 15, collarR: 16, shoulderL: 17, shoulderR: 18, elbowL: 19, elbowR: 20, groinL: 21, groinR: 22, kneeL: 23, kneeR: 24 };
/** The joints that share their turn: [the bone it hangs from, the one that turns, the half between them, the joint]. */
const HALVES = [1, -1].flatMap(s => { const k = s > 0 ? 'L' : 'R'; return [[B['collar' + k], B['arm' + k], B['shoulder' + k], 'shoulder', s], [B['arm' + k], B['fore' + k], B['elbow' + k], 'elbow', s], [B.hips, B['thigh' + k], B['groin' + k], 'hip', s], [B['thigh' + k], B['shin' + k], B['knee' + k], 'knee', s]]; });
/** From the wrist to the middle of the palm, m. */
const PALM = 0.085;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (a, b, x) => smooth((x - a) / (b - a));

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

/** Half of a turn (3 × 3): the same axis, half the angle. */
function half(m) {
  const c = clamp((m[0] + m[4] + m[8] - 1) / 2, -1, 1), a = Math.acos(c); if (a < 1e-4) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  let x = [m[5] - m[7], m[6] - m[2], m[1] - m[3]]; const l = Math.hypot(...x);
  if (l < 1e-3) x = [Math.sqrt(Math.max(0, (m[0] + 1) / 2)), Math.sqrt(Math.max(0, (m[4] + 1) / 2)), Math.sqrt(Math.max(0, (m[8] + 1) / 2))]; else x = x.map(v => v / l);
  const t = a / 2, C = Math.cos(t), S = Math.sin(t), k = 1 - C, [u, v, w] = x;
  return [C + k * u * u, k * u * v + S * w, k * u * w - S * v, k * v * u - S * w, C + k * v * v, k * v * w + S * u, k * w * u + S * v, k * w * v - S * u, C + k * w * w];
}
const across = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
/**
 * How the collarbone goes with an arm that points to `u` (in the chest's frame): down and back a little with the arm hanging, up a third of the way once it rises past the
 * side, forward when it reaches forward.
 */
export function collar(u, s) { const up = Math.acos(clamp(-u[2], -1, 1)), lift = up < 0.75 ? mix(-0.27, 0.02, up / 0.75) : 0.02 + 0.62 * smooth((up - 0.75) / 2.2), on_ = 0.34 * u[0] * Math.sin(up); return by(rz(-on_ * s), rx(lift * s)); }

const mirror = (p, s) => [p[0], p[1] * s, p[2]];
/** How far over the ground the hips are with the legs so and the body leaning: the lower boot, its toe or its heel, is on the grass. */
export const standing = (l, r, lean = 0) => {
  const { thigh, shin } = PEOPLE[0].lengths, a = PEOPLE[0].joints.ankle[2];
  return Math.max(...[l, r].map(q => { const p = lean - q.f + q.k + (q.a ?? clamp(q.f - q.k, -0.5, 0.6)), side = Math.cos(q.o || 0); return thigh * Math.cos(q.f - lean) * side + shin * Math.cos(q.k - q.f + lean) * side + a * Math.cos(p) + Math.max(0.17 * Math.sin(p), -0.07 * Math.sin(p), 0); }));
};

/**
 * A pose: `x`, `y`, `z` the hips (m), `yaw`, `lean` (forward) and `roll` (to his left) of the whole body; `waist` and
 * `head` [lean, turn, tilt]; `armL`, `armR` { f forward, o out, e elbow } or { to: [x, y, z] in the world, pole }; `legL`, `legR`
 * { f forward, o out, k knee, a ankle }; `who` of the two. Writes the matrices into `out`.
 */
export function skeleton(q, out = new Float32Array(BONES * 16)) {
  const { joints: J, lengths: L, bind, rest } = PEOPLE[q.who || 0], SH = s => mirror(J.shoulder, s), EL = s => mirror(J.elbow, s), WR = s => mirror(J.wrist, s), HIP = s => mirror(J.hip, s), KN = s => mirror(J.knee, s), AN = s => mirror(J.ankle, s);
  const root = { r: by(by(rz(q.yaw || 0), ry(q.lean || 0)), rx(-(q.roll || 0))), o: [J.hip[0], 0, J.hip[2]], t: [q.x, q.y, q.z] };
  const w = q.waist || [0, 0, 0], h = q.head || [0, 0, 0], M = [];
  M[B.hips] = root;
  const chest = M[B.chest] = bone(root, J.waist, by(by(rz(w[1] || 0), ry(w[0] || 0)), rx(-(w[2] || 0))));
  M[B.head] = bone(chest, J.neck, by(by(rz(h[1] || 0), ry(h[0] || 0)), rx(-(h[2] || 0))));
  for (const s of [1, -1]) {
    const CO = mirror(J.collar, s), CB = s > 0 ? B.collarL : B.collarR;
    const arm = (s > 0 ? q.armL : q.armR) || { f: 0, o: 0.1, e: 0.2 }, [ua, fa, ha] = s > 0 ? [B.armL, B.foreL, B.handL] : [B.armR, B.foreR, B.handR];
    if (arm.to) {
      // Reaching: the two lengths of the arm between the shoulder and the place, the elbow to the side of `pole`
      const u0 = on(across(chest.r), unit(sub(arm.to, place(chest, SH(s))))); M[CB] = bone(chest, CO, collar(u0, s));
      const S = place(M[CB], SH(s)), a = L.upper, b = L.fore + PALM, d0 = sub(arm.to, S), d = clamp(Math.hypot(...d0), 0.12, a + b - 0.004), u = unit(d0);
      const pole = on(chest.r, arm.pole || [-0.4, 0.6 * s, -0.7]), side = unit(sub(pole, times(u, dot(pole, u)))), c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), n = Math.sqrt(1 - c * c);
      const up = add(times(u, c), times(side, n)), E = add(S, times(up, a)), down = unit(sub(add(S, times(u, d)), E)), hinge = unit(cross(up, down)), y = Math.hypot(...cross(up, down)) < 1e-4 ? unit(cross(up, side)).map(v => -v) : hinge.map(v => -v);
      // (the palm's side stays with the bend: y along the hinge)
      const turn = z => { const Z = times(z, -1), X = unit(cross(y, Z)); return [...X, ...cross(Z, X), ...Z]; };
      M[ua] = { r: turn(up), o: SH(s), t: S }; M[fa] = { r: turn(down), o: EL(s), t: E };
      // The hand: fingers on along the arm (or up a little), the palm to where the ball comes from
      const F = unit(add(down, arm.fingers || [0, 0, 0])), face = arm.palm || [0, -1, 0], N = unit(sub(face, times(F, dot(face, F)))), Y = times(N, -s), Z = times(F, -1);
      M[ha] = { r: [...cross(Y, Z), ...Y, ...Z], o: WR(s), t: place(M[fa], WR(s)) };
    } else {
      const turned = by(rx(arm.o * s), by(ry(-arm.f), rz((arm.t || 0) * s))); M[CB] = bone(chest, CO, collar(on(turned, [0, 0, -1]), s));
      // (the arm points where it was told, whatever the collarbone does; only where it hangs from moves)
      M[ua] = { r: by(chest.r, turned), o: SH(s), t: place(M[CB], SH(s)) };
      M[fa] = bone(M[ua], EL(s), by(rz(-(arm.i || 0) * s), ry(-arm.e)));
      M[ha] = bone(M[fa], WR(s), by(rz((arm.turn || 0.25) * s), rx(-0.08 * s)));
    }
    const leg = (s > 0 ? q.legL : q.legR) || { f: 0, o: 0.05, k: 0 }, [t, k, f] = s > 0 ? [B.thighL, B.shinL, B.footL] : [B.thighR, B.shinR, B.footR];
    M[t] = bone(root, HIP(s), by(rx((leg.o || 0) * s), by(ry(-leg.f), rz((leg.t || 0) * s))));
    M[k] = bone(M[t], KN(s), ry(leg.k));
    M[f] = bone(M[k], AN(s), ry(leg.a ?? clamp(leg.f - leg.k, -0.5, 0.6)));
  }
  // The mesh at rest to the straight pose first, then this one: each bone a turn and a move
  const G = M.map(({ r, o, t }, i) => { const c = bind[i]; return { r: by(r, c), d: add(on(r, c.slice(9)), sub(t, on(r, o))) }; });
  for (const [p, c, h, name, s] of HALVES) { const P = G[p], j = mirror(rest[name], s), r = by(P.r, half(by(across(P.r), G[c].r))), at = add(on(P.r, j), P.d); G[h] = { r, d: sub(at, on(r, j)) }; }
  G.forEach(({ r: R, d }, i) => out.set([R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, d[0], d[1], d[2], 1], i * 16));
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
export const RUN = 1.05, FROM = [-1.15, -2.75];
const STRIKE = [-0.15, -0.16];
/**
 * Who kicks, `t` s from the strike (before it, negative; -RUN or less, waiting). `ball` where it is, `cue` (-1 to 1) how his run leans:
 * to the right, he comes in wider; `aim` (rad) where the kick goes, to his right positive; `mood` 'joy' or 'grief' and for how long (`since`, s).
 */
export function kickerPose(t, { ball = [0, -11], cue = 0, aim = 0, now = 0, mood = '', since = 0 } = {}) {
  const from = [FROM[0] - 0.95 * cue, FROM[1] + 0.2 * Math.abs(cue)], heading = Math.atan2(STRIKE[1] - from[1], STRIKE[0] - from[0]);
  const s = clamp((t + RUN) / RUN, 0, 1), k = s ** 1.55, after = Math.max(0, t), go = ease(-RUN, -RUN + 0.12, t) * (1 - ease(-0.26, -0.16, t));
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
    x, y, yaw: mix(mix(heading, heading - 0.05, k), 1.38 - aim * 0.5, w) - cue * 0.34 * ease(-0.62, -0.16, t) * (1 - ease(0.05, 0.4, t)), lean: keys([[-RUN, 0.03], [-RUN + 0.15, 0.24], [-0.24, 0.16], [-0.1, -0.1], [0, 0.06], [0.16, 0.2], [0.66, 0.04]], t), roll: keys([[-0.25, 0], [-0.06, 0.2], [0.05, 0.2], [0.4, 0]], t),
    waist: [keys([[-0.2, 0.05], [-0.08, -0.16], [0.08, 0.28], [0.5, 0.05]], t) + calm, keys([[-0.24, 0], [-0.08, -0.45], [0.1, 0.4], [0.6, 0]], t) + 0.25 * st * go, 0],
    head: [keys([[-RUN - 0.2, 0], [-0.4, 0.2], [-0.05, 0.45], [0.1, 0.3], [0.35, -0.1]], t), keys([[-0.1, 0.1], [0.4, 0]], t), 0],
    armL: blend(blend({ f: 0.05, o: 0.09, e: 0.3 }, { f: -0.75 * st, o: 0.2, e: 1.25 }, go), { f: keys([[-0.2, -0.3], [-0.06, 0.2], [0.08, 0.7], [0.5, 0.05]], t), o: keys([[-0.2, 0.7], [-0.05, 1.35], [0.1, 0.9], [0.55, 0.2]], t), e: keys([[-0.2, 0.7], [0, 0.35], [0.5, 0.3]], t) }, w),
    armR: blend(blend({ f: 0.05, o: 0.09, e: 0.3 }, { f: 0.75 * st, o: 0.2, e: 1.25 }, go), { f: keys([[-0.2, 0.5], [0, -0.3], [0.12, -0.75], [0.5, 0.05]], t), o: keys([[-0.2, 0.3], [0, 0.6], [0.5, 0.16]], t), e: 0.45 }, w),
    legL, legR,
  };
  if (mood) {
    const g = smooth((since - 0.05) / 0.35), hop = mood === 'joy' ? Math.max(0, Math.sin(since * 7.5)) : 0;
    const end = mood === 'joy'
      ? { ...q, lean: -0.05, roll: 0, waist: [-0.12, 0.2 * Math.sin(since * 4), 0], head: [-0.2, 0, 0], armL: { f: 2.75, o: -0.42 + 0.1 * Math.sin(since * 9), e: 0.2 }, armR: { f: 2.65 + 0.2 * Math.sin(since * 13), o: -0.35, e: 0.35 }, legL: { f: 0.1 + 0.3 * hop, k: 0.15 + 0.7 * hop, o: 0.12 }, legR: { f: 0.05 + 0.1 * hop, k: 0.15 + 0.4 * hop, o: 0.12 } }
      : { ...q, lean: 0.12, roll: 0, waist: [0.3, 0, 0], head: [0.42, 0, 0], armL: { f: 2.45, o: -0.62, e: 2.2, i: 0.12 }, armR: { f: 2.45, o: -0.62, e: 2.2, i: 0.12 }, legL: { f: 0.1, k: 0.18, o: 0.12 }, legR: { f: 0.04, k: 0.12, o: 0.12 } };
    q = blend(q, end, g); q.hop = hop * 0.34 * g;
  }
  q.z = standing(q.legL, q.legR, q.lean) + (q.hop || 0);
  return q;
}

/** Who keeps goal, waiting: low, on his toes, the gloves open in front; `lean` (-1 to 1) his weight to a side (the world's x). */
export function readyPose(now, { lean = 0, x0 = 0, tense = 1, still = false } = {}) {
  const b = still ? 0 : Math.sin(now * 5.2), a = 0.66 + 0.05 * b * tense, x = x0 + 0.12 * lean;
  const leg = s => ({ f: a + 0.2 * s * lean, k: 2 * a * 0.93 + 0.3 * s * lean, o: 0.26 + 0.1 * s * lean });
  const legL = leg(-1), legR = leg(1), z = standing(legL, legR, 0.34), g = [0.47 + 0.02 * b, 0.02 * (still ? 0 : Math.sin(now * 2.6))];
  return {
    x, y: KEEPER.y, z, yaw: -Math.PI / 2, lean: 0.34, roll: 0.13 * lean, waist: [0.12, 0, 0], head: [-0.4, 0, 0], legL, legR,
    armL: { to: [x + g[0], KEEPER.y - 0.36, 1.1 + g[1]], pole: [-0.5, 0.9, -0.5] }, armR: { to: [x - g[0], KEEPER.y - 0.36, 1.1 + g[1]], pole: [-0.5, -0.9, -0.5] },
  };
}
/** The dive of `k` (flight.js): what the eye sees is where the ball meets him. `ball` [x, y, z], once it is held. */
export function divePose(k, now, { ball = null, lean = 0 } = {}) {
  const far = (k.goal?.x || 0) - k.x0, [ux, uz] = k.up, side = Math.sign(far) || 1, wide = clamp(Math.abs(far) / 1.5, 0, 1), p = smooth(k.p * 1.2), down = clamp(k.fall / 0.35, 0, 1), low = clamp((1 - (k.goal?.z || 1)) / 0.9, 0, 1);
  const roll = Math.atan2(ux, uz), perp = [-uz, ux], g = k.held ? 0.1 : 0.15;
  const [hx, hz] = k.hands, reachY = KEEPER.y - 0.24;
  // (his left is the world's +x: he faces the shooter)
  const lead = { f: mix(0.7, 0.35, down), k: mix(1.35, 0.9, down), o: 0.18 }, trail = { f: mix(-0.25, 0.2, down), k: mix(0.3, 0.55, down), o: 0.28 }, up = { f: 0.25 + 0.9 * low, k: 0.55 + 1.5 * low, o: 0.2 + 0.25 * low };
  const ready = readyPose(now, { x0: k.x0, lean }), legs = s => blend(blend(s > 0 ? ready.legL : ready.legR, up, p), s === side ? lead : trail, p * wide);
  // (his gloves leave from where he had them, apart, and come together as he throws himself)
  const gone = smooth(k.since / 0.2), from = s => (s > 0 ? ready.armL : ready.armR).to;
  const at = s => { const q = [hx - perp[0] * g * s, reachY, hz - perp[1] * g * s].map((v, i) => mix(from(s)[i], v, gone)); return k.held && ball ? [ball[0] - perp[0] * 0.135 * s, ball[1] + 0.02, ball[2] - perp[1] * 0.135 * s] : q; };
  return {
    x: mix(ready.x, k.hips[0], p), y: KEEPER.y, z: Math.max(0.17, mix(ready.z, k.hips[1], p)), yaw: -Math.PI / 2, lean: mix(0.34, 0.1, p), roll, waist: [mix(0.12, 0.05, p), 0, 0.12 * side * wide * p], head: [mix(-0.4, -0.15, p), 0.1 * side * p, 0.15 * side * p * wide],
    legL: legs(1), legR: legs(-1), armL: { to: at(1), pole: [mix(-0.5, 0.55, gone), mix(0.9, 0.5, gone), -0.6] }, armR: { to: at(-1), pole: [mix(-0.5, 0.55, gone), mix(-0.9, -0.5, gone), -0.6] },
  };
}
