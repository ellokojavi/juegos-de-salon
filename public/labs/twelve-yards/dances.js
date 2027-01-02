/**
 * Twelve Yards: what footballers do when they score, save or fail, made here beat by beat (pure): the gestures anybody who watches football knows, none of them one player's. Each is a function of the seconds since
 * it began, for somebody at the origin who looks along x, his left at y; `danced` sets it on the pitch. The run under the airplane is a person's, recorded (moves.js).
 *
 *   danced(name, t, { x, y, yaw })   the pose          DANCES[name]   { lasts, goes, spins }
 */
import { smooth } from './flight.js';
import { clamp, mix } from './turns.js';
import { legTo, joints, kneels, faced, SOLE } from './body.js';
import { move } from './moves.js';

const wave = (t, every, from = 0) => Math.sin((t / every + from) * 2 * Math.PI), ease = (a, b, t) => smooth((t - a) / (b - a));
/** A blow that comes fast and dies slowly, from `at` on. */
const hit = (t, at, fast = 0.07, slow = 5) => (t < at ? 0 : smooth((t - at) / fast) * Math.exp(-slow * Math.max(0, t - at - fast)));
const still = () => ({ x: 0, y: 0, z: 0.985, yaw: 0, lean: 0.02, roll: 0, waist: [0.02, 0, 0], head: [0, 0, 0] });
/** His two feet on the grass, `wide` apart, or each where it is said. */
function feet(q, wide = 0.15, l = {}, r = {}) { q.legL = legTo(q, [l.x ?? 0, l.y ?? wide, SOLE + (l.up || 0)], 1); q.legR = legTo(q, [r.x ?? 0, r.y ?? -wide, SOLE + (r.up || 0)], -1); return q; }
/** A hand on himself: from his neck, forward, to its own side and up; the palm the way `N` says. */
function onHead(q, s, [f, o, u], N, F, w = 1) { const n = joints(q).neck, c = Math.cos(q.lean + q.waist[0]), d = Math.sin(q.lean + q.waist[0]); return { to: [n[0] + f * c + u * d, n[1] + o * s, n[2] + u * c - f * d], pole: [-0.1, 1 * s, -0.25], face: { N, F, w }, grip: 0.3, tips: 0.25, thumb: 0.1 }; }

const MOVES = {
  /** Arms and hips, each to its own side, the arm that crosses now in front and now behind. */
  floss(t) {
    const beat = 0.27, u = t / beat, s = Math.sin(u * Math.PI), n = u / 3, turn = Math.cos(n * Math.PI) > 0 ? 1 : -1, k = clamp(Math.abs(Math.cos(n * Math.PI)) * 3, 0, 1) * turn, in_ = ease(0, 0.35, t);
    const q = { ...still(), y: -0.13 * s * in_, z: 0.925 - 0.018 * Math.cos(2 * u * Math.PI) * in_, roll: 0.2 * s * in_, waist: [0.1 * -Math.abs(s) + 0.1, 0.18 * s, -0.36 * s * in_], head: [0.02, -0.1 * s, 0.1 * s] };
    const arm = side => { const to = s * side; return { f: in_ * (to > 0 ? -0.12 * to : 0.55 * k * -to), o: 0.1 + in_ * (to > 0 ? 0.85 * to : 0.78 * to), e: 0.12 + 0.12 * (to < 0 ? -to : 0), grip: 1.25 }; };
    q.armL = arm(1); q.armR = arm(-1); return feet(q, 0.17);
  },
  /** Up with a half turn, and down with his legs apart and both arms thrown back. */
  spin(t) {
    const load = ease(0, 0.28, t) * (1 - ease(0.28, 0.42, t)), air = clamp((t - 0.36) / 0.52, 0, 1), up = 1.5 * air * (1 - air), down = ease(0.72, 0.9, t), give = hit(t, 0.88, 0.07, 6), held = Math.max(0, t - 1.05);
    const q = { ...still(), z: 0.965 - 0.17 * load + up - 0.12 * give - 0.05 * down, yaw: -Math.PI * (1 - ease(0.3, 0.86, t)), lean: mix(0.25 * load, -0.05, down), waist: [mix(0.15 * load, -0.2, down) + 0.25 * give, 0, 0], head: [mix(0.1, -0.22, down) + 0.02 * wave(held, 0.13) * Math.exp(-held), 0, 0] };
    const arm = { f: mix(mix(-0.5 * load, 2.0, ease(0.3, 0.55, t)), -0.55, down), o: mix(mix(0.2, 0.5, ease(0.3, 0.5, t)), 0.42, down), e: mix(mix(0.5, 1.2, ease(0.3, 0.5, t)), 0.06, down), grip: mix(0.4, 1.1, down) }; q.armL = { ...arm }; q.armR = { ...arm };
    const wide = mix(0.14, 0.36, ease(0.5, 0.86, t)), lift = Math.max(0, up - 0.02), tuck = 0.5 * Math.sin(Math.PI * air);
    if (air > 0 && air < 1) { const leg = { f: 0.12 + 0.35 * tuck, k: 0.2 + 0.9 * tuck, o: mix(0.08, 0.32, air), a: 0.5 }; q.legL = leg; q.legR = { ...leg, f: leg.f - 0.25 * tuck }; const on = feet({ ...q }, wide), k = smooth(lift / 0.08); q.legL = { ...q.legL }; q.legR = { ...q.legR }; for (const n of ['legL', 'legR']) q[n] = Object.fromEntries(['f', 'k', 'o', 'a'].map(v => [v, mix(on[n][v], q[n][v], k)])); return q; }
    return feet(q, wide);
  },
  /** Down on his knees as he comes, sliding, his arms open to the stand. */
  slide(t) {
    const down = ease(0, 0.38, t), way = 2.9 * (1 - Math.exp(-1.5 * t)), open = ease(0.15, 0.6, t), q = { ...still(), x: way, lean: mix(0.15, -0.2, ease(0.2, 0.6, t)), waist: [-0.16 * open, 0.05 * wave(t, 1.3), 0], head: [-0.3 * open, 0, 0] };
    kneels(q, down, 0.34); const arm = s => ({ f: mix(0.2, 0.35, open), o: mix(0.3, 1.45 + 0.1 * wave(t, 0.9, s * 0.2), open) + 0.55 * ease(0.8, 1.2, t), e: mix(0.6, 0.2, open) + 0.25 * ease(0.8, 1.2, t), grip: mix(0.3, mix(0.1, 1.2, ease(0.8, 1.0, t)), open) }); q.armL = arm(1); q.armR = arm(-1); return q;
  },
  /** The airplane: a run with the arms for wings, leaning into each bend. */
  plane(t) {
    const q = move('run', t, {}), bank = 0.3 * wave(t, 1.9, 0.05), on = ease(0, 0.35, t); q.y = 0.55 * (1 - Math.cos(t / 1.9 * 2 * Math.PI)) * 0.4; q.bank = bank * on;
    const wing = s => ({ f: 0.05, o: mix(0.4, 1.5, on) , e: mix(0.6, 0.06, on), grip: 0.05 }); q.armL = wing(1); q.armR = wing(-1); return q;
  },
  /** Arms crossed, chin up: nothing to add. */
  cross(t) {
    const in_ = ease(0.1, 0.55, t), nod = hit(t, 1.0, 0.16, 5), q = { ...still(), y: 0.025 * wave(t, 2.6), z: 0.98 - 0.02 * (1 - in_), lean: -0.03 * in_, waist: [-0.07 * in_ + 0.01 * wave(t, 2.4), 0.05 * wave(t, 3.1), 0], head: [-0.16 * in_ + 0.16 * nod, 0.1 * wave(t, 3.1), 0] };
    const n = joints(q).neck, arm = s => ({ to: [mix(0.42, s > 0 ? 0.235 : 0.205, in_), s * mix(0.55, -0.115, in_), n[2] - mix(0.35, s > 0 ? 0.3 : 0.255, in_)], pole: [0.25, 0.75 * s, -0.75], face: { N: [-1, 0, 0], F: [0.05, -s, 0.2], w: in_ }, grip: mix(0.3, 0.5, in_), tips: 0.3 }); q.armL = arm(1); q.armR = arm(-1); return feet(q, 0.19);
  },
  /** Rocking a baby. */
  cradle(t) {
    const in_ = ease(0, 0.45, t), s = wave(t, 1.15) * in_, q = { ...still(), y: 0.05 * s, z: 0.965 - 0.012 * Math.abs(s), roll: 0.05 * s, waist: [0.1, 0.24 * s, 0.05 * s], head: [0.3 * in_, 0.12 * s, 0.14 * s] }, n = joints(q).neck;
    const arm = side => ({ to: [mix(0.3, 0.35, in_), side * mix(0.4, -0.02, in_) + 0.2 * s + (side > 0 ? 0.02 : -0.04), n[2] - mix(0.55, side > 0 ? 0.43 : 0.37, in_) + 0.05 * s * side], pole: [-0.1, 0.8 * side, -0.55], face: { N: [-0.25, 0, 1], F: [0.25, -side, 0], w: in_ }, grip: 0.35 }); q.armL = arm(1); q.armR = arm(-1);
    return feet(q, 0.16, { up: 0.05 * Math.max(0, -s) ** 2 }, { up: 0.05 * Math.max(0, s) ** 2 });
  },
  /** For somebody up there: a kiss to his fingers, both arms to the sky, and his eyes after them. */
  sky(t) {
    const kiss = ease(0.02, 0.3, t) * (1 - ease(0.42, 0.72, t)), up = ease(0.42, 0.95, t), q = { ...still(), z: 0.985 + 0.01 * up, lean: -0.02 * up, waist: [0.06 * kiss - 0.1 * up, 0, 0], head: [0.1 * kiss - 0.5 * up, 0, 0] };
    // (out and round, not through his own face)
    const there = ease(0.02, 0.3, t), mouth = s => onHead(q, s, [0.19, 0.025, 0.06], [-1, -0.1 * s, 0], [0, -0.25 * s, 1], there), arm = s => { const m = mouth(s), rest = [0.14, 0.3 * s, 0.9], sky = [0.1, 0.27 * s + 0.01 * wave(t, 1.4), 2.13], out = Math.sin(Math.PI * up) * 0.2; m.to = m.to.map((v, i) => mix(mix(rest[i], v, there), sky[i], up) + (i ? 0 : out)); m.face.w = there; m.face.N = [mix(-1, 0.5, up), -0.5 * s * up, 0]; m.pole = [mix(0.1, -0.1, up), mix(0.6, 1, up) * s, mix(-0.9, 0.2, up)]; m.grip = mix(0.3, 0.1, up); return m; }; q.armL = arm(1); q.armR = arm(-1); return feet(q, 0.13);
  },
  /** A fist, twice, from the ground up, a knee with it. */
  pump(t) {
    const a = hit(t, 0.3, 0.13, 3.2), b = hit(t, 1.0, 0.13, 2.6), k = Math.max(a, b), load = ease(0, 0.28, t) * (1 - ease(0.28, 0.42, t)) + ease(0.72, 0.96, t) * (1 - ease(0.96, 1.1, t));
    const q = { ...still(), z: 0.96 - 0.1 * load + 0.02 * k, lean: 0.16 * load - 0.04 * k, yaw: 0.12 * load, waist: [0.2 * load - 0.1 * k, -0.3 * load + 0.28 * k, 0], head: [-0.12 * k, 0, 0] };
    q.armR = { f: mix(-0.35 * load + 0.25, 1.55, k), o: 0.22, e: mix(1.5, 1.75, k), grip: 1.3 }; q.armL = { f: 0.3 * load - 0.25 * k + 0.1, o: 0.35, e: 1.25, grip: 1.3 }; return feet(q, 0.19, {}, { up: 0.3 * k * (a > b ? 1 : 0.6), x: 0.16 * k });
  },
  /** Both fists shut, a shout from the stomach. */
  roar(t) {
    const load = ease(0, 0.25, t) * (1 - ease(0.25, 0.4, t)), out = ease(0.25, 0.45, t), shake = 0.05 * wave(t, 0.12) * Math.exp(-1.1 * Math.max(0, t - 0.4)) * out, beat = hit(t, 1.0, 0.1, 5), q = { ...still(), z: 0.95 - 0.16 * load - 0.05 * out - 0.05 * beat, lean: 0.3 * load + 0.08 * out, waist: [0.35 * load - 0.16 * out + 0.15 * beat, shake, 0], head: [0.3 * load - 0.24 * out + shake, 0, 0] };
    const arm = { f: mix(0.9 * load, 0.42, out) + 0.3 * beat, o: mix(0.3, 0.62, out) - 0.12 * beat + shake, e: mix(1.9, 1.75, out) + 0.25 * beat + shake, grip: 1.3 }; q.armL = { ...arm }; q.armR = { ...arm }; return feet(q, mix(0.18, 0.29, out));
  },

  /** Both hands to his head, and a step that leads nowhere. */
  head(t) {
    const up = ease(0, 0.5, t), fold = ease(0.9, 1.7, t), q = { ...still(), y: 0.03 * wave(t, 3.4), z: 0.975 - 0.04 * fold, lean: 0.05 + 0.16 * fold, yaw: 0.25 * ease(0.6, 2, t), waist: [-0.06 * up + 0.3 * fold, 0.06 * wave(t, 3), 0], head: [-0.25 * up + 0.75 * fold, 0.12 * wave(t, 2.2) * up, 0] };
    const a = s => { const on = onHead(q, s, [0.02 + 0.06 * q.head[0], 0.075, 0.235], [0.05, -0.35 * s, -1], [-0.35, -s, 0.1], up), rest = [0.12, 0.3 * s, 0.9]; on.to = on.to.map((v, i) => mix(rest[i], v, up)); return on; }; q.armL = a(1); q.armR = a(-1); return feet(q, 0.15);
  },
  /** His face in his hands. */
  face(t) {
    const up = ease(0, 0.45, t), fold = ease(0.35, 1.3, t), sob = 0.02 * wave(t, 0.8) * fold, q = { ...still(), z: 0.97 - 0.05 * fold, lean: 0.08 + 0.2 * fold, waist: [0.1 + 0.34 * fold + sob, 0, 0], head: [0.25 * up + 0.3 * fold, 0.05 * wave(t, 1.9), 0] };
    const a = s => { const on = onHead(q, s, [0.17, 0.05, 0.1 - 0.05 * fold], [-1, -0.15 * s, -0.2], [0.1, -0.3 * s, 1], up), rest = [0.15, 0.28 * s, 0.92]; on.pole = [0.1, 0.6 * s, -0.9]; on.to = on.to.map((v, i) => mix(rest[i], v, up)); return on; }; q.armL = a(1); q.armR = a(-1); return feet(q, 0.13);
  },
  /** Down on his knees, and then all the way down, looking at the grass. */
  knees(t) {
    const down = ease(0, 0.55, t), sits = ease(0.75, 1.5, t), q = { ...still(), lean: mix(0.05, 0.3, sits), waist: [0.05 * down + 0.35 * sits, 0, 0], head: [mix(-0.15 * down, 0.55, sits), 0.12 * wave(t, 2.3) * sits, 0] }; kneels(q, down, mix(0.08, 1.02, sits));
    const a = s => { const j = joints(q), k = s > 0 ? j.knees[0] : j.knees[1], rest = [0.1, 0.3 * s, q.z - 0.1]; return { to: [k[0] - 0.1, k[1] + 0.03 * s, k[2] + 0.15].map((v, i) => mix(rest[i], v, sits)), pole: [-0.5, 0.7 * s, -0.1], face: { N: [0, 0, -1], F: [1, -0.25 * s, -0.15], w: sits }, grip: 0.3 }; }; q.armL = a(1); q.armR = a(-1); return q;
  },
  /** His hands on his hips: he looks at the sky, he looks at the ground, he says no. */
  hips(t) {
    const in_ = ease(0, 0.5, t), sky = ease(0.2, 0.6, t) * (1 - ease(0.85, 1.25, t)), low = ease(0.95, 1.4, t), no = low * wave(t, 0.62), q = { ...still(), y: 0.045 * wave(t, 3.6), z: 0.978, roll: -0.04 * wave(t, 3.6), waist: [-0.07 * sky + 0.14 * low, 0, 0.05 * wave(t, 3.6)], head: [-0.34 * sky + 0.45 * low, 0.2 * no, 0] };
    const a = s => { const h = joints(q).hips[s > 0 ? 0 : 1], rest = [0.1, 0.3 * s, 0.9]; return { to: [h[0] + 0.03, h[1] + 0.085 * s, h[2] + 0.1].map((v, i) => mix(rest[i], v, in_)), pole: [-0.35, 1.2 * s, 0.1], face: { N: [-0.15, -s, -0.1], F: [0.9, -0.1 * s, -0.5], w: in_ }, grip: 0.45 }; }; q.armL = a(1); q.armR = a(-1); return feet(q, 0.17);
  },
  /** Down on his haunches, his hands behind his neck. */
  squat(t) {
    const down = ease(0.1, 0.85, t), rock = 0.012 * wave(t, 1.7) * down, q = { ...still(), x: -0.05 * down + rock, z: mix(0.985, 0.4, down), lean: mix(0.05, 0.5, down), waist: [0.06 + 0.42 * down, 0, 0], head: [0.1 + 0.3 * down, 0, 0] };
    const a = s => { const on = onHead(q, s, [0.0, 0.07, 0.24], [0.25, -0.3 * s, -1], [-0.6, -s, -0.1], down), rest = [0.14, 0.3 * s, 0.9]; on.pole = [0.5, 0.9 * s, -0.5]; on.to = on.to.map((v, i) => mix(rest[i], v, down)); return on; }; q.armL = a(1); q.armR = a(-1); return feet(q, 0.17);
  },
  /** On his knees, and a fist into the grass. */
  pound(t) {
    const down = ease(0, 0.5, t), blows = [0.75, 1.2], lift = ease(0.35, 0.65, t) * (1 - ease(0.67, 0.76, t)) + ease(0.85, 1.1, t) * (1 - ease(1.12, 1.21, t)), low = ease(0.3, 0.8, t), jolt = blows.reduce((a, b) => a + hit(t, b, 0.04, 9), 0), q = { ...still(), lean: 0.1 + 0.5 * low, waist: [0.1 + 0.3 * low - 0.12 * lift, 0.18 * lift, 0], head: [0.25 * low + 0.12 * jolt, 0, 0] }; kneels(q, down, mix(0.1, 0.42, low));
    q.armR = { to: [mix(0.15, mix(0.66, 0.5, lift), low), mix(-0.3, -0.24, low), mix(q.z - 0.05, mix(0.1, 0.78, lift), low)], pole: [-0.4, -0.7, 0.2 + 0.4 * lift], grip: 1.35 }; q.armL = { to: [mix(0.15, 0.6, low), mix(0.3, 0.26, low), mix(q.z - 0.05, 0.085, low)], pole: [-0.3, 0.8, 0.1], face: { N: [0, 0, -1], F: [1, -0.2, 0], w: low }, grip: 0.05 }; return q;
  },
};
/** `lasts`: how long it is worth looking at, s, from `at` on. `goes`: he travels. `spins`: it begins facing the other way, and brings him round itself. */
export const DANCES = {
  floss: { lasts: 2, at: 0.25 }, spin: { lasts: 1.8, at: 0.05, spins: true }, slide: { lasts: 1.7, goes: true }, plane: { lasts: 1.7, at: 0.35, goes: true }, cross: { lasts: 1.6 }, cradle: { lasts: 1.9, at: 0.3 }, sky: { lasts: 1.6 }, pump: { lasts: 1.5 }, roar: { lasts: 1.6 },
  head: { lasts: 1.7 }, face: { lasts: 1.6 }, knees: { lasts: 1.9 }, hips: { lasts: 1.8 }, squat: { lasts: 1.6 }, pound: { lasts: 1.7 },
};

/** The gesture on the pitch: at a place, facing a way. */
export function danced(name, t, { x = 0, y = 0, yaw = 0 } = {}) {
  const q = MOVES[name](Math.max(0, t)), c = Math.cos(yaw), s = Math.sin(yaw), turn = v => [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]], put = v => { const w = turn(v); return [w[0] + x, w[1] + y, w[2]]; };
  const at = put([q.x, q.y, 0]), arm = a => (a?.to ? { ...a, to: put(a.to), ...(a.face ? { face: { ...a.face, N: turn(a.face.N), F: turn(a.face.F) } } : {}) } : a);
  return faced({ ...q, x: at[0], y: at[1], armL: arm(q.armL), armR: arm(q.armR) }, yaw);
}
