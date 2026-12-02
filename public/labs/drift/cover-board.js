/**
 * Drift: the circuit's ranking on the cover (the owner, 2026-12-01: «agrega una vista de ranking a la
 * portada (según el canon de portada). Usa data temporal de ranking de otros juegos para simular los
 * top-3 contendores y dar una sensación más real de juego»).
 *
 *   standIns(J, seed)                          → up to STAND_INS { jid, n, co } from the site's all-round ranking
 *                                                (a tap on one opens that player's sheet, as in every ranking)
 *   standRows({ real, virtual, names, me })    → the stand-ins alone, each with its virtual driver's ghost
 *   boardRows({ real, virtual, names, me })    → { top: the first TOP, mine: the player's row below them or null }
 *
 * TEMPORARY, while the lab's boards are nearly empty: the three fastest virtual drivers' times (rivals.js
 * `ladder`, real races through the engine, none faster than the ace) carry names borrowed from the
 * all-round ranking of the other games, and stand among the circuit's real times. Remove `standIns` once
 * the circuits' boards have their own players (docs/rally/PROGRESS.md, Later).
 */
import { TODOTERRENO, SIEMPRE } from '../../assets/js/records.js';

export const STAND_INS = 3;
/** Rows shown, as every ranking's (ranking.js reads ten). */
export const TOP = 10;

/** The names to borrow: the all-round ranking's players, in an order fixed by `seed` (the circuit), so a circuit keeps its names. */
export async function standIns(J, seed = '') {
  const v = await J.tabla(TODOTERRENO, SIEMPRE, { top: 12 });
  const rows = (v?.top || []).filter(r => typeof r.n === 'string' && r.n.trim());
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return rows.map((r, i) => ({ r, k: Math.imul(h ^ (i + 1), 2654435761) >>> 0 }))
    .sort((a, b) => a.k - b.k).slice(0, STAND_INS).map(({ r }) => ({ jid: r.jid || null, n: r.n, co: r.co || '' }));
}

/**
 * The stand-ins alone: the fastest virtual times (`virtual`, [{ ghost }]) under the borrowed `names`, never a
 * name a real player on the board has nor the player's own; each keeps its virtual driver's `ghost`, so
 * the cover's rivals race the very names the ranking shows (the owner, 2026-12-01).
 */
export function standRows({ real = [], virtual = [], names = [], me = { jid: null } }) {
  const fast = virtual.filter(v => Number.isFinite(v.ghost?.time ?? v.t)).sort((a, b) => (a.ghost?.time ?? a.t) - (b.ghost?.time ?? b.t));
  const taken = new Set(real.map(r => r.n));
  const free = names.filter(x => !taken.has(x.n) && !(me.jid && x.jid === me.jid) && !(me.n && x.n === me.n));
  return free.slice(0, fast.length).map((x, i) => ({ jid: x.jid || null, t: fast[i].ghost?.time ?? fast[i].t, n: x.n, co: x.co, standIn: true, ghost: fast[i].ghost || null }));
}

/**
 * The rows: the real times (`real`, { jid, t, n, co }, fastest first) and the stand-ins (the fastest
 * virtual times under the borrowed `names`), by time. `me` is { jid, t, n?, co? } (t null without a time; n and co the profile's): the
 * player's row is marked among the first TOP, or comes after them with its place.
 */
export function boardRows({ real = [], virtual = [], names = [], me = { jid: null, t: null } }) {
  const stand = standRows({ real, virtual, names, me });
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
