/**
 * 🔢 Doblete in La Copa, Uno al día and Duels (D-331's way): one board for everyone in it, drawn from the day's seed,
 * played once on the game's own page framed by the cup (ui.js), with the game's own rules: 60 moves and more at each
 * checkpoint. Pure, so node tests it. Named in English (D-316): cup/games/index.js maps it to La Copa's interface.
 */
import { hash32 } from '../semilla.js';

/** The day's seed: `code:day` (and `:salt`, the trial's), the same on every phone. */
export function generateDay(code, day, { sal = '' } = {}) {
  return { seed: hash32(`${code}:${day}:double-up${sal ? `:${sal}` : ''}`) };
}

/**
 * The score, 0 to 100, from the game's points. La Copa's results stop at 1000 (RESULT_MAX in cup/engine.js) and
 * Doblete's points pass 20,000, doubling with every tile; so the score grows by the logarithm of the points: each
 * tile twice as big adds much the same. Set with the real engine (three simulated players, 900 games, 2026-12-25): the median
 * game that ends at 64 scores 44, at 256 66, at 512 81, at 1024 94, and a 2048 reaches 99 or 100.
 */
export const score = points => {
  const p = Math.max(0, Number(points) || 0);
  return p < 1 ? 0 : Math.max(1, Math.min(100, Math.round(12 * (Math.log2(p) - 6.1))));
};

/** The tiebreak, higher is better, from 0 to 1000 as La Copa's rules ask: the points themselves, over 100. */
export const tiebreak = points => Math.min(1000, Math.max(0, Number(points) || 0) / 100);
