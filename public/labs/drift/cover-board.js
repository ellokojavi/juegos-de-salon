/**
 * Drift: the circuit's ranking on the cover (the owner, 2026-12-01: «agrega una vista de ranking a la
 * portada (según el canon de portada). Usa data temporal de ranking de otros juegos para simular los
 * top-3 contendores y dar una sensación más real de juego»).
 *
 *   standIns(J, seed)                          → up to STAND_INS { n, co } from the site's all-round ranking
 *   boardRows({ real, virtual, names, me })    → { top: the first three, mine: the player's row below them or null }
 *
 * TEMPORARY, while the lab's boards are nearly empty: the three fastest virtual drivers' times (rivals.js
 * `ladder`, real races through the engine, none faster than the ace) carry names borrowed from the
 * all-round ranking of the other games, and stand among the circuit's real times. Remove `standIns` once
 * the circuits' boards have their own players (docs/rally/PROGRESS.md, Later).
 */
import { TODOTERRENO, SIEMPRE } from '../../assets/js/records.js';

export const STAND_INS = 3;
const TOP = 3;

/** The names to borrow: the all-round ranking's players, in an order fixed by `seed` (the circuit), so a circuit keeps its names. */
export async function standIns(J, seed = '') {
  const v = await J.tabla(TODOTERRENO, SIEMPRE, { top: 12 });
  const rows = (v?.top || []).filter(r => typeof r.n === 'string' && r.n.trim());
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return rows.map((r, i) => ({ r, k: Math.imul(h ^ (i + 1), 2654435761) >>> 0 }))
    .sort((a, b) => a.k - b.k).slice(0, STAND_INS).map(({ r }) => ({ n: r.n, co: r.co || '' }));
}

/**
 * The rows: the real times (`real`, { jid, t, n, co }, fastest first) and the stand-ins (the fastest
 * virtual times under the borrowed `names`), by time. `me` is { jid, t, n?, co? } (t null without a time; n and co the profile's): the
 * player's row is marked in the top three, or comes after them with its place.
 */
export function boardRows({ real = [], virtual = [], names = [], me = { jid: null, t: null } }) {
  const fast = virtual.map(v => v.ghost?.time ?? v.t).filter(Number.isFinite).sort((a, b) => a - b);
  const taken = new Set(real.map(r => r.n));
  const free = names.filter(x => !taken.has(x.n));
  const stand = free.slice(0, fast.length).map((x, i) => ({ jid: null, t: fast[i], n: x.n, co: x.co, standIn: true }));
  const rows = [...real.map(r => ({ ...r, yo: !!me.jid && r.jid === me.jid })), ...stand].sort((a, b) => a.t - b.t);
  // The player's own time, if the board does not hold it yet (kept on this phone only)
  if (Number.isFinite(me.t) && !rows.some(r => r.yo)) {
    rows.push({ jid: me.jid, t: me.t, n: me.n || '', co: me.co || '', yo: true });
    rows.sort((a, b) => a.t - b.t);
  }
  rows.forEach((r, i) => { r.place = i + 1; });
  const top = rows.slice(0, TOP), own = rows.find(r => r.yo);
  return { top, mine: own && own.place > TOP ? own : null };
}
