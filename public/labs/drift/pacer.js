/**
 * Drift: simulated drivers (the owner, 2026-11-27), shared by the calibration
 * (tools/generators/drift-humans.mjs, which holds the game to what they can do) and by the game: the
 * ghosts of the intermediate and the expert are their races of the circuit, and the medals' times come
 * from the expert's, driven at the start of a run through the real engine and recorded as ghosts (ghost.js).
 * Pure and seeded: the same circuit and tuning give everyone the same drivers.
 *
 * A driver is what a person with a phone brings, in numbers, driving through the real controls'
 * arithmetic (input.js: a thumb's offset over `reach` px is the steering):
 *
 *   delay   s between what happens and the thumb answering it (they see the road a moment late)
 *   hand    px/s the thumb can travel (a quick hand gets to full lock sooner)
 *   shake   px of wobble in the thumb, slowly wandering (a nervous thumb is never still)
 *   look    how far ahead they aim, s of travel
 *   guess   how much of their own delay they make up for, guessing where the car will be by then
 *   line    how much of the road they use: 0 keeps to its centre, 1 clips the inside kerb of every bend
 *           (a shorter way round, and a wider arc: the racing line, which is where a lap is won)
 *   brake   whether they brake for a bend a drift could not hold at their speed
 *   flick   whether they start their drifts by hand (a second finger) as they turn in
 *   brakeLate m/s over a bend's speed before they brake (0: in time; the rivals' ladder, levelAt)
 *   longFrom the lap from which they go for the long pad (0: every lap)
 *   grab    what on the road they drive for (pickups.js): the expert takes every pad and the arch (the exit pads too, `exit`),
 *           the intermediate the short pads and the arch, the novice only what lies on its way;
 *           so the medals' times count the pushes a good driver takes
 *
 * Since v2 (docs/rally/v2/handling.md §6) every level keeps a finger down the whole lap: nobody
 * chooses a pace any more, the levels differ by their hands. The intermediate and the novice drift
 * only when the car does it by itself, and meet the barrier where their hands are late.
 */
import * as E from './engine.js';
import { seeded } from './scenery.js';
import { curve as gameCurve } from './input.js';
import { recorder } from './ghost.js';
import { MEDAL_SHARES } from './medals.js';

export const LEVELS = {
  expert: { delay: 0.16, hand: 1400, shake: 3, look: 0.55, guess: 0.8, line: 0.8, brake: true, flick: true, grab: ['short', 'exit', 'long', 'arch'] },
  intermediate: { delay: 0.24, hand: 900, shake: 6, look: 0.5, guess: 0.65, line: 0.3, brake: false, flick: false, grab: ['short', 'arch'] },
  novice: { delay: 0.34, hand: 600, shake: 10, look: 0.5, guess: 0.5, line: 0, brake: false, flick: false, grab: [] },
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
/** The thumb's offset that gives `y` through a rising curve on [−1, 1] (bisection: any curve works). */
const inverse = (f, y) => { let lo = -1, hi = 1; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (f(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };

/**
 * A driver: a function of g that returns the input, as the controls would read it. `reach` is the
 * thumb's travel for full lock (px); `late` s more before its first touch (a first race, V7).
 */
/** A bend this tight or tighter (m) is cut all the way to the driver's `line`. */
const LINE_RADIUS = 90;
/** The next piece on the road a driver goes for: not taken this lap, of a kind in `grab`, 4 to `far` m ahead. */
function nextPickup(g, grab, far, longFrom = 0) {
  const L = g.track.length;
  let best = null, bd = far;
  (g.track.pickups || []).forEach((pk, k) => {
    // (an exit pad, past a slow bend on its outside, only for the drivers who go for `exit`: the skilled ones)
    if (!grab.includes(pk.kind) || (pk.exit && !grab.includes('exit')) || g.taken?.[k] === g.lap || (pk.kind === 'long' && (g.lap || 0) < longFrom)) return;
    const d = ((pk.s - g.progress) % L + L) % L;
    if (d > 4 && d < bd) { bd = d; best = pk; }
  });
  return best;
}

export function driver({ delay, hand, shake, look, guess = 0, line = 0, brake = false, flick = false, grab = [], brakeLate = 0, longFrom = 0 }, { reach = 70, seed = 'h', curve = gameCurve, late = 0 } = {}) {
  const rnd = seeded(seed);
  const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / Math.SQRT1_2; };
  const lag = Math.max(1, Math.round(delay / E.STEP)), queue = [];
  let thumb = 0, wobble = 0, lastTh = null, waited = 0;
  return g => {
    const T = E.TUNING, car = g.car, v = car.v;
    if (waited < late) { waited += E.STEP; return { steer: 0, go: false, brake: 0, drift: false }; }
    // Where they aim: a point of the centreline ahead, from where they guess the car will be when the thumb answers
    const ahead = E.pointAhead(g.track, g.idx, Math.round((8 + v * look) / E.SAMPLE));
    // (toward the inside of the bend there, as far as their line goes: a wheel's width short of the kerb's edge)
    const inside = Math.sign(ahead.k) * line * (ahead.w / 2 - 1.2) * Math.min(1, Math.abs(ahead.k) * LINE_RADIUS);
    // (or, with something they drive for coming, its side of the road: they move over to its lane in good time)
    const pk = grab.length ? nextPickup(g, grab, 60 + v * look, longFrom) : null;
    const lane = pk ? pk.side : inside;
    const target = { x: ahead.x - Math.sin(ahead.h) * lane, y: ahead.y + Math.cos(ahead.h) * lane };
    const yaw = lastTh === null ? 0 : wrap(car.th - lastTh) / E.STEP, lead = delay * guess;
    lastTh = car.th;
    const px = car.x + car.vx * lead, py = car.y + car.vy * lead, ph = car.th + yaw * lead;
    const dist = Math.hypot(target.x - px, target.y - py) || 1, err = wrap(Math.atan2(target.y - py, target.x - px) - ph);
    // The steering that bends the car's path through that point, as a share of what the tyres hold now
    const most = Math.min(T.lat * (g.track.grip || 1) * (car.drifting ? T.driftGrip : 1) / Math.max(v, 1), v / T.rMin);
    const want = inverse(curve, clamp(-(2 * Math.sin(err) / dist * v) / Math.max(most, 1e-3), -1, 1)) * reach;
    // Who brakes: for a bend ahead that a drift could not hold at this speed
    let slow = 0;
    if (brake) {
      const n = Math.round((v * v / (2 * T.brake) + 20) / E.SAMPLE);
      let limit = Infinity;
      for (let i = 0; i < n; i++) {
        const k = Math.abs(E.pointAhead(g.track, g.idx, i).k);
        if (!k) continue;
        const vmax = Math.sqrt(T.lat * (g.track.grip || 1) * T.driftGrip * 0.92 / k);
        limit = Math.min(limit, Math.sqrt(vmax * vmax + 2 * T.brake * 0.7 * i * E.SAMPLE));
      }
      if (v > limit + 1 + brakeLate) slow = 1;
    }
    // Who drifts by hand: a second finger as they turn into a bend
    const tap = flick && !car.drifting && Math.abs(E.pointAhead(g.track, g.idx, 5).k) > 1 / 160 && Math.abs(want) > reach * 0.27;
    queue.push({ want, slow, tap });
    const act = queue.length > lag ? queue.shift() : { want: 0, slow: 0, tap: false };
    // The thumb travels toward where they want it, no faster than their hand, wobbling as it goes
    const stepPx = hand * E.STEP;
    thumb += clamp(act.want - thumb, -stepPx, stepPx);
    wobble += (-wobble / 0.35 + gauss() * shake * Math.sqrt(2 / 0.35) / Math.sqrt(E.STEP)) * E.STEP;
    return { steer: curve(clamp((thumb + wobble) / reach, -1, 1)), go: !act.slow, brake: act.slow, drift: act.tap };
  };
}

/**
 * The quickest hands a person brings (the rivals' ladder, rivals.js): a reaction of 0.11 s, a thumb
 * twice the expert's speed, every kerb clipped. Measured on the weekly circuits, 0 to 5 % faster than
 * the expert (1 % on most): the expert already drives near what the car can do, so this is the
 * ceiling a time can realistically reach, and no virtual rival is ever faster.
 */
export const ACE = { delay: 0.11, hand: 2000, shake: 1.5, look: 0.55, guess: 0.9, line: 0.95, brake: true, flick: true, grab: ['short', 'exit', 'long', 'arch'] };
/** The skill `q` from 0 (the novice) through 1 (the intermediate) and 2 (the expert) to 3 (the ace), as a driver's numbers. */
export function levelAt(q) {
  const steps = [LEVELS.novice, LEVELS.intermediate, LEVELS.expert, ACE], c = clamp(q, 0, 3);
  const i = Math.min(2, Math.floor(c)), u = c - i, a = steps[i], b = steps[i + 1];
  const mix = k => a[k] + (b[k] - a[k]) * u;
  return {
    delay: mix('delay'), hand: mix('hand'), shake: mix('shake'), look: mix('look'), guess: mix('guess'), line: mix('line'),
    // (what a driver learns one at a time, so the ladder has no big steps: drifting by hand, then
    // braking, late at first, then the long pad on the second lap, then on both)
    flick: c >= 1.15, brake: c >= 1.2, brakeLate: c >= 1.2 ? Math.max(0, (1.7 - c) * 16) : 0,
    grab: c >= 1.5 ? ['short', 'long', 'arch'] : c >= 0.5 ? ['short', 'arch'] : [], longFrom: c >= 1.75 ? 0 : 1,
  };
}

/** A driver's race of `track` (its numbers, a seed) as a ghost; null if it did not finish, or had to be rescued. */
export function raceOf(track, level, { reach = 70, seed = 'h' } = {}) {
  const drive = driver(level, { reach, seed });
  const g = E.newGame({ track }), rec = recorder();
  for (let i = 0; i < 120 * 240 && g.mode !== 'done'; i++) {
    E.step(g, drive(g)); g.events.length = 0;
    rec.add(g);
  }
  const ghost = rec.ghost(g);
  return ghost && !g.rescues ? ghost : null;
}

/**
 * A level's race of `track` as a ghost marked `sim`, with the engine's TUNING as it stands; null if
 * it did not finish, or had to be rescued. About 10 000 steps.
 */
export function pacerGhost(track, { reach = 70, level = 'intermediate' } = {}) {
  const drive = driver(LEVELS[level], { reach, seed: `pacer:${level}:${track.id}` });
  const g = E.newGame({ track }), rec = recorder();
  for (let i = 0; i < 120 * 240 && g.mode !== 'done'; i++) {
    E.step(g, drive(g)); g.events.length = 0;
    rec.add(g);
  }
  const ghost = rec.ghost(g);
  return ghost && !g.rescues ? { ...ghost, sim: level } : null;
}

/**
 * A circuit's medals (the owner, 2026-11-28, option B), as times that count (ms): gold at the simulated
 * expert's race, silver and bronze at MEDALS × it, which is where the simulated intermediate and the
 * novice finish on average over the weekly circuits (on one circuit their own races are too uneven to
 * set a medal: the intermediate ends from 0.2 % to 6 % behind the expert). Null if the expert did not finish.
 */
// (1.04 and 1.09 on the left-handed circuits; 1.07 and 1.14 with bends both ways; 1.12 and 1.20 once a
// hit cost more; 1.25 and 1.4 since the clocks on the road, 2026-12-01: the expert takes them all, the
// intermediate the plain ones, the novice what lies on its way; 1.13 and 1.21 since the pads, 2026-12-02:
// nothing comes off the clock, and a pad pushes every level)
// (and since 2026-12-04 each course's own, medals.js: where the intermediate and the novice finish on that
// course, so one level scores the same everywhere; MEDALS only for a course that has none, the test stage)
export const MEDALS = { silver: 1.13, bronze: 1.21 };
export function medalsOf(expert, id = null) {
  if (!expert) return null;
  const [silver, bronze] = MEDAL_SHARES[id] || [MEDALS.silver, MEDALS.bronze];
  return { gold: expert.time, silver: Math.round(expert.time * silver), bronze: Math.round(expert.time * bronze) };
}

/** The medal a time that counts earns: 'gold', 'silver', 'bronze' or null. */
export const medalFor = (ms, medals) => !medals ? null : ms <= medals.gold ? 'gold' : ms <= medals.silver ? 'silver' : ms <= medals.bronze ? 'bronze' : null;
