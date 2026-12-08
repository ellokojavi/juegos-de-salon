/**
 * Drift: each circuit's board (lab; the owner, 2026-12-01, the rivals of rivals.js). A player with a
 * profile keeps their best time on each circuit, and the run that made it, so others can race it:
 *
 *   driftTimes/<circuit>/<jid>    { t, n, co?, at, c?, p?, num? }   the time that counts (ms), the profile's name and
 *                                 country, and the car it was driven in: its colour, its design and its number
 *                                 (livery.js; the owner, 2026-12-07: the ranking shows each time's car)
 *   driftGhosts/<circuit>/<jid>   { t, g }            that run (rivals.js `encode`), read one by one
 *
 * `<circuit>` is rivals.js `boardKey` (the week's board: its id, the week and its length) or `everKey`
 * (the board of all time: the same without the week); a run goes on both, each keeping the best. The
 * rules (firebase/database.rules.json) let only a phone seated as the player write, both together and
 * only lower; anyone reads. The times are read by index, the runs only for the rivals picked.
 *
 * Each reads the week's board, or with `{ ever: true }` the one of all time.
 *
 *   above(J, track, t)        → { rows: [{ jid, t, n, co }] (up to ABOVE just under t, any with t null; slowest last),
 *                                 rank (t's place, null when more than ABOVE are faster or t is null) }
 *   mine(J, track)            → this player's time there, or null
 *   ghostOf(J, track, jid)    → their run, decoded (not yet checked: rivals.js `realistic`), or null
 *   submit(J, track, ghost, { week })   → { week, ever }: which boards took the run (each only one better
 *                                           than the one it keeps; `week: false` for a run of another week)
 */
import { HORA } from '../assets/js/jugador.js';
import { esPais } from '../assets/js/records.js';
import { boardKey, everKey, encode, decode, carNumber } from './rivals.js';

/** The car a run was driven in, as a board row keeps it (`c`, `p`, `num`): only what reads as an id or a number. */
export function carOf(ghost) {
  const id = v => (typeof v === 'string' && /^[a-z]{2,12}$/.test(v) ? v : null);
  const c = id(ghost?.colour), p = id(ghost?.pattern), num = carNumber(ghost?.number);
  return { ...(c ? { c } : {}), ...(p ? { p } : {}), ...(num ? { num } : {}) };
}

const keyOf = (track, ever) => (ever ? everKey(track) : boardKey(track));

export const ABOVE = 100;

export async function above(J, track, t, { ever = false } = {}) {
  const rows = (await J.almacen.debajo(`driftTimes/${keyOf(track, ever)}`, 't', Number.isFinite(t) ? t : null, ABOVE))
    .filter(r => /^[a-z0-9]{8}$/.test(r.id) && Number.isFinite(r.t) && typeof r.n === 'string')
    .map(r => ({ jid: r.id, t: r.t, n: r.n, co: esPais(r.co) ? r.co : '', ...carOf({ colour: r.c, pattern: r.p, number: r.num }) }));
  return { rows, rank: Number.isFinite(t) && rows.length < ABOVE ? rows.length + 1 : null };
}

export async function mine(J, track, { ever = false } = {}) {
  const jid = J.yo()?.jid;
  if (!jid) return null;
  const t = (await J.almacen.get(`driftTimes/${keyOf(track, ever)}/${jid}`))?.t;
  return Number.isFinite(t) ? t : null;
}

export async function ghostOf(J, track, jid) {
  const row = await J.almacen.get(`driftGhosts/${boardKey(track)}/${jid}`);
  return typeof row?.g === 'string' ? decode(row.g) : null;
}

export async function submit(J, track, ghost, { week = true } = {}) {
  const yo = J.yo();
  const took = { week: false, ever: false };
  if (!yo?.jid || !yo.n || !ghost) return took;
  const better = async ever => { const kept = await mine(J, track, { ever }); return kept === null || ghost.time < kept; };
  [took.week, took.ever] = await Promise.all([week ? better(false) : false, better(true)]);
  const writes = {};
  for (const [on, k] of [[took.week, boardKey(track)], [took.ever, everKey(track)]]) {
    if (!on) continue;
    writes[`driftTimes/${k}/${yo.jid}`] = { t: ghost.time, n: yo.n, at: HORA, ...(esPais(yo.co) ? { co: yo.co } : {}), ...carOf(ghost) };
    writes[`driftGhosts/${k}/${yo.jid}`] = { t: ghost.time, g: encode(ghost) };
  }
  if (took.week || took.ever) await J.almacen.update(writes);
  return took;
}
