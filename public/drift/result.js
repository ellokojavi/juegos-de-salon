/**
 * Drift: what the result adds to the time (the redesign A6), pure so it is tested on its own.
 *
 *   scoreOf(ms, medals)            0…100 against par: 100 at the gold time or under it, SCORE.silver at
 *                                  silver, SCORE.bronze at bronze, straight between them, and 30 points
 *                                  less for every gold-to-bronze gap past bronze, down to 0 (one number La
 *                                  Copa can add up later; none without medals). Each course's silver and
 *                                  bronze are where the simulated intermediate and novice finish on it
 *                                  (medals.js), so a level scores the same on every course (2026-12-04)
 *   sectors(track, splits, ghost)  one mark per line crossed, lap by lap: how the stretch up to it went
 *                                  against the ghost raced (the player's record, or the intermediate's):
 *                                  'ahead' (as fast or faster), 'close' (under CLOSE_MS slower) or
 *                                  'behind'; null without a ghost
 *   squares(marks)                 the marks as lines of 🟩 🟨 🟥, one line per lap (for the share)
 */
import { gapAt } from './ghost.js';
import { courseFor } from './tracks.js';

/** How much slower a stretch can be and still count as close (ms). */
export const CLOSE_MS = 300;
export const SQUARE = { ahead: '🟩', close: '🟨', behind: '🟥' };

/** The score at silver and at bronze: 81 at silver is what the shared medals (1.13 and 1.21 of gold) gave it. */
export const SCORE = { silver: 81, bronze: 70 };
export function scoreOf(ms, medals) {
  if (!medals) return null;
  const { gold, bronze } = medals, silver = medals.silver > gold && medals.silver < bronze ? medals.silver : null;
  if (ms <= gold) return 100;
  const gap = Math.max(1, bronze - gold);
  if (silver && ms <= silver) return Math.round(100 - (100 - SCORE.silver) * (ms - gold) / (silver - gold));
  if (silver && ms <= bronze) return Math.round(SCORE.silver - (SCORE.silver - SCORE.bronze) * (ms - silver) / (bronze - silver));
  if (!silver && ms <= bronze) return Math.round(100 - (100 - SCORE.bronze) * (ms - gold) / gap);
  return Math.max(0, Math.round(SCORE.bronze - 30 * (ms - bronze) / gap));
}

/** The standard course of the global table: every run's time is told as if raced on an 80 s course. */
export const STANDARD_MS = 80000;
/**
 * The run's row on Rankings' global table (`drift`, the owner, 2026-12-04): each week brings another
 * course, and the courses differ in length (the expert's time from 72 s to 83 s), so the table keeps the
 * score above (0 to 100, the same on every course) and the time scaled to a standard course: the time
 * × 80 s / the course's gold (the simulated expert's time). The best stays from one week to the next.
 */
export function globalEntry(ms, medals) {
  const s = scoreOf(ms, medals);
  if (s === null || !(medals.gold > 0) || !(ms > 0)) return null;
  return { s, ms: Math.round(ms * STANDARD_MS / medals.gold) };
}

/** Where (m along the race) gate `i` of the run is: a lap's last gate is its line, at the lap's end. */
const gateAt = (track, i) => {
  const n = track.gates.length, lap = Math.floor(i / n), k = i % n;
  return lap * track.length + (k === n - 1 ? track.length : Math.min(track.gates[k].s, track.length));
};

export function sectors(track, splits, ghost) {
  if (!ghost || !splits?.length) return null;
  const n = track.gates.length, laps = [];
  let mine0 = 0, theirs0 = 0;
  splits.forEach((mine, i) => {
    const lap = Math.floor(i / n);
    (laps[lap] ||= []);
    // The ghost's own time at that line, or (a ghost kept before it had them) read off its poses
    // (its time in ms as kept: through seconds and back, a run against its own ghost read 1e-12 ms late)
    const own = typeof ghost.gates?.[i] === 'number', gap = own ? null : gapAt(ghost, gateAt(track, i), 0);
    if (!own && gap === null) { laps[lap].push('ahead'); mine0 = mine; return; }
    const theirs = own ? ghost.gates[i] : -gap * 1000, d = (mine - mine0) - (theirs - theirs0);
    laps[lap].push(d <= 0 ? 'ahead' : d < CLOSE_MS ? 'close' : 'behind');
    mine0 = mine; theirs0 = theirs;
  });
  return laps;
}

export const squares = marks => (marks || []).map(lap => lap.map(m => SQUARE[m]).join('')).join('\n');

/**
 * What a finish puts on Rankings' global table, or null: a clean run (`run`) on the week's course
 * only. `courseFor` gives the course's id, a string: comparing its `.id` kept every launch-day finish
 * off the table (2026-12-05).
 */
export function rankedEntry({ run, trackId, ms, medals, now = Date.now() }) {
  return run && courseFor(now) === trackId ? globalEntry(ms, medals) : null;
}
