/**
 * Drift: the circuit's ranking on the cover (the owner, 2026-12-01: «agrega una vista de ranking a la
 * portada (según el canon de portada). Usa data temporal de ranking de otros juegos para simular los
 * top-3 contendores y dar una sensación más real de juego»).
 *
 *   standIns(J, seed)                          → STAND_INS { jid: null, n, co } of STAND_NAMES, made-up names
 *                                                no player has (no sheet to open: there is no player)
 *   standPick(virtual)                         → the three virtual drivers that stand in: the fastest, one behind, one well behind
 *   standRows({ real, virtual, names, me })    → the stand-ins alone, each with its virtual driver's ghost
 *   boardRows({ real, virtual, names, me })    → { top: the first TOP, mine: the player's row below them or null }
 *
 * TEMPORARY, while the lab's boards are nearly empty: three virtual drivers' times, spread from the
 * fastest to one easy to beat (`standPick`; rivals.js
 * `ladder`, real races through the engine, none faster than the ace) carry made-up names (`STAND_NAMES`;
 * the owner, 2026-12-04: «usemos nombres de usuarios que hoy no existen para que no se confundan con los
 * reales»; until then they borrowed the all-round ranking's), and stand among the circuit's real times.
 * They are worked out on the phone, never written to the board: the testers' times there are real and
 * stay. At the launch `standIns` goes, and with it every made-up time (docs/rally/PROGRESS.md, Later).
 */

export const STAND_INS = 3;
/**
 * Which virtual drivers stand in (the owner, 2026-12-01: «dale más separación a los corredores virtuales
 * y que el tercero sea algo más lento que los otros para poder dejarlo atrás con cierta facilidad»): the
 * ladder's fastest, and the ones nearest STAND_PACE × its time: one an eighth behind, one a third
 * behind (between the simulated intermediate and the novice: a time a player beats in a few runs).
 * Until then they were the fastest, the third and the sixth, a few tenths apart, and raced as one car.
 */
export const STAND_PACE = [1, 1.12, 1.33];
export function standPick(virtual) {
  const list = virtual.filter(v => Number.isFinite(v.ghost?.time)).sort((a, b) => a.ghost.time - b.ghost.time), out = [];
  if (!list.length) return out;
  for (const k of STAND_PACE) {
    const want = list[0].ghost.time * k;
    const v = list.filter(x => !out.includes(x)).sort((a, b) => Math.abs(a.ghost.time - want) - Math.abs(b.ghost.time - want))[0];
    if (v) out.push(v);
  }
  return out;
}
/** Rows shown, as every ranking's (ranking.js reads ten). */
export const TOP = 10;

/**
 * The made-up names (none a player had on 2026-12-04, not even the first name), each with a flag.
 * A circuit takes three of them in an order fixed by its id, so it keeps its names.
 */
export const STAND_NAMES = [
  ['Tato Bravo', 'CL'], ['Nico Rebolledo', 'CL'], ['Vale Ugarte', 'AR'], ['Lalo Pizarro', 'PE'],
  ['Fede Aráoz', 'AR'], ['Caro Mendes', 'BR'], ['Bruno Leal', 'BR'], ['Maite Ochoa', 'MX'],
  ['Rafa Quintana', 'CO'], ['Sole Ibarra', 'UY'], ['Tomi Varela', 'ES'], ['Lu Cardoso', 'PT'],
].map(([n, co]) => ({ jid: null, n, co }));

/**
 * The made-up names of the circuit `seed`: none since the launch (the owner, 2026-12-05: «aparecen nombres de
 * jugadores ficticios en el ranking … elimínalos … usa los nombres de los jugadores reales»). The boards show
 * only real players' times, and a rival missing above the player is a virtual driver, named as one.
 * `STAND_ON` brings the made-up names back (the lab's tests of the stand-ins read it).
 */
export const STAND_ON = false;
export async function standIns(J, seed = '', { on = STAND_ON } = {}) {
  if (!on) return [];
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return STAND_NAMES.map((r, i) => ({ r, k: Math.imul(h ^ (i + 1), 2654435761) >>> 0 }))
    .sort((a, b) => a.k - b.k).slice(0, STAND_INS).map(({ r }) => ({ ...r }));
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
  // (the player's own time kept before its car was: the car they have, as «Tu auto» shows it)
  const isMe = r => !!me.jid && r.jid === me.jid;
  const rows = [...real.map(r => ({ ...r, yo: isMe(r), ...(isMe(r) && !r.c && me.c ? { c: me.c, p: me.p } : {}) })), ...stand].sort((a, b) => a.t - b.t);
  // The player's own time, if the board does not hold it yet (kept on this phone only)
  if (Number.isFinite(me.t) && !rows.some(r => r.yo)) {
    rows.push({ jid: me.jid, t: me.t, n: me.n || '', co: me.co || '', ...(me.c ? { c: me.c, p: me.p } : {}), yo: true });
    rows.sort((a, b) => a.t - b.t);
  }
  rows.forEach((r, i) => { r.place = i + 1; });
  const top = rows.slice(0, TOP), own = rows.find(r => r.yo);
  return { top, mine: own && own.place > TOP ? own : null };
}
