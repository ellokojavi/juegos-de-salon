/**
 * Twelve Yards: the ball and the goalkeeper's body (pure: no DOM, no clock, no Math.random; testable in node).
 *
 * Axes, in metres: x to the shooter's right, y toward the goal (the goal line is y = 0, the spot y = -11), z up.
 *
 *   shot   { x, z, v, c }  where it crosses the goal line, how fast it goes there (m/s) and its curl, -1 to 1: how far
 *                          its path bows to the right on the way. Four numbers, so a shot can be kept, sent and played
 *                          again exactly, from the other end of the pitch.
 *   dive   { x, z }        where the gloves go
 *
 *   kick(shot, { keeper }) → a play; step(play, dt) moves it on, `dive` and `steer` move its goalkeeper
 *   play.events            what happened since the last look: 'bounce' 'post' 'save' 'catch' 'goal' 'net' 'out'
 *   play.verdict           null until it is settled, then 'goal' 'great' (into a top corner) 'save' 'post' 'wide' 'over'
 */

/** The goal's inside: half its width and its height; 7.32 m wide in the rules, 6.4 here, so that it is bigger on an upright phone. */
export const GOAL = Object.freeze({ half: 3.2, high: 2.44, post: 0.06, spot: 11, deep: 1.9, slope: 0.36 });
export const BALL = 0.11;
const G = 9.8, DT = 1 / 240;
/** The widest a curled ball bows off the straight line, m. */
export const BOW = 1.05;
/** A goal counts as a great one this near a top corner. */
export const GREAT = Object.freeze({ x: 2.35, z: 1.6 });

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/* ---------------- The goalkeeper ---------------- */
/** `y` where he stands, `load` s pushing off before the gloves move, `speed` m/s of the gloves, `reach` how wide he gets. */
export const KEEPER = Object.freeze({ y: -0.35, load: 0.05, speed: 8.2, reach: 2.9, top: 2.5, stance: [0, 1.02], hips: 0.8, trunk: 0.5, arm: 0.66, leg: 0.86, hands: 0.15 });
/** What the ball meets: how thick each part is, m. */
const THICK = Object.freeze({ gloves: 0.17, arms: 0.08, trunk: 0.2, legs: 0.11 });

export function keeper({ speed = KEEPER.speed, load = KEEPER.load, help = 0 } = {}) {
  return { speed, load, help, x0: 0, eta: null, long: 0, goal: null, first: null, since: 0, p: 0, fall: 0, hands: [...KEEPER.stance], hips: [0, KEEPER.hips], up: [0, 1], leg: [0, -1], held: false, hold: 0, land: 0 };
}
/** Where the gloves can get to from where he stands (`x0`): nobody covers the very corner standing in the middle. */
export function reachable({ x, z }, x0 = 0) {
  const X = clamp(clamp(x, x0 - KEEPER.reach, x0 + KEEPER.reach), -GOAL.half - 0.1, GOAL.half + 0.1), most = mix(KEEPER.top, 2.2, smooth((Math.abs(X - x0) - 1) / 2));
  return { x: X, z: clamp(z, 0.14, most) };
}
/** How far to a side he may wait for the kick, m, how fast he shuffles there, m/s, and how soon he gets to that, m/s². */
export const SHUFFLE = Object.freeze({ most: 0.75, speed: 1.9, gain: 14 });
/** Before he goes for the ball he may move along his line, toward `x`. */
export function shuffle(k, x, dt) {
  if (k.goal) return;
  // (he gathers pace and loses it: nobody is at once at a run)
  const want = clamp((clamp(x, -SHUFFLE.most, SHUFFLE.most) - k.x0) * 9, -SHUFFLE.speed, SHUFFLE.speed), more = SHUFFLE.gain * dt; k.pace = (k.pace || 0) + clamp(want - (k.pace || 0), -more, more);
  const s = k.pace * dt; k.x0 += s; k.hands[0] += s; k.hips[0] += s;
}
/** He goes for a place: once in a play. He times it: with the ball still far (`eta`, s until it gets to him) he stretches to meet it, instead of lying there waiting. */
export function dive(k, to) {
  if (k.goal) return false;
  k.goal = reachable(to, k.x0); k.first = { ...k.goal }; k.since = 0; k.long = Math.max(0, (k.eta ?? 0) - k.load - 0.03);
  return true;
}
/** In the air he can still move the gloves, half a metre round where he first went, and only so fast. */
export function steer(k, to, dt) {
  if (!k.goal) return;
  const free = k.since < 0.13, want = reachable(to, k.x0);
  if (free) { k.goal = want; k.first = { ...want }; return; }
  const dx = want.x - k.first.x, dz = want.z - k.first.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, 0.5);
  const tx = k.first.x + dx / d * r - k.goal.x, tz = k.first.z + dz / d * r - k.goal.z, m = Math.hypot(tx, tz) || 1, s = Math.min(m, 3.5 * dt);
  k.goal = { x: k.goal.x + tx / m * s, z: k.goal.z + tz / m * s };
}
/** How long the gloves take from the stance to a place, s. */
export const timeTo = (k, { x, z }) => k.load + 0.08 + Math.hypot(x - k.x0, z - KEEPER.stance[1]) / k.speed;

export function stepKeeper(k, dt) {
  if (!k.goal) return k;
  k.since += dt; if (k.held) k.hold += dt;
  const g = k.goal, far = g.x - k.x0, side = Math.sign(far) || 1, D = Math.hypot(far, g.z - KEEPER.stance[1]);
  const long = Math.max(0.08 + D / k.speed, k.long), u = clamp((k.since - k.load) / long, 0, 1);
  // (a push, then steady, and a little slower at full stretch)
  k.p = u < 1 ? clamp(1.12 * u * (1 - 0.1 * u) * smooth(0.25 + u * 1.5), 0, 1) : 1;
  const wide = clamp(Math.abs(far) / 1.5, 0, 1);
  // The hips at full stretch: so far short of the gloves as a trunk and an arm are long
  const rise = smooth((g.z - 0.15) / 2.2), hz = mix(mix(0.5, 0.24, wide), mix(1.22, 1.16, wide), rise);
  const span = Math.sqrt(Math.max(0.02, (KEEPER.trunk + KEEPER.arm) ** 2 - Math.min(1.1, Math.abs(g.z - hz)) ** 2)), hx = g.x - side * Math.min(span, Math.abs(far) * 0.92);
  const late = k.since - k.load - long;
  k.fall = Math.max(0, late - 0.06);
  const drop = 0.5 * G * k.fall * k.fall;
  // (since his hips met the grass: a low dive is there at once)
  k.land = Math.max(0, k.fall - Math.sqrt(2 * Math.max(0, hz - 0.3) / G));
  // (what he brings takes him on a little more, and the grass stops him)
  const on = side * 0.34 * (1 - Math.exp(-5 * Math.max(0, late))) * wide;
  k.hands = [mix(k.x0, g.x, k.p) + on, Math.max(0.13, mix(KEEPER.stance[1], g.z, k.p) - drop)];
  k.hips = [mix(k.x0, hx, k.p * k.p * (2 - k.p)) + on, Math.max(wide > 0.45 ? 0.2 : 0.62, mix(KEEPER.hips, hz, smooth(k.p)) - drop)];
  // Which way his body points, hips to head: upright at the start, along the dive at its end
  const ax = k.hands[0] - k.hips[0], az = k.hands[1] - k.hips[1], al = Math.hypot(ax, az) || 1, w = smooth(k.p * 1.3) * mix(0.25, 1, wide);
  let ux = mix(0, ax / al, w), uz = mix(1, az / al, w); const l = Math.hypot(ux, uz) || 1;
  ux /= l; uz /= l; k.up = [ux, uz];
  let lx = mix(0, -ux, w), lz = mix(-1, -uz, w); const m = Math.hypot(lx, lz) || 1;
  k.leg = [lx / m, lz / m];
  return k;
}
const near = (p, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  const q = [a[0] + dx * t, a[1] + dz * t];
  return { q, d: Math.hypot(p[0] - q[0], p[1] - q[1]) };
};
/** The part of him a ball at [x, z] meets, and how squarely (0 a graze, 1 full), or null. */
export function touches(k, at) {
  const sh = [k.hips[0] + k.up[0] * KEEPER.trunk, k.hips[1] + k.up[1] * KEEPER.trunk], side = [-k.up[1] * KEEPER.hands, k.up[0] * KEEPER.hands];
  const parts = [
    ['gloves', [k.hands[0] - side[0], k.hands[1] - side[1]], [k.hands[0] + side[0], k.hands[1] + side[1]], THICK.gloves + k.help],
    ['trunk', k.hips, [sh[0] + k.up[0] * 0.2, sh[1] + k.up[1] * 0.2], THICK.trunk],
    ['arms', sh, k.hands, THICK.arms],
    ['legs', k.hips, [k.hips[0] + k.leg[0] * KEEPER.leg, Math.max(0.05, k.hips[1] + k.leg[1] * KEEPER.leg)], THICK.legs],
  ];
  let best = null;
  for (const [part, a, b, r] of parts) {
    const { q, d } = near(at, a, b), full = 1 - d / (r + BALL);
    if (full > 0 && (!best || full > best.full)) best = { part, full, q };
  }
  return best;
}

/* ---------------- The ball ---------------- */
/** A play: the ball struck, and whoever guards the goal. */
export function kick(shot, { guard = keeper() } = {}) {
  const T = GOAL.spot / shot.v, bow = clamp(shot.c || 0, -1, 1) * BOW, ax = -8 * bow / (T * T), low = shot.z <= 0.32;
  const Z = Math.max(BALL, shot.z);
  return {
    shot, T, t: 0, left: 0, k: guard, p: [0, -GOAL.spot, BALL], v: [shot.x / T - ax * T / 2, shot.v, low ? 0 : (Z - BALL + G * T * T / 2) / T], ax, low,
    touched: null, wood: false, free: false, crossed: null, over: false, verdict: null, still: 0, events: [], spin: [0, 0],
  };
}
/** Where a ball seen for `t` s would cross the line if it flew straight on: what whoever reads it sees. */
export function readAt(shot, t) {
  const q = kick(shot), T = q.T, s = clamp(t, 0.02, T), x = q.v[0] * s + q.ax * s * s / 2, vx = q.v[0] + q.ax * s;
  return { x: x + vx * (T - s), z: Math.max(BALL, shot.z) };
}

/** Moves the play on by `dt` s, in steps of 1/240 so that it ends the same on any phone. */
export function step(q, dt) {
  q.left += Math.min(dt, 0.1);
  while (q.left >= DT) { q.left -= DT; tick(q); }
  return q;
}
function settle(q, verdict) { if (!q.verdict) { q.verdict = verdict; q.events.push(verdict === 'goal' || verdict === 'great' ? 'goal' : verdict === 'save' ? 'save' : 'out'); } }
function tick(q) {
  const { p, v, k } = q;
  q.t += DT;
  k.eta = q.T * (1 + KEEPER.y / GOAL.spot) - q.t;
  stepKeeper(k, DT);
  if (k.held) {
    // Held: it goes where the gloves go
    p[0] += (k.hands[0] - p[0]) * 0.35; p[2] += (k.hands[1] - p[2]) * 0.35; p[1] += (KEEPER.y - 0.16 - p[1]) * 0.35; v[0] = v[1] = v[2] = 0;
    return;
  }
  const y0 = p[1];
  if (!q.free) v[0] += q.ax * DT;
  const rolling = (q.low && !q.free) || (p[2] <= BALL + 0.004 && Math.abs(v[2]) < 0.5);
  if (!rolling) v[2] -= G * DT; else { p[2] = BALL; v[2] = 0; if (q.free) { v[0] *= 1 - 1.1 * DT; v[1] *= 1 - 1.1 * DT; } }
  for (let i = 0; i < 3; i++) p[i] += v[i] * DT;
  if (p[2] < BALL) { p[2] = BALL; if (v[2] < -0.5) { if (v[2] < -1.5) q.events.push('bounce'); v[2] *= -0.55; v[0] *= 0.85; v[1] *= 0.85; } else v[2] = 0; }

  // The goalkeeper: where his body is as the ball goes by
  if (!q.touched && !q.crossed && y0 < KEEPER.y + 0.1 && p[1] > KEEPER.y - 0.3 && v[1] > 0) {
    const hit = touches(k, [p[0], p[2]]);
    if (hit) {
      const fast = Math.hypot(...v), nx = p[0] - hit.q[0], nz = p[2] - hit.q[1], n = Math.hypot(nx, nz) || 1, firm = clamp(hit.full * (hit.part === 'gloves' ? 2.4 : 1.8), 0.18, 1);
      q.touched = { ...hit, fast, firm, t: q.t }; q.free = true;
      if (hit.part === 'gloves' && hit.full > 0.42 && fast < 19.5) { k.held = true; q.events.push('catch'); settle(q, 'save'); return; }
      q.events.push('parry');
      const out = Math.sign(p[0]) || 1;
      v[1] *= 1 - firm * 1.4; v[0] = v[0] * 0.5 + nx / n * 3 + out * 2.6 * firm; v[2] = Math.max(0, v[2] * 0.4) + nz / n * 2.2 + 1.6 * firm;
    }
  }
  wood(q);
  if (q.crossed !== 'in' && y0 < BALL && p[1] >= BALL) {
    const inside = Math.abs(p[0]) < GOAL.half && p[2] < GOAL.high;
    q.free = true;
    if (inside) { q.crossed = 'in'; settle(q, !q.touched && Math.abs(p[0]) > GREAT.x && p[2] > GREAT.z ? 'great' : 'goal'); }
    else if (!q.crossed) { q.crossed = 'by'; settle(q, q.touched ? 'save' : q.wood ? 'post' : p[2] >= GOAL.high && Math.abs(p[0]) < GOAL.half + 0.4 ? 'over' : 'wide'); }
  }
  if (q.crossed === 'in') net(q);
  else if (p[1] > 4.9 && v[1] > 0 && p[2] < 1.1) { v[1] *= -0.35; p[1] = 4.9; q.events.push('bounce'); }   // the boards
  // Turned back, or stopped before the line: nobody can score it now
  if (!q.verdict && (q.touched || q.wood) && (v[1] < 0.4) && p[1] < -0.02) { q.still += DT; if (q.still > 0.1) settle(q, q.touched ? 'save' : 'post'); }
  if (!q.verdict && q.t > 4) settle(q, q.touched ? 'save' : 'wide');
}
/** The two posts and the bar: round, so a ball leaves them by where it met them. */
function wood(q) {
  const { p, v } = q, R = BALL + GOAL.post;
  const bounce = (n, d) => {
    const vn = n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
    for (let i = 0; i < 3; i++) p[i] += n[i] * (R - d);
    if (vn >= 0) return;
    for (let i = 0; i < 3; i++) v[i] -= 1.62 * vn * n[i];
    q.free = true; q.wood = true; q.events.push('post');
  };
  if (p[2] < GOAL.high + 2 * GOAL.post) for (const s of [-1, 1]) {
    const dx = p[0] - s * (GOAL.half + GOAL.post), d = Math.hypot(dx, p[1]);
    if (d < R) bounce([dx / (d || 1), p[1] / (d || 1), 0], d);
  }
  if (Math.abs(p[0]) < GOAL.half + 2 * GOAL.post) {
    const dz = p[2] - GOAL.high - GOAL.post, d = Math.hypot(dz, p[1]);
    if (d < R) bounce([0, p[1] / (d || 1), dz / (d || 1)], d);
  }
}
/** How deep the net hangs at a height. */
export const netAt = z => GOAL.deep - GOAL.slope * z;
/** The net: it gives, takes the speed away (just enough that it does not throw the ball back out) and lets it drop. */
function net(q) {
  const { p, v } = q, back = p[1] + BALL - netAt(p[2]), side = Math.abs(p[0]) + BALL - GOAL.half, roof = p[2] + BALL - GOAL.high;
  let hit = false;
  if (back > 0) { v[1] -= (back * 420 + v[1] * 42) * DT; hit = true; }
  if (side > 0 && p[1] > 0.1) { v[0] -= (Math.sign(p[0]) * side * 420 + v[0] * 42) * DT; hit = true; }
  if (roof > 0) { v[2] -= (roof * 420 + v[2] * 42) * DT; hit = true; }
  if (hit) { v[0] *= 1 - 5 * DT; v[2] *= 1 - 3 * DT; if (!q.netted) { q.netted = { at: [...p], t: q.t, v: Math.hypot(...v) }; q.events.push('net'); } }
}
/** The whole play at once, for the tests and the phone's own sums. */
export function run(shot, { guard = keeper(), at = null, to = null } = {}) {
  const q = kick(shot, { guard });
  if (to && at < 0) { dive(guard, to); for (let t = at; t < 0; t += DT) stepKeeper(guard, DT); }
  while (!q.verdict && q.t < 5) { if (to && at >= 0 && q.t >= at) dive(guard, to); tick(q); }
  return q;
}
