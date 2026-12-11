/**
 * PROTOTYPE (lab only, the owner 2026-12-11): which game the welcome's dice lands on.
 *
 * A first-time visitor answers two questions (who plays, what kind of game) and the dice picks ONE game
 * for them. Everything here is pure and reads only what each game already says in games.js (`players`,
 * `tipos`) and the weekly popularity order, so a new game joins with no change here (C-21).
 */

/** Who plays: alone, or with someone else (one phone or a room: the game's cover offers both). */
export const WHO = ['solo', 'group'];

const range = g => { const n = String(g?.players ?? '1').split(/[^\d]+/).filter(Boolean).map(Number); return [n[0] || 1, n.at(-1) || 1]; };

/**
 * The games the dice can land on for `who`: on the home page, open, and not a tournament (La Copa is a
 * week with friends, never a first game). Alone: any game one person can play. With someone: one that
 * seats two or more.
 */
export function poolFor(games, who) {
  return games.filter(g => g && g.available && !g.oculto && !g.labs && !g.bodega && !g.torneo
    && (who === 'group' ? range(g)[1] >= 2 : range(g)[0] <= 1));
}

/** The kinds worth offering for a pool, in `types`' order: only those with a game to show. */
export const typesFor = (pool, types) => Object.keys(types).filter(t => pool.some(g => g.tipos?.includes(t)));

/** The pool narrowed to one kind; no kind (the «surprise me» answer) keeps it whole. */
export const ofType = (pool, type) => (type ? pool.filter(g => g.tipos?.includes(type)) : pool);

/** How many of the most played games each roll draws from: a newcomer's first game is a proven one. */
export const TOP = 3;

/**
 * The game for this roll: one of the TOP most played of the pool not shown yet, by the weekly order
 * `popularity` (ids, most played first; a game missing from it goes last). When every game was shown,
 * it starts over, never repeating the one on screen. `random` is a number in [0, 1). Null with no pool.
 */
export function suggest(pool, { popularity = [], shown = [], random = Math.random } = {}) {
  if (!pool.length) return null;
  const rank = g => { const i = popularity.indexOf(g.id); return i < 0 ? popularity.length : i; };
  const sorted = pool.slice().sort((a, b) => rank(a) - rank(b));
  let left = sorted.filter(g => !shown.includes(g.id));
  if (!left.length) left = sorted.filter(g => g.id !== shown.at(-1));
  if (!left.length) left = sorted;
  const top = left.slice(0, TOP);
  return top[Math.min(top.length - 1, Math.floor(random() * top.length))];
}
