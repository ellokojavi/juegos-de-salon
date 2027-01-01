/**
 * 🎨 Matiz in La Copa, Uno al día and Duels (D-331's way): three colours for everyone in it, drawn from the day's seed,
 * one mix each, played once on the game's own page framed by the cup (ui.js). Pure, so node tests it.
 */
import { hash32 } from '../semilla.js';

/** The day's seed: `code:day` (and `:salt`, the trial's), the same on every phone. */
export function generateDay(code, day, { sal = '' } = {}) {
  return { seed: hash32(`${code}:${day}:hue${sal ? `:${sal}` : ''}`) };
}

const clean = list => (Array.isArray(list) ? list : []).slice(0, 3).map(s => Math.max(0, Math.min(100, Math.round(Number(s) || 0))));
/** The three mixes' points together, out of 300: the tiebreak, since the score rounds them. */
export const total = scores => clean(scores).reduce((a, b) => a + b, 0);
/** The score, 0 to 100: the average of the three mixes. */
export const score = scores => Math.round(total(scores) / 3);
