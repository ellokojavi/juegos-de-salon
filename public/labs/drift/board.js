/**
 * Drift: each circuit's board (lab; the owner, 2026-12-01, the rivals of rivals.js). A player with a
 * profile keeps their best time on each circuit, and the run that made it, so others can race it:
 *
 *   driftTimes/<circuit>/<jid>    { t, n, co?, at }   the time that counts (ms), the profile's name and country
 *   driftGhosts/<circuit>/<jid>   { t, g }            that run (rivals.js `encode`), read one by one
 *
 * `<circuit>` is rivals.js `boardKey` (its id and length: a circuit drawn again starts a new board). The
 * rules (firebase/database.rules.json) let only a phone seated as the player write, both together and
 * only lower; anyone reads. The times are read by index, the runs only for the rivals picked.
 *
 *   above(J, track, t)        → { rows: [{ jid, t, n, co }] (up to ABOVE just under t, any with t null; slowest last),
 *                                 rank (t's place, null when more than ABOVE are faster or t is null) }
 *   mine(J, track)            → this player's time there, or null
 *   ghostOf(J, track, jid)    → their run, decoded (not yet checked: rivals.js `realistic`), or null
 *   submit(J, track, ghost)   → whether the board took a run (only better than the one kept)
 */
import { HORA } from '../../assets/js/jugador.js';
import { esPais } from '../../assets/js/records.js';
import { boardKey, encode, decode } from './rivals.js';

export const ABOVE = 100;

export async function above(J, track, t) {
  const rows = (await J.almacen.debajo(`driftTimes/${boardKey(track)}`, 't', Number.isFinite(t) ? t : null, ABOVE))
    .filter(r => /^[a-z0-9]{8}$/.test(r.id) && Number.isFinite(r.t) && typeof r.n === 'string')
    .map(r => ({ jid: r.id, t: r.t, n: r.n, co: esPais(r.co) ? r.co : '' }));
  return { rows, rank: Number.isFinite(t) && rows.length < ABOVE ? rows.length + 1 : null };
}

export async function mine(J, track) {
  const jid = J.yo()?.jid;
  if (!jid) return null;
  const t = (await J.almacen.get(`driftTimes/${boardKey(track)}/${jid}`))?.t;
  return Number.isFinite(t) ? t : null;
}

export async function ghostOf(J, track, jid) {
  const row = await J.almacen.get(`driftGhosts/${boardKey(track)}/${jid}`);
  return typeof row?.g === 'string' ? decode(row.g) : null;
}

export async function submit(J, track, ghost) {
  const yo = J.yo();
  if (!yo?.jid || !yo.n || !ghost) return false;
  const k = boardKey(track), kept = await mine(J, track);
  if (kept !== null && kept <= ghost.time) return false;
  await J.almacen.update({
    [`driftTimes/${k}/${yo.jid}`]: { t: ghost.time, n: yo.n, at: HORA, ...(esPais(yo.co) ? { co: yo.co } : {}) },
    [`driftGhosts/${k}/${yo.jid}`]: { t: ghost.time, g: encode(ghost) },
  });
  return true;
}
