/**
 * Twelve Yards: the shootout as a pure state machine (C-2), and how the phone kicks and saves. No DOM, no clock.
 *
 * Two teams, 0 and 1, kick in turn: team 0 first. `mode` 'cpu': the player is team 0, the phone team 1, and the five
 * rounds are always played whole, since each kick gives points; 'local': two people, and it ends once it is decided,
 * as in a real shootout. Level after five, sudden death in both.
 */
import { GOAL, KEEPER, GREAT, readAt, timeTo } from './flight.js';

export const ROUNDS = 5;
/** What a kick gives against the phone, 100 in all: five goals into a top corner and five saves. */
export const POINTS = Object.freeze({ goal: 7, great: 10, save: 10 });
export const isGoal = v => v === 'goal' || v === 'great';

export function newMatch({ mode = 'cpu', names = ['', ''], seed = 1 } = {}) {
  return { mode, names, seed: seed >>> 0, kicks: [], shot: null, points: 0, winner: null };
}
/** The team that kicks now, and which of its kicks it is (0…). */
export const team = m => m.kicks.length % 2;
export const turn = m => Math.floor(m.kicks.length / 2);
export const sudden = m => turn(m) >= ROUNDS;
export const goals = (m, t) => m.kicks.filter((v, i) => i % 2 === t && isGoal(v)).length;
export const taken = (m, t) => m.kicks.filter((_, i) => i % 2 === t).length;
/** Two people on a phone: the shot waits for the other one to save it. */
export const shoot = (m, shot) => (m.winner !== null ? m : { ...m, shot });

/** The winner once nobody can catch up, or null. */
export function decided(m) {
  const a = goals(m, 0), b = goals(m, 1), A = taken(m, 0), B = taken(m, 1);
  if (A >= ROUNDS && B >= ROUNDS) return A === B && a !== b ? (a > b ? 0 : 1) : null;
  if (m.mode === 'cpu') return null;
  if (a > b + ROUNDS - B) return 0;
  return b > a + ROUNDS - A ? 1 : null;
}
/** The match after the kick in play ended so ('goal', 'great', 'save', 'post', 'wide', 'over'). */
export function settle(m, verdict) {
  if (m.winner !== null) return m;
  const t = team(m), counts = m.mode === 'cpu' && !sudden(m);
  const got = !counts ? 0 : t === 0 ? POINTS[verdict === 'save' ? '' : verdict] || 0 : verdict === 'save' ? POINTS.save : 0;
  const next = { ...m, kicks: [...m.kicks, verdict], shot: null, points: m.points + got, got };
  return { ...next, winner: decided(next) };
}
export const isOver = m => m.winner !== null;

/* ---------------- The phone ---------------- */
/** A kick's own dice: a match left halfway comes back with the same ones, so leaving does not roll them again. */
export function dice(seed, kick) {
  let a = (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) + Math.imul(kick + 1, 0xc2b2ae35)) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const bell = r => (r() + r() + r() - 1.5) / 0.75;
/** From the first round to the fifth and sudden death, 0 to 1. */
export const heat = round => Math.min(1, round / ROUNDS);

/**
 * How the phone will keep goal this time. He never dives before the ball is struck (the owner, 2027-01-01: leaving early gave the player the other side): `guess`, he goes to `side` as it is struck, `late` s after,
 * whatever it does; otherwise he waits `react` s and reads the ball. He remembers the sides the player went to (`sides`, -1 or 1 each) and leans that way when he guesses.
 *
 * But during the run he shows something, and that is the duel: `shows`, the side he leans and shuffles to (-1, 1, or 0 when he stays put). Who will guess always shows, and three times in four it is true; who will read
 * sometimes feints. So a goalkeeper who leans is worth believing, never for sure.
 */
export function cpuKeeper(r, round, sides = []) {
  const h = heat(round), sum = sides.reduce((s, x) => s + x, 0), habit = sides.length ? sum / (sides.length + 1.5) : 0;
  const c = {
    guess: r() < 0.48, side: r() < 0.5 + habit * 0.38 ? 1 : -1, high: r(), late: 0.01 + r() * 0.05,
    react: 0.13 - 0.05 * h + r() * 0.05, miss: [bell(r) * (0.24 - 0.1 * h), bell(r) * 0.17], speed: 9.4 + 1.6 * h,
  };
  const honest = r() < 0.76, feint = r() < 0.35;
  c.shows = c.guess ? (honest ? c.side : -c.side) : feint ? (r() < 0.5 ? 1 : -1) : 0;
  return c;
}
/** Where he goes when he guesses, and where when he has seen the ball. */
export const guessOf = c => ({ x: c.side * (2.05 + 0.5 * c.high), z: 0.35 + 1.55 * c.high });
export function readOf(c, shot) {
  const s = readAt(shot, c.react);
  return { x: s.x + c.miss[0], z: s.z + c.miss[1] };
}
/** When he who reads the ball goes, s after the kick: not before he has seen it, nor so early that he is down again when a slow one comes. */
export const goAt = (c, shot, k) => Math.max(c.react, GOAL.spot / shot.v - timeTo(k, readOf(c, shot)) - 0.26);

/**
 * The phone's kick: harder and nearer the posts as it goes on. It looks at where the goalkeeper stands (`x0`, m from the middle) and mostly goes for the bigger side: leaving it a gap is asking for the ball there.
 * `cue`, the side its run and its hips turn to, which it then shoots at four times in five.
 */
export function cpuShot(r, round, x0 = 0) {
  const h = heat(round), side = r() < 0.5 - 0.36 * Math.max(-1, Math.min(1, x0 / 0.6)) ? 1 : -1, where = r();
  let x, z;
  if (where < 0.5) { x = 1.7 + 1.15 * r(); z = 0.12 + 0.5 * r(); }        // low to a side
  else if (where < 0.72) { x = 1.3 + 1.4 * r(); z = 0.8 + 0.7 * r(); }    // at half height
  else if (where < 0.9 - 0.02 * h) { x = 1.9 + 0.95 * r(); z = 1.6 + 0.55 * r(); } // high
  else { x = 0.5 * r(); z = 0.4 + 1.5 * r(); }                            // down the middle
  const miss = r() < 0.06;
  if (miss) { if (r() < 0.5) z = GOAL.high + 0.25 + r(); else x = GOAL.half + 0.2 + r() * 0.8; }
  const v = 14 + 4 * h + 2.5 * r() + (where < 0.5 ? 1 : 0), c = r() < 0.35 ? (r() < 0.5 ? -1 : 1) * (0.3 + 0.5 * r()) : 0;
  return { x: x * side, z, v, c, cue: (r() < 0.8 ? 1 : -1) * side };
}
export { GOAL, KEEPER, GREAT };
