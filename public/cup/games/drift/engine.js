/**
 * 🛞 Derrape in La Copa and Uno al día (D-331's way; the owner, 2026-12-05: «lanza todo … con la copa y
 * uno al día»). The day is one course for everyone in it, drawn from every course with the day's seed
 * (tracks.js `randomCourse`, the owner, 2026-12-05: «podemos simplemente elegir aleatoriamente un
 * circuito»), raced once on the game's own page framed by the cup (ui.js). Its score is the race's,
 * 0 to 100 against the course's medals (drift/result.js `scoreOf`), the same as Rankings' table `drift`.
 * Named in English (D-316): cup/games/index.js maps it to La Copa's interface.
 */
import { azar } from '../semilla.js';
import { randomCourse } from '../../../drift/tracks.js';

/** The day's course: `código:día` (and `:sal`, the trial's), the same on every phone. */
export function generateDay(code, day, { sal = '' } = {}) {
  return { course: randomCourse(azar(code, day, `drift${sal ? `:${sal}` : ''}`).real) };
}

/** A run's score, 0 to 100 (the race's own, against the course's medals). */
export const score = e => Math.max(0, Math.min(100, Math.round(Number(e?.s) || 0)));

/** Uno al día's score: the race's, already 0 to 100. */
export const dayScore = s => score({ s });
