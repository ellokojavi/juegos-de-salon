/**
 * Drift's calibration (the owner, 2026-11-27: «Calibra los controles asumiendo que simulas a un humano
 * jugando»; redone for v2, docs/rally/v2/handling.md §6). Simulated people of three levels (pacer.js:
 * what a person with a phone brings, in numbers) race every weekly circuit through the real engine and
 * the real controls' curve, and this tool says what the game gives each: the lap, the barrier touches,
 * how much of the lap they drift, the turbos they fire, how fast they go.
 *
 * Since v2 every level keeps a finger down the whole lap, so nobody's pace is solved any more: the
 * levels differ by their hands, and the game is tuned (engine.js TUNING, the generator's standards)
 * until each gets what drift-humans.test.mjs asks.
 *
 *   node tools/generators/drift-humans.mjs            the table: every weekly circuit, every level
 *   node tools/generators/drift-humans.mjs --quick    four circuits
 *   CHANGES='{"top":46}' node tools/generators/drift-humans.mjs   with TUNING values changed
 */
import * as E from '../../public/labs/drift/engine.js';
import { TRACKS, ROTATION } from '../../public/labs/drift/tracks.js';
import { LEVELS, driver } from '../../public/labs/drift/pacer.js';

export { LEVELS, driver };

/** A track as the game arms it. */
export const armed = id => E.buildTrack(TRACKS[id]);

/** One race: its time (s), its laps' mean, the touches and hard hits, the rescues, the share drifting, the turbos, the median speed. */
export function race(track, drive, limit = 240) {
  const g = E.newGame({ track }), speeds = [];
  let hard = 0, turbos = 0, drift = 0, steps = 0, full = 0;
  for (let i = 0; i < 120 * limit && g.mode !== 'done'; i++) {
    const input = drive(g);
    E.step(g, input);
    for (const e of g.events) { if (e.type === 'crash') hard++; else if (e.type === 'turbo') turbos++; }
    g.events.length = 0;
    if (g.mode !== 'play') continue;
    steps++; if (g.car.drifting) drift++; if (input.go) full++;
    if (i % 12 === 0) speeds.push(g.car.v);
  }
  speeds.sort((a, b) => a - b);
  const laps = g.track.laps;
  return { t: E.total(g) / 1000, lap: E.total(g) / 1000 / laps, bonus: g.bonus / 1000, laps, touches: g.touches, hard, rescues: g.rescues, drift: drift / Math.max(1, steps), full: full / Math.max(1, steps), turbos, median: speeds[speeds.length >> 1] || 0, done: g.mode === 'done' };
}

/** A level's races over some circuits, `runs` each (a seed each). */
export function races(level, { ids = ROTATION, runs = 2, reach, late = 0, hands = LEVELS[level] } = {}) {
  const out = [];
  for (const id of ids) {
    const t = armed(id);
    for (let r = 0; r < runs; r++) out.push({ id, ...race(t, driver(hands, { reach, late, seed: `${level}:${id}:${r}` })) });
  }
  return out;
}

export const mean = a => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);

/** What a level's races came to, per lap. */
export function summary(rs) {
  const laps = rs.reduce((s, x) => s + x.laps, 0);
  return {
    lap: mean(rs.map(x => x.lap)), touches: rs.reduce((s, x) => s + x.touches, 0) / laps, hard: rs.reduce((s, x) => s + x.hard, 0) / laps,
    turbos: rs.reduce((s, x) => s + x.turbos, 0) / laps, drift: mean(rs.map(x => x.drift)), full: mean(rs.map(x => x.full)), median: mean(rs.map(x => x.median)),
    rescues: rs.reduce((s, x) => s + x.rescues, 0), unfinished: rs.filter(x => !x.done).length,
  };
}

/** A driver told to hold the wheel late through every bend: it meets the outside barrier each time (the test that walls must cost). */
export const WALL_RIDER = { ...LEVELS.intermediate, delay: 0.55, guess: 0 };

if (import.meta.url === `file://${process.argv[1]}`) {
  Object.assign(E.TUNING, JSON.parse(process.env.CHANGES || '{}'));
  const ids = process.argv.includes('--quick') ? ROTATION.filter((_, i) => i % 3 === 0) : ROTATION;
  const rows = {};
  for (const level of ['expert', 'intermediate', 'novice']) rows[level] = summary(races(level, { ids }));
  rows['wall rider'] = summary(races('rider', { ids, hands: WALL_RIDER }));
  const top = E.TUNING.top, f = (v, d = 1) => v.toFixed(d);
  console.table(Object.fromEntries(Object.entries(rows).map(([k, s]) => [k, {
    'lap s': f(s.lap), 'of expert': f(s.lap / rows.expert.lap, 2), 'touches/lap': f(s.touches), 'hard/lap': f(s.hard, 2), 'turbos/lap': f(s.turbos),
    'drifting %': f(s.drift * 100, 0), 'throttle %': f(s.full * 100, 0), 'median of top': f(s.median / top, 2), rescues: s.rescues, unfinished: s.unfinished,
  }])));
}
