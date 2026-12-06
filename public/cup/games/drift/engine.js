/**
 * 🛞 Derrape in La Copa and Uno al día (D-331's way; the owner, 2026-12-05: «lanza todo … con la copa y
 * uno al día»). The day is one course for everyone in it, drawn from every course with the day's seed
 * (drift/tracks.js `randomCourse` on the page, the owner, 2026-12-05: «podemos simplemente elegir aleatoriamente un
 * circuito»), raced once on the game's own page framed by the cup (ui.js). Its score is the race's,
 * 0 to 100 against the course's medals (drift/result.js `scoreOf`), the same as Rankings' table `drift`.
 * Named in English (D-316): cup/games/index.js maps it to La Copa's interface.
 */
import { hash32 } from '../semilla.js';

/**
 * The day's seed: `código:día` (and `:sal`, the trial's), the same on every phone. The game's page draws
 * the course from it (drift/game.js `CUP`), so La Copa does not reach into the game's code (ARCHITECTURE.md).
 */
export function generateDay(code, day, { sal = '' } = {}) {
  return { seed: hash32(`${code}:${day}:drift${sal ? `:${sal}` : ''}`) };
}

/** A run's score, 0 to 100 (the race's own, against the course's medals). */
export const score = e => Math.max(0, Math.min(100, Math.round(Number(e?.s) || 0)));

/** Uno al día's score: the race's, already 0 to 100. */
export const dayScore = s => score({ s });
