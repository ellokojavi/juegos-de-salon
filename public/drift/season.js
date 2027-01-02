/**
 * Drift: the championship (lab `drift-championship`; the owner, 2026-12-09: a player was a second from
 * the fastest a person can drive, and the only goal the cover showed was being first, «que los jugadores
 * nuevos no sientan que ya les es imposible ser primeros»). Pure: no DOM, no Firebase.
 *
 * A season is SEASON.rounds rounds («fechas»). A round is a course, not a week: the weeks in a row that
 * race the same course are one round (the owner: «Lomas Suaves debe ser considerada solo fecha 1, pese a
 * que dura un poco más», the week the game was tried and its launch week). In a round each player's best
 * time on the course's weekly boards (board.js: one board a week, written only during its week, so a
 * closed round can no longer change) gives a place, and the place gives points: 25, 18, 15, 12, 10, 8, 6,
 * 4, 2, 1, and 1 for everyone who finished a race («suave»: a newcomer adds from the first day). The
 * season's table is the sum; a round still open counts as it stands. Nothing new is stored.
 *
 *   rounds(now)                 → the rounds from the first season's start to now: { n, season, course, weeks, closed }
 *   seasonAt(now)               → { season, rounds (this season's), live (the round raced now), next: { n, course } | null }
 *   boardKeyOf(track, week)     → that week's board of a built track (as rivals.js boardKey)
 *   best(lists)                 → several boards' rows as one: each player's best, fastest first
 *   pointsOf(place)             → the points of a place (1 the first)
 *   standings(rounds)           → the season's table from [{ n, rows }]: { jid, n, co, pts, by: { <round>: { place, t, pts, of } } }
 *   levelOf(t, medals, ace)     → how many of LEVELS a time has reached (0 to 4): bronze, silver, gold, the ace
 */
import { courseFor, weekOf, SUNDAY_WEEKS } from './tracks.js';
import { ERA } from './rivals.js';

/** The first season began the week the testers' times were first kept on a board (2026-11-30). */
export const SEASON = { start: 2970, rounds: 8 };
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const pointsOf = place => (place >= 1 ? POINTS[place - 1] ?? 1 : 0);
/** The levels a time reaches on a course, slowest first; their times are never shown, only the level (the owner, 2026-12-09). */
export const LEVELS = ['bronze', 'silver', 'gold', 'ace'];

const FIRST_SUNDAY = weekOf(SUNDAY_WEEKS), WEEK_MS = 7 * 864e5;
/** A moment in the middle of week `w` (weekOf's numbering). */
export const midWeek = w => SUNDAY_WEEKS + (w - FIRST_SUNDAY) * WEEK_MS + WEEK_MS / 2;

export function rounds(now = Date.now()) {
  const last = weekOf(now), out = [];
  for (let w = SEASON.start; w <= last; w++) {
    const course = courseFor(midWeek(w)), prev = out.at(-1);
    if (prev && prev.course === course) prev.weeks.push(w);
    else out.push({ course, weeks: [w] });
  }
  return out.map((r, i) => ({ ...r, n: (i % SEASON.rounds) + 1, season: Math.floor(i / SEASON.rounds) + 1, closed: i < out.length - 1 }));
}

export function seasonAt(now = Date.now()) {
  const all = rounds(now), live = all.at(-1);
  // The next round: the first week ahead that races another course
  let w = weekOf(now) + 1;
  while (w < weekOf(now) + 60 && courseFor(midWeek(w)) === live.course) w++;
  const next = live.n < SEASON.rounds ? { n: live.n + 1, course: courseFor(midWeek(w)) } : null;
  return { season: live.season, rounds: all.filter(r => r.season === live.season), live, next };
}

export const boardKeyOf = (track, week) => `${track.id}${ERA}${week}-${Math.round(track.length)}`;

export function best(lists) {
  const m = new Map();
  for (const r of lists.flat()) if (r && Number.isFinite(r.t) && (!m.has(r.jid) || r.t < m.get(r.jid).t)) m.set(r.jid, r);
  return [...m.values()].sort((a, b) => a.t - b.t);
}

export function standings(list) {
  const m = new Map();
  for (const r of list) r.rows.forEach((x, i) => {
    const p = m.get(x.jid) || { jid: x.jid, n: x.n, co: x.co, pts: 0, by: {} };
    // (the name and the flag of the latest round: a player renamed since is one row, by its id)
    p.n = x.n; p.co = x.co; p.pts += pointsOf(i + 1);
    p.by[r.n] = { place: i + 1, t: x.t, pts: pointsOf(i + 1), of: r.rows.length };
    m.set(x.jid, p);
  });
  // Level on points: whoever raced more rounds first, then whoever has the better best place
  const races = p => Object.keys(p.by).length, top = p => Math.min(...Object.values(p.by).map(b => b.place));
  return [...m.values()].sort((a, b) => b.pts - a.pts || races(b) - races(a) || top(a) - top(b) || a.n.localeCompare(b.n));
}

/**
 * The ace's time: ACE_SHARE of the course's gold (the owner, 2026-12-10: «endurezcamos el as … un muy buen piloto
 * debiese poder pasarlo»). It was the fastest of the 22 virtual drivers' races, which was a little slower than gold
 * on three courses and only 0.2 s under a real player's best on Lomas Suaves; 3 % under gold is about 3 s on a
 * course, the same on every one, and the medals' scale holds. Round 1 of season 1 keeps the old ace (`OLD_ACE`):
 * the level Pancho reached there stays his.
 */
export const ACE_SHARE = 0.97;
export const aceOf = medals => (medals ? Math.round(medals.gold * ACE_SHARE) : NaN);
export const OLD_ACE = r => r.season === 1 && r.n === 1;

export function levelOf(t, medals, ace) {
  if (!Number.isFinite(t) || !medals) return 0;
  const marks = [medals.bronze, medals.silver, medals.gold, ace];
  let got = 0;
  for (const m of marks) { if (Number.isFinite(m) && t <= m) got++; else break; }
  return got;
}
