/**
 * Drift's people of the pits (lab: #seccion-drift-pit-crew, the flag `drift-pit-crew`; the owner, 2026-12-30: «Redo the pit
 * crew and the marshal with the new crowd's bodies»): the crew, the two who cheer beside it, the mechanics and engineers at
 * work in the garage and the flag marshal, on people.js's body, in place of props3d.js's box people. Fetched only with its
 * flag, and drawn only in the realistic light (people.js's crowd): anywhere else the old ones stand.
 *
 * - `gear` adds to that body what only they wear or hold (a helmet, a headset, the lollipop, a wheel gun, a tyre, a skirt
 *   and pom-poms), in bodies of their own: the crowd's do not grow. `PAINTS` and `SUIT` are how it is painted.
 * - `work` is what each does: their job while the car is out, their eyes on it as it comes, and their joy once it is in.
 * - The flag is cloth: worked out each frame from where the marshal's hand is (`place`), it hangs, and trails the swing.
 *
 *   staff(pit, garage, marshal, colour) → people    who there is, in the car's colour (`teamOf`, a world's, kept with it)
 *   see(people, { eye, ca, sa, x, y, t, dt, … })    moves them on → the ones to draw (people.js `folk`)
 *   flagMesh(m, marshal, t, dt)                     the chequered flag and its pole, in the world (`lineMesh`, on his platform)
 */
import { Mesh, rgb } from '../assets/js/stage3d/gl3d.js';
import { PIT } from './scenery.js';
import { marshalStand } from './props3d.js';
import { dress, act, settle, AT, PART, JOINT, BONE } from '../assets/js/stage3d/people.js';

/** What only the pits wear or hold: the first two on the head, the rest in the hands (people.js PART goes to 8). */
export const GEAR = { helmet: 9, headset: 10, board: 11, gun: 12, tyre: 13, cheer: 14 };
/** The body's paints of its own (people.js PAINT goes to 10; 6 is its dark plastic). */
const INK = { dark: 6, pole: 10, helmet: 11, tyre: 12, rim: 13, board: 14, skirt: 15, pom: 16, metal: 17 };
/** The finest body up to this far, m: the finish's camera looks at them from 12 to 16. */
export const CLOSE = 20;
/** How far they are drawn, m, and the marshal, whom a driver looks for. */
export const REACH = 110, FLAG_REACH = 165;
/** The marshal's platform, m high (props3d.js marshalStand). */
export const PLATFORM = 1.8;
/** One swing of the flag, s. */
export const SWING = 1.15;

/* ---------------- What they wear ---------------- */
const HAND_Y = JOINT.shoulder[1] * 1.05;
/** The tyre as it is held, m, in the body at rest: its middle, its radius and half its width. */
export const TYRE = { x: 0.37, z: 1.02, r: 0.3, half: 0.1 };
const BOARD = { x: 0.86, z: 0.835, r: 0.22 };

/** people.js `body(level, gear)`: adds the pits' things to a body, with its own `put` and `tube`. */
export function gear({ put, tube, fine, bare }) {
  const N = fine ? 18 : bare ? 7 : 10;
  /** A profile [h, r] turned round `axis` at `c`, `n` round; `smooth`, the light goes over its edges too. */
  const turned = (c, axis, profile, n, bone, paint, part, smooth = false) => {
    const w = axis, u = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const U = cross(u, w), l = Math.hypot(...U), A = U.map(q => q / l), B = cross(w, A);
    const round = k => { const a = k / n * Math.PI * 2, C = Math.cos(a), S = Math.sin(a); return A.map((q, i) => q * C + B[i] * S); };
    const edge = i => { const [h0, r0] = profile[i], [h1, r1] = profile[i + 1], q = Math.hypot(h1 - h0, r1 - r0) || 1; return [(h1 - h0) / q, (r0 - r1) / q]; };
    const nor = (i, at) => { if (!smooth) return edge(i); const a = edge(Math.max(0, at - 1)), b = edge(Math.min(profile.length - 2, at)), s = [a[0] + b[0], a[1] + b[1]], q = Math.hypot(...s) || 1; return [s[0] / q, s[1] / q]; };
    for (let i = 0; i + 1 < profile.length; i++) for (let k = 0; k < n; k++) {
      const v = (at, j) => { const d = round(j), [h, r] = profile[at], [o, up] = nor(i, at); return [d.map((q, x) => c[x] + q * r + w[x] * h), d.map((q, x) => q * o + w[x] * up)]; };
      const a = v(i, k), b = v(i, k + 1), d = v(i + 1, k + 1), e = v(i + 1, k);
      for (const q of [...(profile[i][1] > 1e-6 ? [a, b, d] : []), ...(profile[i + 1][1] > 1e-6 ? [a, d, e] : [])]) put(q[0], q[1], bone, 1, paint, part);
    }
  };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], head = () => [BONE.head, 1];
  // The helmet: a shell over the whole head, its chin bar forward; the visor and the stripe are painted
  const shell = [[0.012, 0, 1.508, 0.082, 0.08], [0.014, 0, 1.522, 0.112, 0.102], [0.01, 0, 1.57, 0.134, 0.119], [0.002, 0, 1.63, 0.143, 0.127], [-0.004, 0, 1.69, 0.143, 0.128], [-0.008, 0, 1.75, 0.13, 0.117], [-0.012, 0, 1.8, 0.102, 0.092], [-0.014, 0, 1.832, 0.062, 0.056], [-0.014, 0, 1.844, 0.018, 0.016]];
  tube(bare ? shell.filter((_, i) => i % 2 === 0) : shell, N, head, INK.helmet, GEAR.helmet, ([x, y, z]) => [x > 0 && z < 1.625 ? x * 1.1 : x, y, z]);
  // The headset, over a cap: the band, a cup on each ear and the microphone by the mouth. (With it the cap too: a head wears one part)
  for (const s of [1, -1]) turned([-0.004, 0.077 * s, 1.63], [0, s, 0], [[0, 0], [0, 0.043], [0.03, 0.043], [0.04, 0.03], [0.04, 0]], fine ? 12 : 6, BONE.head, INK.dark, GEAR.headset);
  const arc = fine ? 9 : 4;
  for (let i = 0; i < arc; i++) {
    const at = k => { const a = (k / arc - 0.5) * Math.PI * 0.94; return [-0.004, Math.sin(a) * 0.106, 1.655 + Math.cos(a) * 0.162]; }, a = at(i), b = at(i + 1);
    const d = b.map((q, k) => q - a[k]), l = Math.hypot(...d);
    turned(a, d.map(q => q / l), [[0, 0.012], [l, 0.012]], 5, BONE.head, INK.dark, GEAR.headset);
  }
  if (fine) { turned([0.02, 0.092, 1.6], [0.93, -0.32, -0.18], [[0, 0.004], [0.1, 0.004]], 4, BONE.head, INK.dark, GEAR.headset); turned([0.113, 0.06, 1.582], X, [[-0.012, 0], [-0.012, 0.01], [0.012, 0.01], [0.012, 0]], 6, BONE.head, INK.dark, GEAR.headset); }
  // The lollipop, in the left hand: along +x at rest, so it stands up once the forearm is level
  turned([-0.16, HAND_Y, BOARD.z], X, [[0, 0], [0, 0.013], [BOARD.x - BOARD.r + 0.17, 0.013]], fine ? 7 : 4, BONE.foreL, INK.pole, GEAR.board);
  turned([BOARD.x, HAND_Y, BOARD.z], Z, [[-0.014, 0], [-0.014, BOARD.r], [0.014, BOARD.r], [0.014, 0]], fine ? 28 : bare ? 9 : 18, BONE.foreL, INK.board, GEAR.board);
  // The wheel gun, in the right hand: its barrel goes on from the forearm, its handle in the fist
  const gx = 0.075;
  turned([0.013, -HAND_Y, 0.845], X, [[-0.05, 0], [-0.05, 0.018], [gx, 0.02]], 6, BONE.foreR, INK.dark, GEAR.gun);
  turned([gx, -HAND_Y, 0.9], [0, 0, -1], [[0, 0], [0, 0.036], [0.02, 0.05], [0.15, 0.05], [0.19, 0.032], [0.21, 0.032], [0.21, 0]], N, BONE.foreR, INK.dark, GEAR.gun);
  turned([gx, -HAND_Y, 0.69], [0, 0, -1], [[0, 0.024], [0.07, 0.024], [0.07, 0.032], [0.13, 0.032], [0.13, 0]], N, BONE.foreR, INK.metal, GEAR.gun);
  // A fresh tyre held before the belly, its rim toward the road: it goes with the trunk, and the arms reach it (`work`)
  const { x, z, r, half } = TYRE, c = [x, 0, z];
  turned(c, X, [[-half, 0.17], [-half, r - 0.03], [-half + 0.03, r], [half - 0.03, r], [half, r - 0.03], [half, 0.17]], fine ? 28 : bare ? 9 : 18, BONE.chest, INK.tyre, GEAR.tyre);
  turned(c, X, [[-half, 0], [-half + 0.01, 0.172], [half - 0.012, 0.172], [half - 0.03, 0.15], [half - 0.03, 0.04], [half - 0.008, 0.032], [half - 0.008, 0]], fine ? 28 : bare ? 9 : 18, BONE.chest, INK.rim, GEAR.tyre);
  // The two who cheer: a short flared skirt from the waist, and a pom-pom in each hand
  tube([[0, 0, 0.995, 0.122, 0.172], [0, 0, 0.93, 0.142, 0.194], [0, 0, 0.82, 0.178, 0.226], [0, 0, 0.7, 0.205, 0.25]], fine ? 24 : N, () => [BONE.hips, 0], INK.skirt, GEAR.cheer);
  for (const s of [1, -1]) {
    const m = fine ? 8 : 4, R = 0.1, ball = Array.from({ length: m + 1 }, (_, i) => { const a = i / m * Math.PI; return [-Math.cos(a) * R, i % m ? Math.sin(a) * R * (fine && i % 2 ? 1.14 : 1) : 0]; });
    turned([0.013, HAND_Y * s, 0.78], Y, ball, fine ? 14 : 6, s > 0 ? BONE.foreL : BONE.foreR, INK.pom, GEAR.cheer, true);
  }
}

/** The gear's paints, in people.js's chain of them (`p` the point at rest, `c` its colour). */
export const PAINTS = `
  else if (paint > 10.5 && paint < 11.5) {
    // The helmet: lacquer, a white stripe over the top between two thin ones, a dark visor that mirrors the sky, vents in the chin
    float y = abs(p.y), white = step(y, 0.02) + step(0.03, y) * step(y, 0.035);
    c = mix(vHair, vec3(0.96), white * smoothstep(1.722, 1.728, p.z)) * (1.0 - 0.3 * step(p.z, 1.535)); gloss = 1.0;
    float low = 1.632 + y * 0.12, rim = step(0.012, p.x), glass = smoothstep(low, low + 0.004, p.z) * smoothstep(1.716, 1.712, p.z) * rim;
    c *= 1.0 - 0.75 * smoothstep(low - 0.008, low - 0.005, p.z) * smoothstep(1.723, 1.72, p.z) * step(0.004, p.x);
    c *= 1.0 - 0.8 * step(0.06, p.x) * step(abs(p.z - 1.578), 0.008) * step(y, 0.04) * step(0.008, y);
    float edge = 1.0 - max(dot(n, V), 0.0);
    c = mix(c, vec3(0.025, 0.04, 0.07) + uSky * (0.12 + 0.75 * edge * edge + 0.3 * smoothstep(1.675, 1.712, p.z)), glass); gloss += glass;
  }
  else if (paint > 11.5 && paint < 12.5) {
    float r = length(vec2(p.y, p.z - ${TYRE.z})), turn = atan(p.y, p.z - ${TYRE.z});
    c = vec3(0.075, 0.075, 0.085) * (1.0 - 0.45 * step(${(TYRE.r - 0.012).toFixed(3)}, r) * step(0.55, fract(turn * 9.0))); gloss = 0.12;
    c = mix(c, vec3(0.95, 0.8, 0.2), step(abs(r - 0.225), 0.012) * step(0.35, abs(fract(turn / 3.14159) - 0.5)) * step(${TYRE.x}, p.x));
  }
  else if (paint > 12.5 && paint < 13.5) {
    float r = length(vec2(p.y, p.z - ${TYRE.z})), turn = atan(p.y, p.z - ${TYRE.z}), gap = step(0.045, r) * step(r, 0.14) * step(0.34, abs(fract(turn * 1.591549) - 0.5));
    c = mix(vec3(0.8, 0.81, 0.84), vec3(0.1, 0.1, 0.12), gap); c = mix(c, vec3(0.32, 0.33, 0.36), step(r, 0.03)); gloss = 0.9;
  }
  else if (paint > 13.5 && paint < 14.5) {
    float r = length(p.xy - vec2(${BOARD.x}, ${HAND_Y.toFixed(4)}));
    c = mix(vec3(1.0, 0.82, 0.25), vec3(0.09, 0.09, 0.11), step(0.176, r) * step(r, 0.2)); gloss = 0.25;
    // (an arrow for the driver: this way in)
    vec2 q = p.xy - vec2(${BOARD.x}, ${HAND_Y.toFixed(4)}); q.x = -q.x;
    c = mix(c, vec3(0.09, 0.09, 0.11), max(step(abs(q.y), 0.026) * step(-0.11, q.x) * step(q.x, 0.02), step(0.0, q.x) * step(abs(q.y), 0.1 - q.x) * step(q.x, 0.1)));
  }
  else if (paint > 14.5 && paint < 15.5) {
    c = mix(vLegs.rgb, vTop.rgb, max(step(p.z, 0.728), step(0.975, p.z))) * (0.9 + 0.1 * sin(atan(p.y, p.x) * 26.0) * smoothstep(0.98, 0.8, p.z)); cloth = 0.5; gloss = 0.0;
  }
  else if (paint > 15.5 && paint < 16.5) {
    float f = noise(vec2(p.x * 75.0 + p.y * 40.0, p.z * 75.0 - p.y * 40.0));
    c = mix(vec3(1.0, 0.85, 0.3), vTop.rgb, smoothstep(0.42, 0.55, f)) * (0.75 + 0.4 * noise(p.xz * 160.0)); cloth = 1.6; gloss = 0.1;
  }
  else if (paint > 16.5) { c = vec3(0.62, 0.64, 0.68); gloss = 1.0; }`;
/** Over a racing suit (`print` 10): its bands, patches, boots and knees. */
export const SUIT = `
  if (vTop.a * 255.0 > 9.5) {
    vec3 white = vec3(0.95), black = vec3(0.09, 0.09, 0.11), yellow = vec3(1.0, 0.82, 0.25);
    float y = abs(p.y);
    if (paint > 0.5 && paint < 1.5) {
      c = mix(vTop.rgb, black, step(1.44, p.z));
      c = mix(c, c * 0.5, step(y, 0.005) * step(0.0, p.x) * step(p.z, 1.44));
      c = mix(c, white, step(p.z, 0.955));
      c = mix(c, mix(yellow, white, step(0.0, p.y)), step(0.0, p.x) * step(abs(y - 0.085), 0.04) * step(abs(p.z - 1.31), 0.024));
      c = mix(c, white, step(p.x, 0.0) * step(y, 0.12) * step(abs(p.z - 1.28), 0.055)); c = mix(c, vTop.rgb, step(p.x, 0.0) * step(y, 0.095) * step(abs(p.z - 1.28), 0.018));
    } else if (paint > 8.5 && paint < 9.5) {
      c = mix(c, white, step(abs(p.z - 1.27), 0.02)); c = mix(c, black, step(p.z, 0.935));
    } else if (paint > 1.5 && paint < 2.5) {
      c = mix(vTop.rgb, white, max(step(0.888, p.z), step(abs(p.x - 0.002), 0.017) * step(0.1, y)));
      c = mix(c, black, max(step(0.03, p.x) * step(abs(p.z - 0.5), 0.055), step(p.z, 0.2)));
    } else if (paint > 2.5 && paint < 3.5) c = mix(black, white, step(p.z, 0.022));
  }`;

/* ---------------- Who they are ---------------- */
const paintOf = (hex, k = 1) => rgb(hex, k).slice(0, 3).map(v => Math.min(255, v * 255));
const CREW = ['board', 'gun', 'tyre', 'ready', 'gun'];
/** Someone of the pits: a person of people.js with a job, its clothes and what it holds. */
function hire(job, v, wear) {
  return Object.assign(dress(v * 5 + 8, v * 0.77 + 0.3, {}), { job, tall: 0.97 + (v % 4) * 0.022, wide: 1, hold: 0, sleeve: 0.905, hem: 0.08, print: 0, energy: 0.8, off: v * 3.7 }, wear);
}
/**
 * Everybody of the pits and the line: `pit` (scenery.js), its `garage`'s people (props3d.js pitDetail: { x, y, z, h, job }),
 * the `marshal` ({ x, y, z, h }, on the ground) and the car's `colour`, which the crew wears.
 */
export function staff(pit, garage, marshal, colour) {
  const team = paintOf(colour), out = [], add = (at, h, p) => out.push({ x: at.x, y: at.y, z: at.z, h, p });
  if (pit) {
    const toRoad = pit.h - pit.side * Math.PI / 2, gloves = paintOf(PIT.gloves);
    pit.crew.forEach((c, i) => add(c, toRoad, hire(CREW[i % 5], i, { head: GEAR.helmet, hold: GEAR[CREW[i % 5]] || 0, print: 10, top: team, legs: team, skin: gloves, hair: team, temper: 'pumps', idle: 1, tall: 1.03 + (i % 3) * 0.025 })));
    (pit.fans || []).forEach((f, i) => add(f, toRoad, hire('cheer', i + 5, { head: PART.long, hold: GEAR.cheer, print: 3, top: team, legs: paintOf(PIT.fanLegs), hem: 0.9, hair: paintOf(PIT.fanHair[i % 2]), tall: 0.95 + i * 0.02, wide: 0.9, temper: i ? 'waves' : 'jumps', idle: 3, leap: 0.2 })));
    garage.forEach((g, i) => {
      const mech = g.job === 'bench' || g.job === 'hoist';
      add(g, g.h, hire(g.job, i + 7, { head: mech ? PART.cap : PART.short, hold: mech ? 0 : GEAR.headset, print: mech ? 3 : 0, top: paintOf(mech ? '#4a5160' : '#f4f1e6'), legs: paintOf(mech ? '#3a404c' : '#2a2f45'), hat: team, temper: 'claps', idle: 1 }));
    });
  }
  if (marshal) add({ ...marshal, z: marshal.z + PLATFORM }, marshal.h, hire('marshal', 14, { head: PART.cap, print: 3, tall: 1.08, top: paintOf(PIT.marshal), legs: paintOf(PIT.marshalLegs), hat: paintOf(PIT.marshal), idle: 0 }));
  return out;
}
/** The pits' people of a world (scene3d.js buildWorld) in the car's `colour`, kept with it and listed again in another colour. */
export function teamOf(world, colour) {
  const m = world.marshal;
  if (world.team?.colour !== colour) world.team = { colour, all: staff(world.pit, world.garage, m && { ...m, z: world.elev(m.x, m.y) }, colour) };
  return world.team.all;
}

/* ---------------- What they do ---------------- */
/** The arms that hold the tyre: both hands on its sides (pit-people.test.mjs measures it). */
export const GRIP = [0.3, 0.27, 0.72];
/**
 * Moves person `p` on by `dt` s at their job. `to` where the car is from the way they face, rad, `d` how far, m; `glad`, the
 * car is in; `flag`, the marshal's turn to wave; `still`, reduced motion: they hold their pose and look.
 */
export function work(p, { t, to = 0, d = 999, glad = false, flag = false, still = false }, dt = 1 / 60) {
  // Those with their hands free are the crowd's people: calm until the car is in (the two who cheer, as it comes by too)
  if (p.job === 'cheer' || p.job === 'ready') return act(p, { t, to, d: glad ? 7 : p.job === 'ready' ? Math.max(50, d) : d, hype: glad ? 1 : 0, still }, dt);
  const T = t * p.tempo + p.off, W = new Array(13).fill(0), b = (f, o = 0) => (still ? 0 : Math.sin(T * f + p.seed * 40 + o)), near = Math.max(0, Math.min(1, (95 - d) / 25));
  const arm = (side, f, o, e) => { const i = side === 'l' ? 0 : 3; W[i] = f; W[i + 1] = o; W[i + 2] = e; };
  const side = Math.max(-2, Math.min(2, to)), about = Math.max(-0.35, Math.min(0.35, side * 0.3)) * near;
  W[AT.hip] = 0.04; W[AT.lean] = 0.03 + 0.015 * b(0.9); W[AT.twist] = about; W[AT.turn] = Math.max(-1.1, Math.min(1.1, side - about)) * near + 0.35 * b(0.45, 1) * (1 - near); W[AT.nod] = 0.05;
  let up = 0;
  const joy = glad && !still, hop = joy ? Math.sin(T * 8 + p.seed * 9) : 0;
  if (p.job === 'tyre') {
    arm('l', ...GRIP); arm('r', ...GRIP);
    if (joy) { W[AT.hip] = 0.16 - 0.12 * hop; up = 0.07 * Math.max(0, hop); }
  } else if (p.job === 'gun') {
    if (joy) { arm('r', 2.45 + 0.3 * hop, 0.22, 0.35 - 0.2 * hop); arm('l', 2.3 - 0.2 * hop, 0.4, 0.4); W[AT.hip] = 0.16 - 0.12 * hop; up = 0.12 * Math.max(0, hop); }
    else { arm('r', 0.2, 0.06, 1.3 + 0.04 * b(1.1)); arm('l', 0.42, -0.42, 1.12); }
  } else if (p.job === 'board') {
    // The board held out over the box, waggled at the car that comes in
    arm('l', 1.2 + (glad ? 0.18 + 0.12 * hop : 0.03 * b(0.8)), 0.05 + (glad ? 0.08 * hop : 0), 0.3); arm('r', glad ? 0.9 : 0.06, glad ? 0.2 : 0.12, glad ? 1.2 : 0.25);
  } else if (p.job === 'bench') {
    arm('l', 0.55, -0.12, 0.8 + 0.08 * b(2.1)); arm('r', 0.6 + 0.1 * b(5), -0.1, 0.75 + 0.16 * b(5, 1)); W[AT.lean] = 0.16;
    if (!glad) { W[AT.twist] = W[AT.turn] = 0; W[AT.nod] = 0.42; }
  } else if (p.job === 'screens') {
    arm('l', 0.42 + 0.03 * b(7), -0.14, 1.12); arm('r', 0.42 + 0.03 * b(8.3, 2), -0.14, 1.12); W[AT.lean] = 0.1;
    if (!glad) { W[AT.twist] = 0; W[AT.turn] = 0.25 * b(0.6); W[AT.nod] = 0.2; }
  } else if (p.job === 'marshal') {
    if (flag && !still) {
      // The flag swung over the head from side to side, the whole body behind it
      const a = t / SWING * Math.PI * 2;
      arm('r', 2.72 + 0.22 * Math.sin(a * 2), 0.36 + 0.5 * Math.sin(a), 0.12 + 0.12 * Math.cos(a)); arm('l', 0.25, 0.3, 0.6); W[AT.twist] = -0.22 * Math.sin(a); W[AT.hip] = 0.08 + 0.05 * Math.cos(a * 2); W[AT.lean] = 0;
    } else if (flag) { arm('r', 2.72, 0.36, 0.12); arm('l', 0.06, 0.1, 0.2); } else { arm('r', 0.12, 0.62, 1.75 + 0.02 * b(0.8)); arm('l', 0.06, 0.1, 0.2); }
  } else {
    // Looking on, arms folded: at the hoist, and up at the times on the wall
    arm('l', 0.62, -0.72, 1.5); arm('r', 0.5, -0.76, 1.62);
    if (p.job === 'timing' && !glad) { W[AT.twist] = W[AT.turn] = 0; W[AT.nod] = -0.28; }
  }
  W[AT.knee] = 2 * W[AT.hip];
  return settle(p, W, up, glad ? 1 : 0.2 * near, dt);
}

/**
 * Everybody of `people` (staff) near the camera, moved on, to be drawn: `home`, the car is in its box; `flag`, the last
 * stretch of the last lap or the race done. The rest as people.js `see`.
 */
export function see(people, { eye, ca, sa, x, y, t, dt, home, flag, still }) {
  const out = [];
  for (const q of people) {
    const dx = q.x - eye[0], dy = q.y - eye[1], d = Math.hypot(dx, dy), marshal = q.p.job === 'marshal';
    if (d > (marshal ? FLAG_REACH : REACH) || (d > 20 && (dx * ca + dy * sa) / d < -0.2)) { q.d = null; continue; }
    const a = Math.atan2(y - q.y, x - q.x) - q.h;
    work(q.p, { t, to: Math.atan2(Math.sin(a), Math.cos(a)), d: Math.hypot(x - q.x, y - q.y), glad: home, flag, still }, dt);
    q.d = d; out.push(q);
  }
  return out;
}

/* ---------------- Where a hand is, and the flag ---------------- */
/** Where a point `q` of the right (`s` −1) or the left (1) forearm at rest is now, from the person's feet: people.js `bend`, on the phone's side. */
export function place(p, q, s) {
  const N = p.now, [f, o, e] = s > 0 ? [N[0], N[1], N[2]] : [N[3], N[4], N[5]], P = [...q];
  const ry = (c, a) => { const C = Math.cos(a), S = Math.sin(a), x = P[0] - c[0], z = P[2] - c[2]; P[0] = c[0] + C * x - S * z; P[2] = c[2] + S * x + C * z; };
  const rx = (c, a) => { const C = Math.cos(a), S = Math.sin(a), y = P[1] - c[1], z = P[2] - c[2]; P[1] = c[1] + C * y - S * z; P[2] = c[2] + S * y + C * z; };
  const rz = (c, a) => { const C = Math.cos(a), S = Math.sin(a), x = P[0] - c[0], y = P[1] - c[1]; P[0] = c[0] + C * x - S * y; P[1] = c[1] + S * x + C * y; };
  const sh = [0, JOINT.shoulder[1] * s, JOINT.shoulder[2]], el = [0, sh[1], JOINT.elbow];
  ry(el, e); rz(el, Math.min(o, 0) * 1.7 * s); rx(sh, Math.max(o, -0.12) * s); ry(sh, f);
  P[1] += JOINT.shoulder[1] * s * (p.wide - 1);
  ry([0, 0, JOINT.waist], -N[AT.lean]); rz([0, 0, 0], N[AT.twist]);
  P[2] -= 0.41 * (1 - Math.cos(N[AT.hip])) + 0.41 * (1 - Math.cos(N[AT.knee] - N[AT.hip]));
  return [P[0] * p.tall, P[1] * p.tall, P[2] * p.tall + N[AT.up]];
}

/** The flag, large enough to be seen from the last bend: its width off the pole and its height along it, m, and how many squares each way. */
export const FLAG = { w: 1.6, h: 1.16, across: 5, along: 4, foot: 1, tip: -0.95 };
/** The chequered flag of marshal `q` (staff) on its pole, in the world, into `m`: the cloth hangs from the pole and trails the way it is swung. */
export function flagMesh(m, q, t, dt = 1 / 60) {
  const C = Math.cos(q.h), S = Math.sin(q.h), at = z => { const [x, y, u] = place(q.p, [0.013, -HAND_Y, z], -1); return [q.x + C * x - S * y, q.y + S * x + C * y, q.z + u]; };
  const foot = at(FLAG.foot), tip = at(FLAG.tip), sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
  const along = unit(sub(foot, tip));
  // Which way it flies: down by its weight, back by the air it is swung through; never along the pole, and never at once
  const v = q.tip && dt > 0 ? sub(tip, q.tip).map(k => Math.max(-9, Math.min(9, k / dt))) : [0, 0, 0];
  q.tip = tip;
  let want = [-v[0] * 0.55, -v[1] * 0.55, -v[2] * 0.55 - 1];
  want = unit(sub(want, along.map(k => k * dot(want, along) * 0.92)));
  const ease = q.fly ? 1 - Math.exp(-dt * 11) : 1;
  let fly = q.fly ? unit(q.fly.map((k, i) => k + (want[i] - k) * ease)) : want;
  fly = q.fly = unit(sub(fly, along.map(k => k * dot(fly, along) * 0.6)));
  const side = unit(cross(along, fly)), speed = Math.min(1, len(v) / 5);
  // The pole: six-sided, and a knob at its tip
  const u = unit(cross(along, Math.abs(along[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), w = cross(along, u), ring = (c, r, k) => { const a = k / 6 * Math.PI * 2; return c.map((x, i) => x + (u[i] * Math.cos(a) + w[i] * Math.sin(a)) * r); };
  const pole = rgb('#e8e8ea');
  for (let k = 0; k < 6; k++) { m.quad(ring(foot, 0.014, k), ring(foot, 0.014, k + 1), ring(tip, 0.014, k + 1), ring(tip, 0.014, k), pole); m.tri(ring(tip, 0.024, k), ring(tip, 0.024, k + 1), tip.map((x, i) => x - along[i] * 0.04), pole); }
  // The cloth: two steps a square, waves that run out from the pole, quicker as it is swung; its free corners fall
  const X = FLAG.across * 2, Y = FLAG.along * 2, light = rgb(PIT.flagLight), dark = rgb(PIT.flagDark);
  const cloth = Array.from({ length: X + 1 }, (_, i) => Array.from({ length: Y + 1 }, (_, j) => {
    const a = i / X, b = j / Y, r = Math.sin(a * 6.5 - t * (4 + 9 * speed) + b * 1.4) * (0.05 + 0.07 * speed) * a + Math.sin(a * 11 + b * 5 - t * 7) * 0.018 * a;
    return tip.map((x, k) => x + along[k] * (0.03 + b * FLAG.h) + fly[k] * a * FLAG.w * (1 - 0.06 * speed) + side[k] * r + (k === 2 ? -0.16 * a * a * (1 - 0.5 * speed) : 0));
  }));
  for (let i = 0; i < X; i++) for (let j = 0; j < Y; j++) {
    const c = ((i >> 1) + (j >> 1)) % 2 ? light : dark, a = cloth[i][j], b = cloth[i + 1][j], d = cloth[i + 1][j + 1], e = cloth[i][j + 1];
    m.quad(a, b, d, e, c); m.quad(a, e, d, b, c);
  }
  return m;
}
/** What stands by the line when the marshal is among those seen: the platform and the flag, one mesh in the world; or null. */
export function lineMesh(seen, t, dt) {
  const q = seen.find(k => k.p.job === 'marshal');
  if (!q) return null;
  const m = flagMesh(new Mesh(), q, t, dt);
  marshalStand(m, q.x, q.y, q.z - PLATFORM, q.h);
  return m;
}
