/**
 * Twelve Yards: a footballer's skeleton and his poses (pure: numbers only; scene.js draws him). The body is MakeHuman's (CC0), baked by
 * tools/generators/twelve-yards-players.mjs: a mesh of 31 bones (fifteen, two collarbones, a half of each big joint, and each hand's fingers and thumb) with two people's shapes (`who` 0 and 1) and both roles' clothes.
 *
 * At rest he stands 1.84 m tall on z = 0, facing +x, his left at +y, arms and legs straight down (`PEOPLE[who].bind` takes the mesh there).
 *
 *   skeleton(pose, out)                            the matrices of a pose, column-major
 *   kickerPose(t, …)                               a person's own kick, recorded (moves.js)
 *   readyPose(t), divePose(k, t)                   the goalkeeper, made here: nobody recorded one
 */
import { KEEPER, BALL, smooth } from './flight.js';
import { move } from './moves.js';
import { PEOPLE } from './players/body-data.js';
import { clamp, mix, rx, ry, rz, by, on, across, add, sub, dot, times, cross, unit, quat, turn, between } from './turns.js';

export const BONES = 31;
const B = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, thighL: 7, shinL: 8, thighR: 9, shinR: 10, footL: 11, footR: 12, handL: 13, handR: 14, collarL: 15, collarR: 16, shoulderL: 17, shoulderR: 18, elbowL: 19, elbowR: 20, groinL: 21, groinR: 22, kneeL: 23, kneeR: 24, fingersL: 25, fingersR: 26, tipsL: 27, tipsR: 28, thumbL: 29, thumbR: 30 };
/** The joints that share their turn: [the bone it hangs from, the one that turns, the half between them, the joint]. */
const HALVES = [1, -1].flatMap(s => { const k = s > 0 ? 'L' : 'R'; return [[B['collar' + k], B['arm' + k], B['shoulder' + k], 'shoulder', s], [B['arm' + k], B['fore' + k], B['elbow' + k], 'elbow', s], [B.hips, B['thigh' + k], B['groin' + k], 'hip', s], [B['thigh' + k], B['shin' + k], B['knee' + k], 'knee', s]]; });
/** From the wrist to the middle of the palm, m. */
const PALM = 0.085;

const ease = (a, b, x) => smooth((x - a) / (b - a));

/* ---------------- The skeleton ---------------- */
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

/** A turn by an angle round an axis. */
const round = (axis, a) => { const h = Math.sin(a / 2); return turn([axis[0] * h, axis[1] * h, axis[2] * h, Math.cos(a / 2)]); };
/** The frame of two directions square to each other. */
const frame = (f, n) => [...f, ...n, ...cross(f, n)];
/** Each person's hands as body-data.js has the left one; the right one is its mirror. `centre` from the wrist. */
const HANDS = PEOPLE.map(({ hand, joints }) => [1, -1].map(s => { const axis = a => [a[0] * s, a[1], a[2] * s]; return { knuckles: mirror(hand.knuckles, s), middle: mirror(hand.middle, s), thumb: mirror(hand.thumb, s), palm: mirror(hand.palm, s), centre: mirror(sub(hand.centre, joints.wrist), s), axis: axis(hand.axis), thumbAxis: axis(hand.thumbAxis) }; }));
const handOf = (who, s) => HANDS[who][s > 0 ? 0 : 1];
/** How a hand hangs from its arm when nothing says otherwise. */
const EASY = [1, -1].map(s => quat(by(rz(0.25 * s), rx(-0.08 * s))));
const rootOf = q => (q.turned ? turn(q.turned) : by(by(rz(q.yaw || 0), ry(q.lean || 0)), rx(-(q.roll || 0))));
const bentOf = w => (w.length > 3 ? turn(w) : by(by(rz(w[1] || 0), ry(w[0] || 0)), rx(-(w[2] || 0))));
const limbOf = (l, s) => (l.q ? turn(l.q) : by(rx((l.o || 0) * s), by(ry(-l.f), rz((l.t || 0) * s))));
/**
 * A pose: `x`, `y`, `z` the hips (m), `yaw`, `lean` (forward) and `roll` (to his left) of the whole body; `waist` and
 * `head` [lean, turn, tilt]; `armL`, `armR` { f forward, o out, e elbow } or { to: [x, y, z] in the world, pole, face: { F, N, w } the way its fingers go and its palm looks }, and `grip`, how closed the hand is; `legL`, `legR`
 * { f forward, o out, k knee, a ankle }; `who` of the two. Any of those turns may come as a quaternion instead (`turned` for the whole body, a `waist` or a `head` of four
 * numbers, `q` in an arm or a leg): what a person's recorded movement brings (moves.js). Writes the matrices into `out`.
 */
function bonesOf(q) {
  const { joints: J, lengths: L } = PEOPLE[q.who || 0], SH = s => mirror(J.shoulder, s), EL = s => mirror(J.elbow, s), WR = s => mirror(J.wrist, s), HIP = s => mirror(J.hip, s), KN = s => mirror(J.knee, s), AN = s => mirror(J.ankle, s);
  const root = { r: rootOf(q), o: [J.hip[0], 0, J.hip[2]], t: [q.x, q.y, q.z] };
  const w = q.waist || [0, 0, 0], h = q.head || [0, 0, 0], M = [];
  M[B.hips] = root;
  const chest = M[B.chest] = bone(root, J.waist, bentOf(w));
  M[B.head] = bone(chest, J.neck, bentOf(h));
  for (const s of [1, -1]) {
    const CO = mirror(J.collar, s), CB = s > 0 ? B.collarL : B.collarR;
    const arm = (s > 0 ? q.armL : q.armR) || { f: 0, o: 0.1, e: 0.2 }, [ua, fa, ha] = s > 0 ? [B.armL, B.foreL, B.handL] : [B.armR, B.foreR, B.handR];
    if (arm.to) {
      // Reaching: the two lengths of the arm between the shoulder and the place, the elbow to the side of `pole`
      const u0 = on(across(chest.r), unit(sub(arm.to, place(chest, SH(s))))); M[CB] = bone(chest, CO, collar(u0, s));
      const S = place(M[CB], SH(s)), a = L.upper, pole = on(chest.r, arm.pole || [-0.4, 0.6 * s, -0.7]);
      const reach = (to, b) => {
        const d0 = sub(to, S), d = clamp(Math.hypot(...d0), 0.12, a + b - 0.004), u = unit(d0), side = unit(sub(pole, times(u, dot(pole, u)))), c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), n = Math.sqrt(1 - c * c);
        const up = add(times(u, c), times(side, n)), E = add(S, times(up, a)); return { up, E, down: unit(sub(add(S, times(u, d)), E)), side };
      };
      // The hand: fingers on along the arm, the palm to where the ball comes from; or, on a ball (`face`), the palm flat on it and the fingers the way they go round
      const H = handOf(q.who || 0, s), flat = across(frame([0, 0, -1], H.palm)), looks = (F, face) => by(frame(F, unit(sub(face, times(F, dot(face, F))))), flat);
      let g = reach(arm.to, L.fore + PALM), turned = looks(g.down, [0, -1, 0]);
      // (`w` of the way from one to the other; then the arm goes to where that leaves the wrist)
      if (arm.face) { const { F, N, w } = arm.face; turned = looks(unit(g.down.map((v, i) => mix(v, F[i], w))), [0, -1, 0].map((v, i) => mix(v, N[i], w))); g = reach(sub(arm.to, on(turned, times(H.centre, mix(PALM / Math.hypot(...H.centre), 1, arm.face.w)))), L.fore); }
      const { up, E, down, side } = g, hinge = unit(cross(up, down)), y = Math.hypot(...cross(up, down)) < 1e-4 ? unit(cross(up, side)).map(v => -v) : hinge.map(v => -v);
      // (the palm's side stays with the bend: y along the hinge)
      const along = z => { const Z = times(z, -1), X = unit(cross(y, Z)); return [...X, ...cross(Z, X), ...Z]; };
      M[ua] = { r: along(up), o: SH(s), t: S }; M[fa] = { r: along(down), o: EL(s), t: E };
      M[ha] = { r: turned, o: WR(s), t: place(M[fa], WR(s)) };
    } else {
      const turned = limbOf(arm, s); M[CB] = bone(chest, CO, collar(on(turned, [0, 0, -1]), s));
      // (the arm points where it was told, whatever the collarbone does; only where it hangs from moves)
      M[ua] = { r: by(chest.r, turned), o: SH(s), t: place(M[CB], SH(s)) };
      M[fa] = bone(M[ua], EL(s), by(rz(-(arm.i || 0) * s), ry(-arm.e)));
      M[ha] = bone(M[fa], WR(s), turn(arm.h || EASY[s > 0 ? 0 : 1]));
    }
    // The fingers, folded by `grip` (rad at the knuckles; 0.25 is a hand at ease, over 1 a fist): the four together, and the thumb toward them
    const K = handOf(q.who || 0, s), grip = arm.grip ?? 0.25, [fi, ti, th] = s > 0 ? [B.fingersL, B.tipsL, B.thumbL] : [B.fingersR, B.tipsR, B.thumbR];
    M[fi] = bone(M[ha], K.knuckles, round(K.axis, grip)); M[ti] = bone(M[fi], K.middle, round(K.axis, arm.tips ?? grip * 1.25)); M[th] = bone(M[ha], K.thumb, round(K.thumbAxis, (arm.thumb ?? grip * 0.5)));
    const leg = (s > 0 ? q.legL : q.legR) || { f: 0, o: 0.05, k: 0 }, [t, k, f] = s > 0 ? [B.thighL, B.shinL, B.footL] : [B.thighR, B.shinR, B.footR];
    M[t] = bone(root, HIP(s), limbOf(leg, s));
    M[k] = bone(M[t], KN(s), ry(leg.k));
    M[f] = bone(M[k], AN(s), ry(leg.a ?? clamp(leg.f - leg.k, -0.5, 0.6)));
  }
  return M;
}
/** The two ends of each sole and the instep of each foot, in the world: how a pose stands. */
export function joints(q) {
  const M = bonesOf(q), J = PEOPLE[q.who || 0].joints, foot = (s, x, z) => place(M[s > 0 ? B.footL : B.footR], [J.ankle[0] + x, J.ankle[1] * s, z]), at = (b, j, s = 1) => place(M[b], mirror(J[j], s));
  return { toes: [foot(1, 0.17, 0), foot(-1, 0.17, 0)], heels: [foot(1, -0.07, 0), foot(-1, -0.07, 0)], insteps: [foot(1, 0.1, 0.07), foot(-1, 0.1, 0.07)], hips: [at(B.hips, 'hip'), at(B.hips, 'hip', -1)], knees: [at(B.shinL, 'knee'), at(B.shinR, 'knee', -1)], ankles: [at(B.footL, 'ankle'), at(B.footR, 'ankle', -1)], shoulders: [at(B.armL, 'shoulder'), at(B.armR, 'shoulder', -1)], elbows: [at(B.foreL, 'elbow'), at(B.foreR, 'elbow', -1)], wrists: [at(B.handL, 'wrist'), at(B.handR, 'wrist', -1)], neck: at(B.head, 'neck') };
}
/** How high the lowest point of the boots is. */
export const soles = q => { const j = joints(q); return Math.min(...[...j.toes, ...j.heels].map(p => p[2])); };
export function skeleton(q, out = new Float32Array(BONES * 16)) {
  const { bind, rest } = PEOPLE[q.who || 0], M = bonesOf(q);
  // The mesh at rest to the straight pose first, then this one: each bone a turn and a move
  const G = M.map(({ r, o, t }, i) => { const c = bind[i] || bind[i % 2 ? B.handL : B.handR]; return { r: by(r, c), d: add(on(r, c.slice(9)), sub(t, on(r, o))) }; });
  for (const [p, c, h, name, s] of HALVES) { const P = G[p], j = mirror(rest[name], s), r = by(P.r, half(by(across(P.r), G[c].r))), at = add(on(P.r, j), P.d); G[h] = { r, d: sub(at, on(r, j)) }; }
  G.forEach(({ r: R, d }, i) => out.set([R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, d[0], d[1], d[2], 1], i * 16));
  return out;
}

/* ---------------- The poses ---------------- */
/** Between two poses, of the same shape or not: if either has a turn as a quaternion, both go as quaternions. */
export function blend(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const out = {}, mixed = (u, v, k_) => u.map((x, i) => mix(x, v[i], k_)), num = (u, v) => mix(u ?? v, v ?? u, k);
  for (const n of ['x', 'y', 'z']) if (a[n] !== undefined || b[n] !== undefined) out[n] = num(a[n], b[n]);
  if (a.turned || b.turned) out.turned = between(quat(rootOf(a)), quat(rootOf(b)), k); else for (const n of ['yaw', 'lean', 'roll']) out[n] = num(a[n] || 0, b[n] || 0);
  for (const n of ['waist', 'head']) { const u = a[n] || [0, 0, 0], v = b[n] || [0, 0, 0]; out[n] = u.length > 3 || v.length > 3 ? between(quat(bentOf(u)), quat(bentOf(v)), k) : u.map((x, i) => mix(x, v[i], k)); }
  for (const n of ['armL', 'armR', 'legL', 'legR']) out[n] = limb(a[n] || {}, b[n] || {}, k, n.endsWith('L') ? 1 : -1);
  if (a.who !== undefined) out.who = a.who;
  if (a.ball && b.ball) out.ball = mixed(a.ball, b.ball, k); else if (b.ball) out.ball = b.ball;
  return out;
}
/** Between two arms or two legs. One that reaches for a place and one that does not have nothing in between: the nearer one (`freed` turns the first into the second). */
function limb(u, v, k, s) {
  if (u.to || v.to) { if (!(u.to && v.to)) return k < 0.5 ? u : v; const o = { ...v, to: u.to.map((x, i) => mix(x, v.to[i], k)) }; if (u.pole || v.pole) o.pole = (u.pole || v.pole).map((x, i) => mix(x, (v.pole || u.pole)[i], k)); if (u.face && v.face) o.face = { w: mix(u.face.w, v.face.w, k), F: u.face.F.map((x, i) => mix(x, v.face.F[i], k)), N: u.face.N.map((x, i) => mix(x, v.face.N[i], k)) }; o.grip = mix(u.grip ?? 0.25, v.grip ?? 0.25, k); for (const n of ['tips', 'thumb']) delete o[n]; return o; }
  const out = {}; if (u.q || v.q) out.q = between(quat(limbOf({ f: 0, ...u }, s)), quat(limbOf({ f: 0, ...v }, s)), k);
  if (u.h || v.h) out.h = between(u.h || EASY[s > 0 ? 0 : 1], v.h || EASY[s > 0 ? 0 : 1], k);
  const plain = (l, n) => l[n] ?? (n === 'a' ? clamp((l.f || 0) - (l.k || 0), -0.5, 0.6) : n === 'grip' ? 0.25 : n === 'tips' ? (l.grip ?? 0.25) * 1.25 : n === 'thumb' ? (l.grip ?? 0.25) * 0.5 : 0);
  for (const n of new Set([...Object.keys(u), ...Object.keys(v)])) if (n !== 'q' && n !== 'h' && !(out.q && 'fot'.includes(n))) out[n] = mix(plain(u, n), plain(v, n), k);
  return out;
}

/** A leg that reaches: from the hip of a pose to an ankle in the world, the foot flat on the grass if it can. */
export function legTo(q, ankle, s) {
  const { joints: J, lengths: { thigh: a, shin: b } } = PEOPLE[q.who || 0], R = rootOf(q), hip = add(on(R, [0, J.hip[1] * s, 0]), [q.x, q.y, q.z]), d = on(across(R), sub(ankle, hip)), l = clamp(Math.hypot(...d), 0.3, a + b - 0.004);
  const out = Math.hypot(d[1], d[2]), f = Math.atan2(d[0], out) + Math.acos(clamp((a * a + l * l - b * b) / (2 * a * l), -1, 1)), k = Math.PI - Math.acos(clamp((a * a + b * b - l * l) / (2 * a * b), -1, 1));
  return { f, k, o: Math.atan2(d[1], -d[2]) * s, a: clamp(f - k - Math.asin(clamp(-R[2], -1, 1)), -0.8, 1) };
}

/** How high an ankle is with the foot flat on the grass. */
export const SOLE = PEOPLE[0].joints.ankle[2];
/** Goes down on both knees, `k` of the way (from standing, 0, to there, 1): the thighs `back` rad from upright, his weight over his heels, the shins on the grass. */
export function kneels(q, k, back) {
  const { thigh } = PEOPLE[0].lengths, th = mix(0.05, back, k), bend = mix(0.1, back + Math.PI / 2 - 0.04, k), high = thigh * Math.cos(th) + 0.09, stood = q.z; q.z = mix(stood, high, k);
  // (in between, the knees go down and forward as the feet stay behind)
  const leg = s => { const on = legTo(q, [-0.5 * k, 0.13 * s, SOLE + 0.02 * k], s), low = { f: th + (q.lean || 0), k: bend, o: 0.1, a: 1.42 }; return limb({ ...on, a: on.a }, low, smooth((k - 0.35) / 0.65), s); };
  q.legL = leg(1); q.legR = leg(-1); return laid(q);
}
/** A pose turned to face a way. */
export function faced(q, yaw) { const o = { ...q }; if (q.turned) o.turned = quat(by(rz(yaw), by(turn(q.turned), rx(-(q.bank || 0))))); else o.yaw = (q.yaw || 0) + yaw; delete o.bank; return o; }

/* ---------------- Who kicks ---------------- */
/** The run to the ball: how long it takes from standing, s. */
export const RUN = 1.5;
const KICKS = ['kick-a', 'kick-b', 'kick-c'];
/** How far round the ball each of them waits, rad, besides where the person did: all to the left, so that nobody stands between the eye and the goal; the run curves in, as a right-footed one does. */
const ASIDE = [0, -0.36, -0.32];
/**
 * Where in the recording he is `t` s from the blow. He leaves standing: the recording starts from still, as a weight does, and goes a third faster through the first steps, so that nobody waits;
 * from half a second before the blow it is as the person did it.
 */
const PACE = (() => { const at = [0], N = 300, d = RUN / N; for (let i = 1; i <= N; i++) { const u = (i - 0.5) * d; at.push(at[i - 1] + d * smooth(u / 0.45) * mix(1.4, 1, smooth((u - RUN + 0.85) / 0.4))); } return { at, N, d, all: at[N] }; })();
const recorded = t => { if (t >= 0) return t; const u = clamp((t + RUN) / PACE.d, 0, PACE.N - 0.001), i = Math.floor(u); return mix(PACE.at[i], PACE.at[i + 1], u - i) - PACE.all; };
/**
 * Who kicks, `t` s from the blow (before it, negative; -RUN or less, waiting). `ball` where it is, `which` of the three kicks, `ready` (0 to 1) how far he has gone from just standing to being about to go;
 * `cue` (-1 to 1) how his run tells where it goes: to the right, he comes in from further left, his hips open to it; `aim` (rad) where the kick goes, to his right positive;
 * `act` what he does after it, { pose, since, turn } (acting.js).
 */
export function kickerPose(t, { ball = [0, -11], which = 0, ready = 0, cue = 0, aim = 0, now = 0, act = null } = {}) {
  // (his way curves as he goes: whatever it tells, he was standing in the same place)
  const name = KICKS[which % 3], hit = ease(-0.25, 0.05, t), round = ASIDE[which % 3] * (1 - ease(-RUN + 0.2, -0.3, t)) - 0.3 * cue * ease(-RUN + 0.25, -0.45, t) * (1 - hit) - aim * hit, at = { x: ball[0], y: ball[1], yaw: Math.PI / 2 + round };
  let q = move(name, recorded(t), at);
  const go = mix(0.45 * smooth(ready), 1, ease(-RUN, -RUN + 0.6, t));
  if (go < 1) { const from = move(name, recorded(-RUN), at); q = blend(move('wait', now, { x: from.x, y: from.y, yaw: at.yaw + 0.05 }), q, go); }
  const open = cue * ease(-0.7, -0.2, t) * (1 - ease(0, 0.3, t)); if (open) { q.turned = quat(by(rz(-0.24 * open), turn(q.turned))); q.x += 0.05 * open; }
  return act ? felt(q, act, Math.PI / 2 + round) : q;
}
/** From what he was doing into what he feels: he lets go of one as the other begins, slowly at first, and turns as he does it. `pose(t, at)` is the gesture (dances.js); `yaw`: the way he was facing; `spins`: it brings him round itself. */
export function felt(q, { pose, since, turn: to = 0, spins = false, after = 0.12, fade = 0.55 }, yaw) {
  const s = since - after; if (s <= 0 || !pose) return q;
  return blend(freed(q), freed(pose(s - 0.2 * (1 - Math.exp(-s / 0.2)), { x: q.x, y: q.y, yaw: yaw + to * (spins ? 1 : smooth(s / (0.6 + 0.35 * Math.abs(to)))) })), smooth(s / fade));
}/** The same pose with its arms turned instead of reaching: what it takes to go from a place held to a gesture. */
export function freed(q) {
  if (!q.armL?.to && !q.armR?.to) return q; const M = bonesOf(q), out = { ...q };
  for (const [n, ua, fa, ha] of [['armL', B.armL, B.foreL, B.handL], ['armR', B.armR, B.foreR, B.handR]]) if (q[n].to) out[n] = { ...Object.fromEntries(['tips', 'thumb'].filter(v => q[n][v] !== undefined).map(v => [v, q[n][v]])), h: quat(by(across(M[fa].r), M[ha].r)), q: quat(by(across(M[B.chest].r), M[ua].r)), e: Math.acos(clamp(dot(M[ua].r.slice(6), M[fa].r.slice(6)), -1, 1)), grip: q[n].grip ?? 0.25 };
  return out;
}
/**
 * A body has weight: from one frame's pose to the next one's, it goes there in `lag` s and is not there at once. The gloves are where the ball meets them, and wait for nobody.
 */
export function weighed(was, q, dt, lag = 0.045) {
  if (!was || dt <= 0) return q; const k = 1 - Math.exp(-dt / lag), body = { ...was, armL: {}, armR: {} }, next = { ...q, armL: {}, armR: {} };
  return { ...blend(body, next, k), armL: q.armL, armR: q.armR, who: q.who };
}

/* ---------------- Who keeps goal ---------------- */
const POLE = s => [-0.35, 0.55 * s, -0.8];
const STEP = 0.24, WIDE = 0.33;
/** Where a foot is as he goes along his line: it stays where it is put and steps, one and then the other. */
function footAt(x0, s) { const u = x0 / STEP + 100, n = Math.floor(u), k = clamp((u - n) * 2 - (s > 0 ? 0 : 1), 0, 1); return { x: (n - 100 + smooth(k)) * STEP + s * WIDE, up: 0.07 * Math.sin(Math.PI * k) }; }
/** Who keeps goal, waiting: low, his feet planted, never quite still, the gloves open in front; `lean` (-1 to 1) his weight to a side (the world's x), `set` (0 to 1) the dip as the ball is about to be struck, `easy` (0 to 1) how far from his guard he still is: upright, his arms down. */
export function readyPose(now, { lean = 0, x0 = 0, set = 0, easy = 0, still = false } = {}) {
  const w = still ? () => 0 : (f, p = 0) => Math.sin(now * f + p), bob = Math.max(0, w(5.4)) ** 2 * (1 - set), sway = 0.045 * w(1.9) + 0.02 * w(3.1, 1);
  const q = { x: x0 + 0.16 * lean + sway * (1 - 0.6 * Math.abs(lean)), y: KEEPER.y + 0.03, z: 0.74 + 0.05 * bob * (1 - easy) - 0.07 * set - 0.03 * Math.abs(lean) + 0.17 * easy, yaw: -Math.PI / 2 + 0.05 * w(1.3), lean: mix(0.42, 0.1, easy) + 0.06 * set, roll: 0.14 * lean + 0.3 * sway, waist: [0.14 + 0.03 * w(2.3), 0.06 * w(1.3, 2), 0.1 * lean], head: [mix(-0.5, -0.12, easy), 0.05 * w(0.9), -0.12 * lean] };
  // (his left is the world's +x: he faces the shooter)
  for (const s of [1, -1]) { const f = footAt(x0, s); q[s > 0 ? 'legL' : 'legR'] = legTo(q, [f.x, KEEPER.y + 0.02 * s, SOLE + f.up + 0.03 * bob], s); }
  const glove = s => [q.x + s * (0.44 - 0.1 * easy + 0.03 * w(2.7, s)) + 0.1 * lean, KEEPER.y - mix(0.4, 0.14, easy) + 0.03 * w(3.3, 2 * s), mix(1.0, 0.86, easy) + 0.05 * w(2.1, s) + 0.06 * bob - 0.05 * set + 0.1 * lean * s * -1];
  q.armL = { to: glove(1), pole: POLE(1) }; q.armR = { to: glove(-1), pole: POLE(-1) };
  return q;
}
/** How thick he is round each joint, m: what keeps him on the grass and not in it. */
const FLESH = { shoulders: 0.1, hips: 0.135, neck: 0.1 };
/**
 * The dive of `k` (flight.js): what the eye sees is where the ball meets him. He pushes off the foot on that side, flies with the other knee up, lands on his side and his arm, slides,
 * and gets up on a knee. `ball` [x, y, z]: what he looks at, and holds once it is his; `beaten`: he hangs his head instead.
 */
export function divePose(k, now, { ball = null, beaten = false, lean = 0, still = false } = {}) {
  const far = (k.goal?.x || 0) - k.x0, [ux, uz] = k.up, side = Math.sign(far) || 1, wide = clamp(Math.abs(far) / 1.5, 0, 1), p = smooth(k.p * 1.2), low = clamp((1 - (k.goal?.z || 1)) / 0.9, 0, 1), down = clamp(k.fall / 0.3, 0, 1);
  const ready = readyPose(now, { x0: k.x0, set: 1, lean, still }), gone = smooth(k.p * 1.7), load = smooth(k.since / 0.14) * (1 - smooth(k.p * 1.3)) * wide, land = k.land || 0, air = clamp((k.since - 0.12) / 0.45, 0, 1), rest = smooth(land / 0.35), give = Math.exp(-land * 7) * Math.sin(land * 20) * (land > 0 ? 1 : 0), perp = [-uz, ux];
  const q = {
    // (the body goes first: his weight over the near foot, his shoulders after it, and then the hands)
    x: mix(ready.x, k.hips[0], p) + 0.14 * side * load, y: KEEPER.y + 0.03 * (1 - p), z: mix(ready.z, k.hips[1], p) - 0.07 * load, yaw: -Math.PI / 2, lean: mix(ready.lean, 0.08, p), roll: mix(ready.roll, Math.atan2(ux, uz), p) + 0.34 * side * load,
    waist: [mix(ready.waist[0], 0.04 + 0.16 * down * wide, p), -0.22 * side * wide * p * (1 - down * 0.6), (mix(0.2, 0.02, down) - 0.3 * rest) * side * wide * p], head: [-0.15, 0, 0],
  };
  if (wide > 0.3) q.z = mix(q.z, 0.17, rest);
  // The gloves: from where he had them, apart, to the ball; down with him, and his arms give as he lands
  const g = mix(0.15, 0.2, down), [hx, hz] = k.hands, reachY = KEEPER.y - 0.12;
  const at = s => { const to = [hx - perp[0] * g * s + 0.03 * give * s, reachY - 0.05 * down * s * side, hz - perp[1] * g * s].map((v, i) => mix((s > 0 ? ready.armL : ready.armR).to[i], v, gone)); to[1] -= 0.26 * Math.sin(Math.PI * gone) * (s === side ? 0.5 : 1); to[2] = Math.max(to[2], 0.1); return to; }; // (round his own chest, not through it)
  const pole = s => [mix(-0.35, 0.55, gone), mix(0.55, 0.5, gone) * s, mix(-0.8, s === side && down ? 0.3 : -0.6, gone)];
  q.armL = { to: at(1), pole: pole(1), grip: 0.3 }; q.armR = { to: at(-1), pole: pole(-1), grip: 0.3 };
  // His palms take the shape of the ball before it gets there, and once it is his they close on it, and it goes against his chest as soon as he is down
  const holds = p_ => {
    const mine = k.held && ball, shape = 0.85 * smooth((k.p - 0.4) * 1.9); if (!mine) return gripping(p_, [hx, KEEPER.y - 0.2, hz], { side: [-perp[0], 0, -perp[1]], beyond: [ux, 0, uz], hug: 0, w: shape * (1 - smooth(land / 0.35)) });
    const hug = wide > 0.3 ? smooth((land - 0.1) / 0.55) : smooth((k.hold - 0.1) / 0.45), on_ = hugged(p_), way = on(by(rootOf(p_), bentOf(p_.waist)), [(wide > 0.3 ? 0.34 : 0.05) * Math.sin(Math.PI * hug), 0, 0]), at_ = ball.map((v, i) => mix(v, on_[i], hug) + way[i]); at_[2] = Math.max(at_[2], BALL + 0.01);
    // (it may have touched him a little aside: his hands close on it as it comes to them)
    const closes = smooth(k.hold / 0.1), mid = [hx, KEEPER.y - 0.2, hz].map((v, i) => mix(v, at_[i], closes));
    gripping(p_, mid, { side: [-perp[0], 0, -perp[1]], beyond: [ux, 0, uz], hug, w: mix(shape, 1, closes) }); p_.ball = ball.map((v, i) => mix(v, at_[i], closes)); return p_;
  };
  holds(q); grounded(q, down);
  // The legs: the near foot stays where it was and pushes until the leg is straight, then trails; the far knee comes up and over. To a ball in front of him, he only bends
  const flight = s => (s === side
    ? { f: mix(mix(-0.3, 0.05, air), 0.35, rest) + 0.3 * give, k: mix(mix(0.15, 0.55, air), 0.8, rest), o: 0.04, a: mix(0.8, 0.5, rest) }
    : { f: mix(mix(1.35, 0.75, air), 0.95, rest) + 0.35 * give, k: mix(mix(1.8, 1.15, air), 1.35, rest), o: mix(0.42, 0.12, Math.max(air * 0.6, rest)), a: 0.5 });
  const bent = { f: 0.3 + 0.95 * low, k: 0.55 + 1.5 * low, o: 0.2 + 0.25 * low };
  for (const s of [1, -1]) {
    const n = s > 0 ? 'legL' : 'legR', foot = footAt(k.x0, s), ankle = [foot.x, KEEPER.y, SOLE], hip = Math.hypot(q.x - ankle[0], q.z - ankle[2]), off = s === side ? smooth((hip - 0.7) / 0.5) : smooth((p - 0.06) / 0.65);
    const planted = legTo(q, [ankle[0], ankle[1], ankle[2] + (s === side ? 0.05 * p : 0.12 * p)], s);
    q[n] = limb(planted, limb({ ...bent, a: clamp(bent.f - bent.k, -0.5, 0.6) }, flight(s), wide, s), wide > 0.3 ? off : p, s);
  }
  // (and what he brings rolls him onto his chest as he slides)
  if (wide > 0.3 && down) q.turned = quat(by(rootOf(q), rz(side * (0.16 * down + 0.42 * rest) * wide)));
  onGrass(q);
  if (wide > 0.3 && rest > 0) for (const s of [1, -1]) { // (and his legs come to rest)
    const n = s > 0 ? 'legL' : 'legR', high = joints(q).ankles[s > 0 ? 0 : 1][2] - (s === side ? 0.1 : 0.13); if (high > 0) q[n] = raised(q, q[n], s, -Math.asin(clamp(high / 0.85, 0, 0.9)) * rest);
  }
  if (rest > 0) onGrass(q);
  if (k.held) elbowed(holds(q));
  // He looks at the ball
  if (ball && !k.held) look(q, ball, (beaten ? 1 - smooth(land / 0.5) : 1) * 0.9);
  if (beaten) q.head = [mix(q.head[0], 0.45, smooth(land / 0.5)), q.head[1] || 0, q.head[2] || 0];
  // And gets up: onto an elbow, onto a knee
  const up = smooth((land - 0.45) / 1.0);
  if (up <= 0 || wide <= 0.3) return q;
  const rises = onGrass(blend(q, kneeling(q.x, side, { ball: k.held ? ball : null, beaten }), up)); return k.held ? elbowed(holds(rises)) : rises;
}
/** Where a ball is when he has it against his chest. */
function hugged(q) { const j = joints(q), chest = by(rootOf(q), bentOf(q.waist)), mid = add(times(add(j.hips[0], j.hips[1]), 0.5 * 0.36), times(j.neck, 0.64)); return add(mid, on(chest, [0.25, 0, 0])); }
/**
 * Both hands on a ball at `b`: each palm flat on its own side of it and a little behind (towards his goal), the fingers going round it; against his chest (`hug`), from the front and from under. Near the grass there is no room under it:
 * the lower hand goes behind, and the other one stays on top, as goalkeepers do. `w`: how far it has got since he touched it.
 */
function gripping(q, b, { side, beyond, hug, w }) {
  const chest = by(rootOf(q), bentOf(q.waist)), left = on(chest, [0, 1, 0]), front = on(chest, [1, 0, 0]), low = on(chest, [0, 0, -1]);
  for (const s of [1, -1]) {
    const name = s > 0 ? 'armL' : 'armR', catches = add(times(side, 0.78 * s), [0, 0.62, 0]), hugs = add(add(times(left, 0.74 * s), times(front, 0.55)), times(low, s > 0 ? 0.42 : 0.05));
    let n = unit(add(times(unit(catches), 1 - hug), times(unit(hugs), hug))); const least = (0.085 - b[2]) / GRIP; if (n[2] < least) { const z = clamp(least, -1, 0.9), flat = Math.hypot(n[0], n[1] + 0.25) || 1, k = Math.sqrt(1 - z * z); n = [n[0] / flat * k, (n[1] + 0.25) / flat * k, z]; }
    const goes = add(times(beyond, 1 - hug), times(add(times(left, -0.75 * s), times(front, 0.35)), hug)), F0 = unit(sub(goes, times(n, dot(goes, n)))), F = unit([F0[0], F0[1], Math.max(F0[2], (0.07 - b[2] - n[2] * GRIP) / 0.13)]), was = q[name].to ? q[name] : { to: b, pole: [0.2, 0.6 * s, -0.7] };
    const to = add(add(b, times(n, GRIP)), times(F, -0.026)), from = was.face ? to : was.to;
    q[name] = { ...was, to: to.map((v, i) => mix(from[i], v, w)), pole: [mix(was.pole[0], -0.2, hug), mix(was.pole[1], 0.75 * s, hug), mix(was.pole[2], -0.55, hug)], face: { w, F: unit(add(F, times(n, -0.065))), N: times(n, -1) }, grip: mix(0.3, 0.05, w), tips: mix(0.38, -0.49, w), thumb: mix(0.15, -0.59, w) };
  }
  return q;
}
/** From the middle of a ball to the middle of a gloved hand on it, m. (This, and how far each part of the hand opens on it, were looked for with the mesh itself: palm, fingers, tips and thumb all touch the ball and none goes into it.) */
const GRIP = BALL + 0.031;
/** On one knee, a hand on the grass or the ball against him. */
function kneeling(x, side, { ball, beaten }) {
  const q = { x, y: KEEPER.y, z: 0.53, yaw: -Math.PI / 2 - 0.3 * side, lean: beaten ? 0.42 : 0.2, roll: 0.06 * side, waist: [beaten ? 0.3 : 0.1, 0, 0], head: [beaten ? 0.4 : -0.25, 0, 0] };
  const down = { f: 0.02, k: 1.62, o: 0.08, a: 0.9 }, front = { f: 1.5, k: 1.5, o: 0.12, a: -0.05 }; q.legL = side > 0 ? down : front; q.legR = side > 0 ? front : down;
  const chest = [x, KEEPER.y - 0.36, 0.92], floor = s => [x + s * 0.42, KEEPER.y - 0.28, 0.1], knee = s => [x + s * 0.2, KEEPER.y - 0.42, 0.66];
  const arm = s => ({ to: ball ? [chest[0] + 0.13 * s, chest[1], chest[2]] : s === side ? floor(s) : knee(s), pole: [-0.3, 0.9 * s, -0.4] }); q.armL = arm(1); q.armR = arm(-1);
  return q;
}
/** Lifts him until his trunk lies on the grass. */
function grounded(q, k = 1) {
  if (k <= 0) return q; const straight = { f: 0, k: 0, o: 0 }, j = joints({ ...q, legL: straight, legR: straight }); let deep = 0;
  for (const [n, r] of Object.entries(FLESH)) for (const p of n === 'neck' ? [j[n]] : j[n]) deep = Math.max(deep, r - p[2]);
  q.z += deep; return q;
}
/** And his limbs: whichever goes under it is laid on it; an elbow bends the other way. */
function onGrass(q) { return laid(elbowed(grounded(q))); }
/** An elbow that would go under the grass bends up instead. */
function elbowed(q) {
  const chest = by(rootOf(q), bentOf(q.waist)), sky = on(across(chest), [0, 0, 1]);
  for (const s of [1, -1]) {
    const n = s > 0 ? 'armL' : 'armR', i = s > 0 ? 0 : 1, arm = q[n]; if (!arm.to) continue;
    for (let w = 0.2; w < 2.1; w += 0.15) { const j = joints(q); if (j.elbows[i][2] > 0.1) break; const to = [...arm.to]; if (!arm.face) to[2] = Math.max(to[2], 0.1) + 0.03 * w; q[n] = { ...arm, to, pole: unit(add(times(unit(arm.pole), Math.max(0, 1 - w / 2)), times(sky, w))) }; }
  }
  return q;
}
/** And his legs. */
function laid(q) {
  for (const s of [1, -1]) {
    const n = s > 0 ? 'legL' : 'legR', i = s > 0 ? 0 : 1;
    for (let turns = 0; turns < 12; turns++) { const j = joints(q), toe = j.toes[i][2], heel = j.heels[i][2], tip = 0.06 * clamp(Math.abs(toe - heel) / 0.1, 0, 1), deep = Math.max(0.085 - j.knees[i][2], 0.075 - j.ankles[i][2], tip - toe, tip - heel); if (deep < 0.004) break; q[n] = raised(q, q[n], s, Math.min(deep * 1.3, 0.25)); }
  }
  return q;
}
/** A leg taken up in the world by an angle, whichever way he lies: turned from the hip if it lies along the grass, and the more it stands on it, bent at the knee instead. */
function raised(q, leg, s, a) {
  const R = rootOf(q), L = limbOf({ f: 0, ...leg }, s), point = on(by(R, L), [0, 0, -1]), stands = smooth((Math.abs(point[2]) - 0.45) / 0.4), b = a * (1 - stands), bend = 0.6 * stands * Math.max(0, a) / (0.92 * Math.max(0.22, Math.sin(leg.k / 2)));
  const axis = unit(cross(point, [0, 0, 1])), h = Math.sin(b / 2), inside = on(across(R), axis);
  return { ...leg, q: quat(by(by(turn([...inside.map(v => v * h), Math.cos(b / 2)]), L), ry(-bend))), k: leg.k + 2 * bend, a: (leg.a ?? 0.3) - bend * 0.5 };
}
/** Turns his head to a place, as far as a neck goes. */
function look(q, at, k) {
  const chest = by(rootOf(q), bentOf(q.waist)), from = joints(q).neck, d = on(across(chest), unit(sub(at, from))), yaw = clamp(Math.atan2(d[1], Math.max(0.15, d[0])), -1.1, 1.1), nod = clamp(-Math.asin(clamp(d[2], -1, 1)), -0.8, 0.6);
  q.head = [mix(q.head[0], nod, k), mix(q.head[1] || 0, yaw, k), q.head[2] || 0];
}
