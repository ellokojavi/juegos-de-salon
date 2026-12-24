/**
 * The home page's rows: which game is in which. Apart from home-carousels.js, which draws them, so that a game's page can
 * ask for a game of the same row (next-game.js) without bringing the home page's files along (D-378).
 */
import { TIPOS, rangoJugadores, esNuevo, populares } from './games.js';

/** A game is quick when its longest play is this many minutes or fewer. */
export const QUICK_MINUTES = 3;
/** The skill type (🎯 Pulso in the list's filters) has no row of its own here: its games go in Destreza (the owner, 2026-11-19). */
export const IN_DEXTERITY = 'skill';
/** The words type has no row here either (the owner, 2026-11-20): Agents moved to Logic; the other word games sit in their other rows. */
export const NO_ROW = ['words'];

/** The longest a game takes, in minutes; a game counted in another unit (La Copa's days) is never quick. */
export const maxMinutes = g => (g.durationUnit ? Infinity : Number(String(g.duration || '').split(/[^\d]+/).filter(Boolean).pop()) || Infinity);

/**
 * The rows, in order, each with the games it holds in the home page's own order; a row with no
 * game is left out, so none is ever empty, and no game is in two rows. Pure, for node.
 */
export function shelves(games, { favs = [], top = populares(), isNew = esNuevo } = {}) {
  const open = games.filter(g => g.available && !g.torneo);
  const rows = [
    ['favorites', '⭐', g => favs.includes(g.id)],
    ['popular', '🔥', g => top.has(g.id)],
    ['new', '✨', g => isNew(g)],
    ['friends', '👥', g => rangoJugadores(g.players)[1] > 1],
    ['dexterity', '🤹', g => maxMinutes(g) <= QUICK_MINUTES || (g.tipos || []).includes(IN_DEXTERITY)],
    ...Object.entries(TIPOS).filter(([id]) => id !== IN_DEXTERITY && !NO_ROW.includes(id)).map(([id, t]) => [id, t.emoji, g => (g.tipos || []).includes(id)]),
  ];
  // A game shows once on the whole page (the owner, 2026-11-18): it stays in the first row that holds it, in this
  // order, and leaves the ones after it; a row left with no game is not drawn
  const seen = new Set();
  return rows.map(([id, emoji, test]) => {
    const mine = open.filter(g => !seen.has(g.id) && test(g));
    mine.forEach(g => seen.add(g.id));
    return { id, emoji, games: mine };
  }).filter(s => s.games.length);
}
