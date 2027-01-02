/**
 * What the first-visit welcome counts beyond a campaign's numbers (D-645), so the owner can decide on it from the panel:
 * where new players leave it, how they choose a game, which rows and games they pick, and whether they come back.
 *
 * Counters only, anonymous, in the day's stats: `stats/<env>/days/<day>/welcome/<event>`, `welcome/rows/<row>` and
 * `welcome/games/<game>` (firebase/database.rules.json takes exactly these). The campaign's own numbers (shown,
 * reach, play, close, the time on its first screen, and the game started and finished from it) stay in
 * `splash/welcome/…` (splash.js), as every campaign's.
 *
 *   browse   «Ver los juegos» tapped: from the introduction to the games
 *   skip     closed on the introduction (✕, «Ahora no», Escape, a tap outside)
 *   leave    closed on the games, without choosing one
 *   card     a game chosen by its card's Play
 *   dice     a game chosen by 🎲 Juego al azar
 *   look1    cards looked at before choosing or leaving: 1 (the first one only)
 *   look2    2 to 5
 *   look3    6 or more (the analysis paralysis the owner worried about)
 *   back     a welcomed phone back on the home page on a later day (once)
 *   next     …on the very next day (once; also counts `back`)
 *
 * Pure, so node tests it with the rules (firebase/welcome-measure.test.mjs).
 */
export const WELCOME_EVENTS = ['browse', 'skip', 'leave', 'card', 'dice', 'look1', 'look2', 'look3', 'back', 'next'];

/** The band of how many cards were looked at. */
export const lookBand = n => (n <= 1 ? 'look1' : n <= 5 ? 'look2' : 'look3');

const INC = { '.sv': { increment: 1 } };
const ID = /^[a-z0-9-]{1,40}$/;

/** The changes for `events`, and the row filtered or the game chosen when given; unknown names are dropped. */
export function welcomeChanges(events = [], { row = null, game = null } = {}) {
  const out = {};
  for (const e of events) if (WELCOME_EVENTS.includes(e)) out[`welcome/${e}`] = INC;
  if (row && ID.test(row)) out[`welcome/rows/${row}`] = INC;
  if (game && ID.test(game)) out[`welcome/games/${game}`] = INC;
  return out;
}

/** Where a welcomed phone's first day is kept, and whether its return was counted. */
export const WELCOME_DAY_KEY = 'juegos-de-salon:welcome-day';
export const WELCOME_BACK_KEY = 'juegos-de-salon:welcome-back';

/** 'YYYY-MM-DD' + n days. */
const plus = (day, n) => { const [y, m, d] = day.split('-').map(Number); const t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };

/**
 * The return to count on a home page visit `today` ('YYYY-MM-DD', the phone's), from what the phone keeps: [] when it
 * was never welcomed, already counted, or it is still the day it was welcomed; ['back'] on a later day, ['back',
 * 'next'] on the next one.
 */
export function returnEvents(welcomedOn, counted, today) {
  if (!welcomedOn || counted || !/^\d{4}-\d{2}-\d{2}$/.test(welcomedOn) || today <= welcomedOn) return [];
  return today === plus(welcomedOn, 1) ? ['back', 'next'] : ['back'];
}
