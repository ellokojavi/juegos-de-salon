/**
 * Drift: the engine (C-2, docs/rally/v2/handling.md). A pure state machine: the car, the track, its
 * lines, the clock and the autopilot, in plain numbers. It knows nothing about how the game is drawn,
 * touched or timed: no DOM, no canvas, no clock of its own, no Math.random.
 *
 * Axes and angles, for the engine and every scene: metres, seconds, radians. x grows east, y grows
 * north (up the map). An angle is measured from +x, counter-clockwise, so a car going north has
 * th = π/2 and its forward vector is (cos th, sin th); its left is (−sin th, cos th). Steering +1 turns
 * right (clockwise), −1 left.
 *
 * **The car (v2, the owner, 2026-12-01: the arcade turn).** It has a direction of travel `th`, a speed
 * `v` along it, and a heading `h` that is only what is drawn and heard (the nose leans into a bend,
 * and leads it in a drift). There is no sideways velocity: the wheel asks for a share of what the
 * tyres hold at that speed (`lat`), and gets it. A finger down is full throttle (`go`); the top speed
 * is low (`top`) and most of a lap is driven near it. Turning costs a little speed (`scrub`); with the
 * thumb centred the car turns back along the road by itself (`assist`), and it can never be turned
 * more than `offMost` away from the road's direction. The tyres take a moment to swap sides (`car.turn`, the
 * turn they give, eases to what the wheel asks over `swapTime` while the car's weight, `car.load`,
 * still leans the other way; over `gripTime` otherwise), so a counter-steer started early, as a rally driver does, does not swing the car at once.
 *
 * **The drift and its turbo.** Held past `autoDrift` of full lock at speed for `autoHold` s, the car
 * drifts by itself; a second finger (`drift`) starts it at once and charges it faster. In a drift
 * (`car.drifting`: 1 left, −1 right) the tyres hold more (`driftGrip`), the nose leads the travel
 * (`driftAngle`) and it costs `driftDrag`. While it lasts `g.drift` charges through three levels
 * (`driftLevels` s). It ends when the wheel is centred or turned out of it for 0.2 s, or the car slows;
 * with the throttle down the level reached fires the turbo: `g.boost` s past the top speed
 * (`turboTime`, `boostTop`, `boostAccel`), `g.boostLevel` saying which. A barrier ends it with nothing.
 * Events: `drift`, `charge`, `turbo`, `lost`.
 *
 * **The streak** (the owner, 2026-12-01: «algún otro tipo de incentivo»): turbos fired one after another
 * with no hit on the barrier between them make a streak (`g.streak`), and each turbo of it burns longer:
 * × (1 + `streakStep` × the turbos before it, up to `streakMax` of them). A hit ends it.
 * Events: `streakLost`.
 *
 * **What lies on the road** (pickups.js): boost pads, taken once a lap by driving over them, that fire the
 * turbo for the pad's seconds (`padTurbo`; level 1's look on a short pad, level 3's on a long one). The
 * race clock, the one the player reads and the medals count, is `raceTime(g)`: the steps' clock `g.t`,
 * the time the car crossed the line (since 2026-12-02 nothing takes seconds off it).
 * Events: `pickup`.
 *
 * **The kerb and the barrier.** Beside the road runs a kerb `kerb` m wide (a wheel on it drags) and
 * then a barrier, both sides, the whole lap. The barrier is not stored: it is the car's distance from
 * the centreline (`g.side`) against the road's half width. A car into it keeps the speed it has along
 * it, less what the hit costs (`wallMu`, `wallFlat`, `hardLoss`), leaves it at `wallOut`, and goes on:
 * a mistake costs time, never the run. There is no off-road, no penalty and no reverse. As a safety
 * net, a car nearly stopped with the throttle down for `rescueAfter` s is put back on the centreline,
 * rolling (`rescue`).
 * Events: `scrape`, `crash` (a hard hit), `rescue`.
 *
 * **Narrow stretches and fords** (the rally turn, 2026-12-01). A stage's `narrow: [{ s, len }]` closes
 * the road to `NARROW` m round `s` (a bridge), easing in and out over `NARROW_TAPER` m: the kerb and
 * the barrier follow each point's own width (`p.w`). Its `fords: [{ s, len }]` are where a stream
 * crosses under the road: a small stone bridge over a culvert, the road humped over it (relief.js
 * `hump`), dry (the owner, 2026-12-03: «parecieran ser unas pozas que no tienen mucho sentido. Quizás
 * hacer un pequeño bump a modo de puente y eliminar el agua de la pista»; until then water across the
 * road, which dragged a car wading it, `fordDrag`, and splashed).
 *
 * The road rises and falls (relief.js): uphill takes speed and downhill gives it (`slope`), and over a
 * crest or a ramp taken fast the car flies (`car.air`): `car.z` is its height above the ground under it,
 * `car.e` the ground's height there, `car.vz` its own vertical speed. In the air it steers a little.
 *
 * A lap is cut by lines (`track.gates`, the last one the finish; on a circuit, the start line itself),
 * crossed from barrier to barrier: none can be missed. Events: `gate`, `lap`, `finish`.
 *
 * The caller runs `step` in a fixed-step accumulator (`run` does it): the same inputs give the same
 * run on a 60 Hz and a 120 Hz screen, and a slow phone plays in slow motion, never a different time.
 */

import { relief, heightAt, gradeAt } from './relief.js';
import { place as placePickups, collect } from './pickups.js';
import { profileOf } from './profiles.js';

/** The fixed step: 1/120 s. */
export const STEP = 1 / 120;

/**
 * Everything worth tuning by playing, in one object the lab's tuning panel changes live. One set for
 * both views. Each value's range is in docs/rally/v2/handling.md §2.
 */
export const TUNING = {
  top: 44,                // m/s on the flat with no turbo
  accel: 14,              // m/s² from rest, falling to 0 at the top as 1 − (v/top)²
  brake: 30,              // m/s² at full brake
  coast: 6,               // m/s² with no finger down
  lat: 22,                // m/s² sideways the tyres hold
  rMin: 10,               // m: the tightest turn at walking pace
  offMost: 35,            // degrees: the most the car's travel may turn away from the road's direction (60 until the player agent, 2026-12-01: full lock from the line met the barrier square and stopped dead)
  assist: 0.6,            // 1/s: how fast the car turns back along the road with the thumb centred (1.2 until a tester, 2026-12-01: «no hay mucha optimización»: the car drove itself, a thumb that never steered still finished)
  scrub: 3,               // m/s² at full lock at the top speed
  steerTime: 0.1,         // s from centre to full lock
  gripTime: 0,            // s the tyres take to bite into a turn from straight (0: at once, the turn-in stays crisp; 0.06 and more drove the simulated drivers into the barrier)
  swapTime: 0.3,          // s they take to swap sides, from a turn one way to the other (the car's weight crossing over; a tester, 2026-12-02: «anticipo la curva doblando pal otro lado… pero dobla inmediato, entonces choco al otro lado»)
  gripAngle: 4,           // degrees the nose leans into a bend without drifting (a look)
  driftGrip: 1.4,         // lat × this in a drift
  driftDrag: 1.5,         // m/s² a drift costs
  driftAngle: 22,         // degrees: the nose's lead at full lock in a drift
  autoDrift: 0.8,         // the share of full lock that starts a drift by itself…
  autoHold: 0.25,         // …held this many s, above autoSpeed × top
  autoSpeed: 0.5,
  letGo: 0.25,            // the share of full lock under which a drift lets go (held 0.2 s), and fires its turbo
  autoRate: 0.6,          // how fast an automatic drift charges against one started by hand
  driftLevels: [0.45, 1.0, 1.7],   // s of charge to each level
  turboTime: [0.5, 1.1, 2.0],      // s the turbo burns at each level (the full drift pays most: [0.6, 1.0, 1.5] until 2026-12-01)
  boostTop: 1.28,         // top × this while the turbo burns (1.2 until 2026-12-01)
  boostAccel: 26,         // m/s² of extra push while it burns (22 until 2026-12-01)
  padTop: 1.45,            // top × this while a pad's push lasts (`g.pad`): stronger than a drift's turbo, so a pad is felt (the owner, 2026-12-05)
  padAccel: 45,           // m/s² of extra push while it lasts
  kerb: 1.5,              // m of kerb between the road's edge and the barrier
  kerbDrag: 2,            // m/s² with a wheel on the kerb
  kerbGrip: 0.9,          // lat × this on the kerb
  wallMu: 0.8,            // speed lost per m/s of speed into the barrier (1, then 0.6 with offMost, then 0.8 since a tester, 2026-12-01: «cuando uno choca… no sé si baja la velocidad lo suficiente»)
  wallFlat: 0.3,          // the share of the speed a hit costs (in full from wallFull m/s into it; 0.2 until 2026-12-01)
  wallFrom: 1,            // m/s into the barrier under which a touch is only a scrape
  wallFull: 6,
  hardVn: 12,             // a hit harder than this m/s…
  hardLoss: 0.35,         // …costs this share more
  wallDrag: 8,            // m/s² while the car slides along the barrier (5 until 2026-12-01)
  stun: 0.6,              // s without throttle after a full hit (0.35 until 2026-12-01)
  wallOut: 0.05,          // rad the car leaves the barrier at
  airSteer: 0.3,          // the share of the steering the car keeps in the air
  rampLift: 0.18,         // a ramp throws the car up at this share of its forward speed, m/s per m/s
  gravity: 12,            // m/s² in the air (a little more than the Earth's: shorter, livelier jumps)
  slope: 9.8,             // m/s² per unit of grade: what a hill takes going up and gives going down
  rescueAfter: 2,         // s nearly stopped with the throttle down before the car is put back on the road
  rescueSpeed: 12,        // m/s it is put back at
  streakStep: 0.2,        // a streak's turbo burns this share longer for each turbo before it…
  streakMax: 3,           // …counting this many at most (× 1.6)
};
/** The values as shipped, to compare a tuned run against and to put back. */
export const DEFAULT_TUNING = Object.freeze({ ...TUNING });

export const CAR_LENGTH = 4.2;
export const CAR_WIDTH = 1.8;
/** The centreline is sampled every this many metres. */
export const SAMPLE = 2;
/** The road's width, m: the same everywhere. */
export const ROAD_WIDTH = 12;
/** A narrow stretch's width, m (a bridge), and how far the road eases to it at each end, m. */
export const NARROW = 8, NARROW_TAPER = 16;
/** A ford's length along the road when the stage gives none, m. */
export const FORD_LEN = 14;
/** How far before its end an open stage's finish line stands, m, when the stage gives no `runout`. */
export const RUNOUT = 6;
/** How far the road eases from one piece's curvature into the next: two passes of a box this many
 *  points either side (about 2 × 2 × EASE × SAMPLE m from the first change to the full bend). */
export const EASE = 6;
/** How far the car is searched for along the centreline each step, in points either side. */
const SEARCH = 12;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const DEG = Math.PI / 180;

/* ------------------------------------------------------------------ */
/* The track                                                           */
/* ------------------------------------------------------------------ */

/**
 * Eases the road from one piece into the next (the owner, 2026-11-27: «pedazos que no están
 * orgánicamente conectados»): a straight met a bend at once, at its full curvature, like two cards laid
 * end to end. The turn of each step (k × ds) is spread by two passes of a box EASE points either side,
 * so the curvature ramps in and out as a driver's line does (close to a clothoid); every bend still
 * turns what its piece turns, a straight far from a bend stays exactly straight, and on a circuit the
 * spread wraps round the start. Then the road is laid again from those turns.
 */
function ease(pts, loop, EASE_N = EASE) {
  const n = pts.length, first = 1, N = n - 1;   // the steps are points 1..n-1 (each from the one before)
  const ds = pts.map((p, i) => (i ? p.s - pts[i - 1].s : 0));
  let dh = pts.map((p, i) => p.k * ds[i]);
  for (let pass = 0; pass < 2; pass++) {
    const out = dh.slice();
    for (let i = first; i < n; i++) {
      let sum = 0, w = 0;
      for (let d = -EASE_N; d <= EASE_N; d++) {
        let j = i + d;
        if (loop) j = first + (((j - first) % N) + N) % N;
        else if (j < first || j >= n) continue;
        sum += dh[j]; w++;
      }
      out[i] = sum / w;
    }
    dh = out;
  }
  let x = pts[0].x, y = pts[0].y, h = pts[0].h;
  for (let i = first; i < n; i++) {
    const p = pts[i], d = dh[i], k = ds[i] > 0 ? d / ds[i] : 0;
    if (d === 0) { x += Math.cos(h) * ds[i]; y += Math.sin(h) * ds[i]; }
    else { const hm = h + d / 2, chord = 2 * Math.sin(d / 2) / k; x += Math.cos(hm) * chord; y += Math.sin(hm) * chord; h += d; }
    Object.assign(p, { x, y, h, k });
  }
}

/**
 * Expands a stage's pieces (tracks.js) into its centreline: points every SAMPLE metres, each
 * `{ x, y, h, s, k, w }` (position, heading, distance from the start, curvature, road width), with the
 * relief's height `e` and grade `g`. The stage starts at (0, 0) facing north. The lines (`gates`) sit
 * at even distances; the last is the finish. A circuit is raced `laps` times: the lines are a lap's,
 * crossed again each lap, and only the last lap's finish ends the run. `walls` are the two barriers
 * as the scenes draw them: one point per centreline point, `kerb` m outside the road's edge.
 */
export function buildTrack(stage) {
  const pts = [];
  // (the road's width and grip, and what drags beside it, are its setting's: profiles.js; the rally's are ROAD_WIDTH and 1)
  const prof = profileOf(stage.setting), WIDE = prof.width;
  let x = 0, y = 0, h = Math.PI / 2, s = 0;
  const push = k => pts.push({ x, y, h, s, k, w: WIDE });
  push(0);
  for (const [kind, a, b] of stage.pieces) {
    const len = kind === 'S' ? a : a * b * DEG;
    const n = Math.max(1, Math.round(len / SAMPLE)), ds = len / n;
    const k = kind === 'S' ? 0 : (kind === 'L' ? 1 : -1) / a;
    for (let i = 0; i < n; i++) {
      if (k === 0) { x += Math.cos(h) * ds; y += Math.sin(h) * ds; }
      else {
        // Along the arc exactly: the chord at the mean heading
        const dh = k * ds, hm = h + dh / 2, chord = 2 * Math.sin(dh / 2) / k;
        x += Math.cos(hm) * chord; y += Math.sin(hm) * chord; h += dh;
      }
      s += ds;
      push(k);
    }
  }
  const length = s;
  ease(pts, !!stage.loop, prof.ease ?? EASE);
  // A circuit (`loop`) ends where it starts: its pieces turn a whole 360° and the generator solved
  // their straights so the road closes; what rounding and the easing leave open (a few metres in a
  // kilometre) is spread along the lap
  if (stage.loop) {
    const gx = pts.at(-1).x - pts[0].x, gy = pts.at(-1).y - pts[0].y;
    for (const p of pts) { p.x -= gx * p.s / length; p.y -= gy * p.s / length; }
  }
  const at = s0 => { let i = 0; while (i < pts.length - 1 && pts[i].s < s0) i++; return i; };
  // The narrow stretches: each point's own width (the scenes, the kerb and the barrier read `p.w`)
  const apart = (a, b) => { const d = Math.abs(a - b); return stage.loop ? Math.min(d, length - d) : d; };
  for (const n of stage.narrow || []) for (const p of pts) {
    const u = clamp(1 - (apart(p.s, n.s) - n.len / 2) / NARROW_TAPER, 0, 1);
    if (u > 0) p.w = Math.min(p.w, WIDE - (WIDE - Math.min(NARROW, WIDE)) * u * u * (3 - 2 * u));
  }
  const half = WIDE / 2 + TUNING.kerb;
  const gates = [];
  for (let i = 1; i <= stage.gates; i++) {
    // The finish sits a little before the end of the road; on a circuit it is the start line itself
    const idx = at((stage.loop ? length : length - (stage.runout ?? RUNOUT)) * i / stage.gates), p = pts[idx];
    gates.push({ i: idx, s: p.s, x: p.x, y: p.y, h: p.h, half });
  }
  // A ramp: a wedge across the whole road at `s` m
  const ramps = (stage.ramps || []).map(r => { const p = pts[at(r.s)]; return { x: p.x, y: p.y, h: p.h, s: p.s, half, len: 5 }; });
  // A ford: a stream under the road from `from` to `to` m (a humped bridge over it: relief.js `hump`)
  const fords = (stage.fords || []).map(f => { const len = f.len || FORD_LEN, p = pts[at(f.s)]; return { x: p.x, y: p.y, h: p.h, s: p.s, e: 0, len, from: p.s - len / 2, to: p.s + len / 2, half: p.w / 2 + TUNING.kerb }; });
  const narrow = (stage.narrow || []).map(n => ({ s: n.s, len: n.len }));
  const track = { id: stage.id, loop: !!stage.loop, laps: stage.loop ? Math.max(1, stage.laps || 1) : 1, setting: stage.setting || 'meadow', pts, length, gates, ramps, fords, narrow, grip: prof.grip, sand: prof.sand, tunnels: (stage.tunnels || []).map(n => ({ s: n.s, len: n.len })) };
  // The relief last: it keeps its jumps away from the ramps
  if (stage.relief !== false) relief(track); else { track.relief = []; for (const p of pts) { p.e = 0; p.g = 0; } }
  for (const f of fords) f.e = heightAt(track, f.s);
  walls(track);
  track.pickups = placePickups(track);
  return track;
}

/** The barriers' lines for the scenes: each side's, out where the pits open it (`opening`). */
function walls(track) {
  const wall = sd => track.pts.map(p => { const o = p.w / 2 + TUNING.kerb + opening(track, p.s, sd); return { x: p.x - Math.sin(p.h) * sd * o, y: p.y + Math.cos(p.h) * sd * o, e: p.e || 0 }; });
  track.walls = { left: wall(1), right: wall(-1) };
}

/**
 * The pits open the barrier (the owner, 2026-12-01: «las pits no debiesen tener barrera, porque
 * obviamente ahí es donde entra el vehículo»): along the hangar's front (`len` m round `s`) the barrier
 * on its `side` gives way to the apron, `out` m further from the road, and it bends out to it over
 * `taper` m each end. scenery.js finds the pits and calls this; a track without it has no opening.
 */
export function openPits(track, open) {
  track.open = open || null;
  walls(track);
}
/** How far out the barrier stands on side `sd` (1 left, −1 right) at `s` m round the lap, past its usual place, m. */
export function opening(track, s, sd) {
  const o = track.open;
  if (!o || o.side !== sd) return 0;
  let d = Math.abs(s - o.s);
  if (track.loop) d = Math.min(d, track.length - d);
  const u = (d - o.len / 2) / o.taper;
  return u <= 0 ? o.out : u >= 1 ? 0 : o.out * (1 - u * u * (3 - 2 * u));
}

/** The nearest centreline point to (x, y), searched around `from` (round the line on a circuit). */
function nearest(track, x, y, from) {
  const P = track.pts, n = P.length;
  let best = from, bd = Infinity;
  for (let k = -SEARCH; k <= SEARCH; k++) {
    const i = track.loop ? ((from + k) % n + n) % n : from + k;
    if (i < 0 || i >= n) continue;
    const dx = P[i].x - x, dy = P[i].y - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/** Where (x, y) is against point p: `along` the road from it and `side` to its left (m). */
function frame(p, x, y) {
  const dx = x - p.x, dy = y - p.y, c = Math.cos(p.h), s = Math.sin(p.h);
  return { along: dx * c + dy * s, side: -dx * s + dy * c };
}

/* ------------------------------------------------------------------ */
/* A run                                                               */
/* ------------------------------------------------------------------ */

/** The saved runs' version: a run saved by an older engine is not resumed (game.js). */
export const RUN_VERSION = 8;   // 8 since the circuits were drawn again, longer (2026-12-05); 7 7 since the pads add to the turbo and sit at the bends' exits (2026-12-04); 3 since two laps (2026-12-01); 4 since the circuits were drawn again with fords and bridges; 5 since the pads push (2026-12-02); 6 since a ford is a humped bridge (2026-12-03)

/**
 * A new run on `track` (from buildTrack). `mode`: 'ready' waits for the first throttle to start the
 * clock; 'demo' drives with the clock off (the cover).
 */
export function newGame({ track, mode = 'ready' }) {
  const p = track.pts[0];
  const car = { x: p.x, y: p.y, h: p.h, th: p.h, v: 0, vx: 0, vy: 0, lead: 0, steer: 0, turn: 0, load: 0, throttle: 0, brake: 0, surface: 'road', slip: 0, speed: 0, px: p.x, py: p.y, ph: p.h, z: 0, vz: 0, air: false, airT: 0, e: heightAt(track, 0), w: 0, drifting: 0, scraping: 0, stun: 0, grip: track.grip || 1 };
  return {
    v: RUN_VERSION, track, car, mode,
    t: 0, gate: 0, lap: 0, lapStart: 0, lapTimes: [], splits: [],
    idx: 0, progress: 0, side: 0, events: [],
    boost: 0, boostLevel: 0, drift: 0, driftLevel: 0, hold: 0, letGo: 0, rate: 1,
    touches: 0, hitCool: 0, stall: 0, rescues: 0,
    taken: [], streak: 0,
  };
}

/** The input when nobody touches anything. */
export const IDLE = Object.freeze({ steer: 0, go: false, brake: 0, drift: false });

/** The most the car can turn (rad/s) at speed `v`: what the tyres hold, or the tightest turn when slow. */
export const mostTurn = (car, v) => Math.min(TUNING.lat * (car.grip || 1) * (car.surface === 'kerb' ? TUNING.kerbGrip : 1) * (car.drifting ? TUNING.driftGrip : 1) / Math.max(v, 1), v / TUNING.rMin);

/** One fixed step of STEP seconds. Pushes what happened to `g.events`; the caller empties it. */
export function step(g, input = IDLE) {
  const T = TUNING, dt = STEP, car = g.car, track = g.track;
  let { steer = 0, go = false, brake = 0, drift = false } = input || IDLE;
  // Past the finish the car brakes to a stop, unless the pits' driver has the wheel (finale.js)
  if (g.mode === 'done' && !input?.park) { steer = 0; go = false; brake = 0.6; drift = false; }
  if (g.mode === 'ready' && go) { g.mode = 'play'; g.events.push({ type: 'start' }); }
  if (g.mode === 'ready') { go = false; brake = 1; }
  car.px = car.x; car.py = car.y; car.ph = car.h;
  brake = clamp(brake, 0, 1); go = !!go && brake === 0;

  // 1. The steering eases toward the thumb
  const rate = dt / Math.max(0.01, T.steerTime);
  car.steer += clamp(clamp(steer, -1, 1) - car.steer, -rate, rate);
  car.throttle = go ? 1 : 0; car.brake = brake;
  g.boost = Math.max(0, g.boost - dt); g.pad = Math.max(0, (g.pad || 0) - dt); car.stun = Math.max(0, car.stun - dt); g.hitCool = Math.max(0, g.hitCool - dt);

  // In the air: it flies on, steering a little, falls, and lands where it lands (no harm done)
  if (car.air) {
    car.th = wrap(car.th - car.steer * mostTurn(car, car.v) * T.airSteer * dt);
    car.vx = Math.cos(car.th) * car.v; car.vy = Math.sin(car.th) * car.v;
    car.x += car.vx * dt; car.y += car.vy * dt;
    car.lead *= Math.exp(-dt / 0.15); car.h = wrap(car.th + car.lead);
    car.slip = 0; car.speed = car.v; car.scraping = 0;
    locate(g);
    barrier(g);
    const e = heightAt(track, g.progress);
    car.z += car.vz * dt - (e - car.e); car.vz -= T.gravity * dt; car.e = e; car.airT += dt;
    if (car.z <= 0) {
      const w = groundSpeed(g);
      g.events.push({ type: 'land', impact: Math.round(Math.max(0, w - car.vz) * 10) / 10, t: Math.round(car.airT * 100) / 100 });
      car.z = 0; car.vz = 0; car.air = false; car.w = w; car.airT = 0;
    }
    collect(g, sec => padTurbo(g, sec));
    lines(g);
    if (g.mode === 'play') g.t += dt * 1000;
    return;
  }

  // 2. The speed: the brake, the throttle (a finger down), or coasting; then the hill
  const boosting = g.boost > 0;
  if (brake > 0.3 && boosting) { g.boost = 0; g.boostLevel = 0; g.pad = 0; }   // braking ends the turbo (a pad's push too)
  const padding = g.pad > 0, top = T.top * (padding ? T.padTop : g.boost > 0 ? T.boostTop : 1);
  let v = car.v;
  if (brake > 0) v -= T.brake * brake * dt;
  else if (go && car.stun === 0) v += (T.accel * Math.max(0, 1 - (v / top) ** 2) + (padding ? T.padAccel * Math.max(0, 1 - v / top) : g.boost > 0 ? T.boostAccel * Math.max(0, 1 - v / top) : 0)) * dt;
  else if (!go) v -= T.coast * dt;
  const p0 = track.pts[g.idx];
  if (v > 0 || go) v -= T.slope * gradeAt(track, g.progress) * Math.cos(car.th - p0.h) * dt;
  if (v > top) v -= (v - top) * 2 * dt;
  v = Math.max(0, v);

  // 3. The drift: starts, charges, or ends (firing its turbo)
  drifting(g, go, !!drift, v, dt);

  // 4. The turn: the wheel asks for a share of what the tyres hold; centred, the car turns back along the road.
  // The tyres take a moment to give it (`gripTime`), and longer while the car's weight still leans the
  // other way (`car.load`, the turn of the last `swapTime` s): a turn swapped from one side to the other
  // builds up over `swapTime`, however fast the wheel came across
  const most = mostTurn(car, v);
  const ask = -car.steer * most + T.assist * wrap(p0.h - car.th) * (1 - Math.abs(car.steer)) * Math.min(1, v / 10);
  car.turn = car.turn || 0; car.load = car.load || 0;   // (a run saved before the tyres took their moment has none)
  const against = clamp(-Math.sign(ask) * car.load / Math.max(0.5 * most, 1e-3), 0, 1);
  const lag = T.gripTime + (T.swapTime - T.gripTime) * against;
  car.turn += (ask - car.turn) * (lag > 0 ? 1 - Math.exp(-dt / lag) : 1);
  car.turn = clamp(car.turn, -Math.max(most, Math.abs(ask)), Math.max(most, Math.abs(ask)));
  car.load += (car.turn - car.load) * (T.swapTime > 0 ? 1 - Math.exp(-dt / T.swapTime) : 1);
  car.th = wrap(car.th + car.turn * dt);
  // (never more than `offMost` off the road's own direction: the car cannot be turned round, so no
  // thumb held at full lock from the line ends up facing back)
  const off = wrap(car.th - p0.h), offMost = T.offMost * DEG;
  if (Math.abs(off) > offMost) { car.th = wrap(p0.h + Math.sign(off) * offMost); if (car.turn * off > 0) car.turn = 0; }

  // 5. What turning, drifting and the kerb cost
  v = Math.max(0, v - (T.scrub * car.steer * car.steer * v / T.top + (car.drifting ? T.driftDrag : 0) + (car.surface === 'kerb' ? T.kerbDrag * (g.track.sand || 1) : 0) + (car.scraping ? T.wallDrag : 0)) * dt);

  // 6. Move, and find the car on the road
  car.v = v;
  car.vx = Math.cos(car.th) * v; car.vy = Math.sin(car.th) * v;
  car.x += car.vx * dt; car.y += car.vy * dt;
  locate(g);

  // 7. The kerb and the barrier
  barrier(g);

  // 8. The heading, which is only a look: the nose leans into a bend, and leads it in a drift
  const lead = car.drifting ? car.drifting * T.driftAngle * DEG * (0.6 + 0.4 * Math.abs(car.steer)) : -car.steer * T.gripAngle * DEG * Math.min(1, car.v / T.top);
  car.lead += (lead - car.lead) * (1 - Math.exp(-dt / (car.drifting ? 0.15 : 0.2)));
  car.h = wrap(car.th + car.lead);
  car.speed = car.v; car.slip = car.v * Math.abs(Math.sin(car.lead));

  // 9. The crests and the ramps, the lines, the rescue, the clock
  car.e = heightAt(track, g.progress);
  const gw = groundSpeed(g);
  // Over a crest: when the ground falls away faster than the car can fall, the car leaves it
  if (car.w - gw > T.gravity * dt * 1.02 && car.speed > 8) {
    car.air = true; car.z = 0; car.vz = car.w - T.gravity * dt;
    g.events.push({ type: 'jump', speed: car.speed, crest: true });
  }
  car.w = gw;
  for (const r of track.ramps) {
    const now = frame(r, car.x, car.y), before = frame(r, car.px, car.py);
    const fwd = car.vx * Math.cos(r.h) + car.vy * Math.sin(r.h);
    // Over its lip going forward: up it goes
    if (before.along < 0 && now.along >= 0 && Math.abs(now.side) <= r.half && fwd > 5) {
      car.vz = car.w + fwd * T.rampLift; car.z = 0.01; car.air = true;
      g.events.push({ type: 'jump', speed: fwd });
    }
  }
  if (car.air && car.drifting) endDrift(g, go);
  collect(g, sec => padTurbo(g, sec));
  lines(g);
  rescue(g, go, dt);
  if (g.mode === 'play') g.t += dt * 1000;
}

/** A pad driven over (pickups.js): `sec` s of turbo on top of what burns (up to PAD_CAP), a link of the streak; level 1's look on a short pad, level 3's on a long one. */
export function padTurbo(g, sec) {
  // Added to what burns already, up to PAD_CAP s, and one more link of the streak (the review of 2026-12-04:
  // taking the larger of the two, a pad on a drift's turbo paid the expert nothing)
  g.streak = (g.streak || 0) + 1;
  const burn = sec * (1 + TUNING.streakStep * Math.min(TUNING.streakMax, g.streak - 1));
  g.boost = Math.min(PAD_CAP, Math.max(g.boost, 0) + burn); g.pad = Math.min(PAD_CAP, (g.pad || 0) + burn); g.boostLevel = Math.max(g.boostLevel, sec < 1.8 ? 1 : 3);
}
/** The most turbo a pad tops up to, s. */
export const PAD_CAP = 3;

/** The level a charge of `t` s has reached: 0 (none yet) to 3. */
export const levelOf = t => TUNING.driftLevels.filter(x => t >= x).length;
/** Where the car is going (radians). */
export const travelOf = car => car.th;
/** The car's slide angle (radians, signed): its heading against its travel. */
export const slideAngle = car => car.lead;

/** The drift (see the header): starts it, charges it, or ends it. */
function drifting(g, go, hand, v, dt) {
  const T = TUNING, car = g.car, steer = car.steer;
  if (g.mode !== 'play') { car.drifting = 0; g.drift = 0; g.driftLevel = 0; g.hold = 0; return; }
  if (!car.drifting) {
    const hard = Math.abs(steer) > T.autoDrift && v > T.autoSpeed * T.top;
    g.hold = hard ? g.hold + dt : 0;
    const byHand = hand && Math.abs(steer) > 0.3 && v > 0.4 * T.top;
    if (g.hold > T.autoHold || byHand) {
      car.drifting = steer > 0 ? -1 : 1; g.drift = 0; g.driftLevel = 0; g.letGo = 0; g.rate = byHand ? 1 : T.autoRate;
      g.events.push({ type: 'drift', dir: car.drifting, auto: !byHand });
    }
    return;
  }
  // A second finger during an automatic drift charges it as one started by hand, from then on
  if (hand) g.rate = 1;
  g.drift += dt * g.rate;
  const lv = levelOf(g.drift);
  if (lv > g.driftLevel) { g.driftLevel = lv; g.events.push({ type: 'charge', level: lv }); }
  g.letGo = Math.abs(steer) < T.letGo || Math.sign(-steer) !== car.drifting ? g.letGo + dt : 0;
  if (g.letGo > 0.2 || v < 0.35 * T.top) endDrift(g, go);
}

/** A drift's end: with `fire` (the throttle down) the level reached is the turbo; else the charge is lost. */
function endDrift(g, fire) {
  const level = g.driftLevel;
  g.car.drifting = 0; g.hold = 0; g.drift = 0; g.driftLevel = 0;
  if (level && fire) {
    g.streak = (g.streak || 0) + 1;
    g.boost = TUNING.turboTime[level - 1] * (1 + TUNING.streakStep * Math.min(TUNING.streakMax, g.streak - 1)); g.boostLevel = level;
    g.events.push({ type: 'turbo', level, streak: g.streak });
  }
  else if (level) g.events.push({ type: 'lost', level });
}

/** The kerb under a wheel, and the barrier: the car slides along it, losing what the hit costs. */
function barrier(g) {
  const T = TUNING, car = g.car, p = g.track.pts[g.idx];
  const sg = Math.sign(g.side) || 1, a = Math.abs(g.side);
  const edge = p.w / 2 - CAR_WIDTH / 2, half = p.w / 2 + T.kerb - CAR_WIDTH / 2 + opening(g.track, p.s, sg);
  car.surface = a > edge && a < p.w / 2 + T.kerb ? 'kerb' : 'road';
  car.scraping = 0;
  if (a <= half - 0.1) return;
  car.scraping = car.air ? 0 : sg;
  if (a <= half) return;
  // (where the road narrows to a bridge the barrier itself comes in across the car's way: `lean`, the
  // angle it stands at against the road, is part of how hard the car meets it and of where it is sent)
  const q = g.track.pts[Math.min(g.idx + 1, g.track.pts.length - 1)];
  const lean = q.s > p.s && q.w < p.w ? Math.atan((p.w - q.w) / 2 / (q.s - p.s)) : 0;
  const d = wrap(car.th - p.h), vn = car.v * Math.sin(d * sg + lean);   // m/s into the barrier
  car.x += Math.sin(p.h) * (g.side - sg * half); car.y -= Math.cos(p.h) * (g.side - sg * half);
  g.side = sg * half;
  if (vn <= 0) return;
  // Under `wallFrom` it is a graze: the car is turned along the barrier and slides on (what that costs
  // is `wallDrag`, while it lasts), so a thumb held into the barrier still drives, slowly
  if (vn < T.wallFrom) { car.th = wrap(p.h - sg * (lean + T.wallOut * vn / T.wallFrom)); car.turn = 0; car.vx = Math.cos(car.th) * car.v; car.vy = Math.sin(car.th) * car.v; return; }
  const full = clamp((vn - T.wallFrom) / (T.wallFull - T.wallFrom), 0, 1), hard = vn > T.hardVn;
  car.v = Math.max(0, (car.v * Math.cos(d * sg + lean) - T.wallMu * vn) * (1 - T.wallFlat * full - (hard ? T.hardLoss : 0)));
  car.th = wrap(p.h - sg * (lean + T.wallOut)); car.turn = 0;
  car.vx = Math.cos(car.th) * car.v; car.vy = Math.sin(car.th) * car.v;
  car.stun = Math.max(car.stun, T.stun * full);
  g.boost = 0; g.boostLevel = 0; g.pad = 0;
  // A hit ends the drift and loses its charge
  if (car.drifting) { if (g.driftLevel) g.events.push({ type: 'lost', level: g.driftLevel }); car.drifting = 0; g.hold = 0; g.drift = 0; g.driftLevel = 0; }
  if (g.mode === 'play' && g.hitCool === 0) {
    g.hitCool = 0.15; g.touches++;
    // A hit ends the streak
    if (g.streak >= 2) g.events.push({ type: 'streakLost', streak: g.streak });
    g.streak = 0;
    g.events.push({ type: hard ? 'crash' : 'scrape', vn: Math.round(vn * 10) / 10, side: sg });
  }
}

/** Whether `s` m round the lap is on a ford's bridge. */
export const inFord = (track, s) => (track.fords || []).some(f => s >= f.from && s <= f.to);


/** How fast the ground under the car rises (m/s): the road's grade times the car's speed along it. */
function groundSpeed(g) {
  const car = g.car, p = g.track.pts[g.idx];
  return gradeAt(g.track, g.progress) * (car.vx * Math.cos(p.h) + car.vy * Math.sin(p.h));
}

/** Finds the car on the track: the point it is at, its progress along the lap, its distance left of the centre. */
function locate(g) {
  const car = g.car, track = g.track;
  g.idx = nearest(track, car.x, car.y, g.idx);
  const p = track.pts[g.idx], f = frame(p, car.x, car.y);
  g.progress = p.s + f.along;
  // (the start line's two ends are one point: a lap's progress runs from 0 to its length)
  if (track.loop && g.progress >= track.length) g.progress -= track.length;
  g.side = f.side;
}

/** Crossing the lines: each from barrier to barrier, going forward. */
function lines(g) {
  if (g.mode === 'done' || g.gate >= g.track.gates.length) return;
  const gate = g.track.gates[g.gate], car = g.car;
  const now = frame(gate, car.x, car.y), before = frame(gate, car.px, car.py);
  if (!(before.along < 0 && now.along >= 0 && Math.abs(now.side) <= gate.half + 1)) return;
  const split = Math.round(raceTime(g));
  g.splits.push(split);
  g.events.push({ type: 'gate', gate: g.gate, lap: g.lap, split });
  g.gate++;
  if (g.gate < g.track.gates.length) return;
  // The lap's time, on the race clock
  const lap = split - g.lapStart;
  g.lapTimes.push(lap);
  g.events.push({ type: 'lap', lap: g.lap, ms: lap, best: lap === Math.min(...g.lapTimes) });
  if (g.lap + 1 >= g.track.laps) { g.mode = 'done'; g.events.push({ type: 'finish', ms: total(g) }); return; }
  g.lap++; g.gate = 0; g.lapStart = split;
}

/**
 * The safety net: a car nearly stopped with the throttle down for `rescueAfter` s is put back on the
 * centreline, rolling. Nothing in the game should hold a car so (the barrier turns it along the road,
 * and it cannot be turned round): this is for what nobody foresaw.
 */
function rescue(g, go, dt) {
  const T = TUNING, car = g.car, p = g.track.pts[g.idx];
  const stuck = g.mode === 'play' && !car.air && go && car.v < 3;
  g.stall = stuck ? g.stall + dt : 0;
  if (g.stall < T.rescueAfter) return;
  Object.assign(car, { x: p.x, y: p.y, th: p.h, h: p.h, lead: 0, v: T.rescueSpeed, vx: Math.cos(p.h) * T.rescueSpeed, vy: Math.sin(p.h) * T.rescueSpeed, speed: T.rescueSpeed, steer: 0, turn: 0, load: 0, slip: 0, drifting: 0, scraping: 0, stun: 0 });
  g.boost = 0; g.boostLevel = 0; g.pad = 0; g.drift = 0; g.driftLevel = 0; g.hold = 0; g.stall = 0; g.side = 0; g.progress = p.s;
  g.rescues++;
  g.events.push({ type: 'rescue' });
}

/** Whether the run is on its last lap (where the finish ends it). */
export const finalLap = g => g.lap >= g.track.laps - 1;

/**
 * Whether the run is on its last stretch, where the crowd is another crowd (cheer.js, audio.js): a
 * circuit's last lap, the last third of a road from A to B, and after the finish.
 */
export const lastStretch = g => g.mode === 'done' || (g.track.laps > 1 ? finalLap(g) : !g.track.loop && g.progress > g.track.length * 2 / 3);

/** The best lap so far (ms), or null. */
export const bestLap = g => (g.lapTimes?.length ? Math.min(...g.lapTimes) : null);

/** The race clock (ms): the steps' clock, the time the car crossed the line. */
export const raceTime = g => g.t;
/** The time that counts: the race clock, in ms. */
export const total = g => Math.max(0, Math.round(raceTime(g)));

/**
 * The caller's loop in one call: adds `seconds` to the accumulator `acc`, runs every whole step
 * with `input` (a function of g, or an object) and returns what is left. A frame is clamped to
 * 0.1 s so a hiccup is not a jump.
 */
export function run(g, input, seconds, acc = 0) {
  acc += Math.min(0.1, Math.max(0, seconds));
  while (acc >= STEP - 1e-9) {
    step(g, typeof input === 'function' ? input(g) : input);
    acc -= STEP;
  }
  return Math.max(0, acc);
}

/* ------------------------------------------------------------------ */
/* The autopilot                                                       */
/* ------------------------------------------------------------------ */

/** The point of the centreline `n` points on from `i` (round the line on a circuit; the last point on a stage). */
export const pointAhead = (track, i, n) => { const P = track.pts, m = P.length - 1; return P[track.loop ? ((i + n) % m + m) % m : Math.min(m, i + n)]; };

/**
 * Drives the stage by itself (the tests, the e2e script, par time): always on the throttle, it steers
 * the path through a point on the centreline ahead, further at speed, and brakes only for a bend that
 * a drift could not hold at its speed. It reads only g. Decent, not brilliant.
 */
export function autopilot(g) {
  const T = TUNING, car = g.car, v = car.v;
  const target = pointAhead(g.track, g.idx, Math.round((8 + v * 0.5) / SAMPLE));
  const dx = target.x - car.x, dy = target.y - car.y, dist = Math.hypot(dx, dy) || 1;
  const err = wrap(Math.atan2(dy, dx) - car.th);
  const steer = clamp(-(2 * Math.sin(err) / dist * v) / Math.max(mostTurn(car, v), 1e-3), -1, 1);
  const look = Math.round((v * v / (2 * T.brake) + 20) / SAMPLE);
  let limit = Infinity;
  for (let i = 0; i < look; i++) {
    const k = Math.abs(pointAhead(g.track, g.idx, i).k);
    if (!k) continue;
    const vmax = Math.sqrt(T.lat * (g.track.grip || 1) * T.driftGrip * 0.9 / k);
    limit = Math.min(limit, Math.sqrt(vmax * vmax + 2 * T.brake * 0.7 * i * SAMPLE));
  }
  return { steer, go: true, brake: v > limit + 1 ? 1 : 0, drift: false };
}

/* ------------------------------------------------------------------ */
/* Memory (C-6)                                                        */
/* ------------------------------------------------------------------ */

/** The run as plain JSON, without the track (it is rebuilt from its id). */
export function snapshot(g) {
  const { track, events, ...rest } = g;
  return JSON.parse(JSON.stringify({ ...rest, trackId: track.id }));
}

/** The run back from a snapshot, on its track; null for a run an older engine saved (`RUN_VERSION`). */
export function restore(json, track) {
  if (json?.v !== RUN_VERSION) return null;
  const { trackId, ...rest } = json;
  return { ...JSON.parse(JSON.stringify(rest)), track, events: [] };
}

/** The clock as the player reads it: m:ss.cc, to the hundredth everywhere (the owner, 2026-12-05). */
export function clock(ms) {
  const v = Math.max(0, Math.round(ms / 10)), m = Math.floor(v / 6000), s = Math.floor(v / 100) % 60, r = v % 100;
  return `${m}:${String(s).padStart(2, '0')}.${String(r).padStart(2, '0')}`;
}
