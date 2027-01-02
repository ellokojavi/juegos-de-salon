/**
 * Drift: the three rivals (the owner, 2026-12-01: «los 3 mejores tiempos por sobre el tiempo actual del
 * usuario del ranking general. Por ejemplo, si yo estoy sexto, que me ponga el quinto, el cuarto y el
 * tercero … si estoy en el primer lugar o el segundo lugar, combinar un usuario fantasma más profesional,
 * de acuerdo al tiempo del usuario, con otros que sean reales … Si soy el primero histórico, solamente
 * usuarios virtuales que tengan mejores tiempos … todo usuario tiene que ser realista»).
 *
 * The cover's second choice of ghost races the three times just above the player's on the circuit's
 * board (board.js): the real players' own runs, the nearest first. Where there are fewer than three
 * above (second or third place, the first, or nobody yet), virtual drivers fill the places: simulated
 * drivers (pacer.js) of a skill between the novice's and the ace's, each racing the circuit through the
 * real engine, so a virtual time is one a car really drove with a person's hands. The fills are the
 * virtual times above the player's own, the nearest first, each SPREAD of the race apart from the
 * others, so they race as three cars and not as one; and one of them is slower than the player (EASY),
 * a car to pass and leave behind.
 *
 * Faster than everyone (the owner, 2026-12-02: «si selecciono el modo "los 3 de arriba" soy el mejor,
 * agrega 3 IAs realistas con tiempos aleatorios, que corran mejor que yo»): with nobody above, real or
 * virtual, the places go to the ladder's fastest race driven a little sooner (ghost.js `hastened`), at
 * random times BEYOND of the player's own ahead, each SPREAD_BEYOND further: three cars to chase, none
 * out of reach, and no slower one. Where a place is still left beside rivals above, it is filled the same way.
 *
 * Realistic: a virtual rival is a real race by construction, and none is faster than the ace (the
 * quickest hands a person brings: the circuit's ceiling). A real player's run counts only if it is one
 * the car could have driven (`realistic`): the right circuit, its laps all done, never faster between
 * two samples than the car can go, its clock matching its samples, its clocks on the road no more than
 * the road holds, and no faster than FLOOR × the ace's time.
 *
 *   ladder(track, each?)            → [{ q, ghost }] the virtual drivers, slowest first (LADDER of them)
 *   realistic(ghost, track, floor)  → whether a real run could have been driven
 *   choose({ rows, me, virtual, medals, rnd }) → up to RIVALS: { kind: 'real', jid, n, co, t } | { kind: 'virtual', q, t } (q: the ladder's
 *                                    fastest, `beyond`: its race hastened to t), fastest first
 *   encode(ghost) / decode(text)    → a ghost as the board keeps it (a string, its samples packed: ghost.js `pack`) and back
 */
import { SAMPLE_MS, GHOST_V, pack, unpack } from './ghost.js';
import { weekOf } from './tracks.js';
import { levelAt, raceOf } from './pacer.js';
import { DEFAULT_TUNING } from './engine.js';

export const RIVALS = 3;
/**
 * The race the cover always starts (the owner, 2026-12-04: «siempre jugar contra el récord de uno mismo …
 * más los 2 mejores jugadores por encima … de no haber 2 jugadores mejores, 2 fantasmas que le
 * representen algún tipo de desafío»): the player's own record, by their name under a 👻, and ABOVE rivals.
 */
export const ABOVE = 2;
/** The virtual drivers' skills, novice (0) to ace (3): closer where a skill learnt makes a big step (22 races, about 6 ms each). */
export const LADDER = [0, 0.25, 0.4, 0.5, 0.75, 1, 1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4, 1.5, 1.6, 1.7, 1.8, 2, 2.25, 2.5, 2.75, 3];
/** A real run faster than this share of the ace's time is not one a person drove. */
export const FLOOR = 0.97;
/**
 * The car's fastest, m/s, over SPAN samples (half a second): a pad's push (top × padTop, 64 m/s) and a
 * hill's, with a tenth for the slope. Measured between two samples it dropped honest runs: a phone takes
 * a sample a frame late now and then, and the gap after it reads 81–86 m/s (Tomas and Sebastian, 123 s,
 * 2026-12-07; at 66, Daddy, Joseto and Carmen on launch day, 2026-12-05), while no stored run went past 64
 * over half a second. A single gap only has to stay under STEP (twice that speed: a sample a whole
 * interval late), so a jump across the map is still caught; the FLOOR on the time keeps a fast run out.
 */
export const TOP_SPEED = Math.round(DEFAULT_TUNING.top * DEFAULT_TUNING.padTop * 1.1);
export const SPAN = 5;
export const STEP = TOP_SPEED * 2 * SAMPLE_MS / 1000;
/** Two rivals this close (ms) are one: the next is taken instead. */
const APART = 300;
/** How far apart two virtual rivals finish, as a share of the race: 3.5 %, about 2.5 s on a race of 70 s (2 % at first). */
export const SPREAD = 0.035;
/** The virtual rival to leave behind: this share of the race slower than the player (3.5 s on 70 s), never over EASY_MOST. */
export const EASY = 0.05, EASY_MOST = 0.15;
/** A rival beyond the ladder: the first this share of the race ahead of the player (at random), each next one SPREAD_BEYOND more. */
export const BEYOND = [0.005, 0.015], SPREAD_BEYOND = [0.01, 0.02];

/** The virtual drivers of a circuit, slowest first; `each(i)` is called between races (a page yields there). */
export async function ladder(track, each = async () => {}) {
  const out = [];
  for (let i = 0; i < LADDER.length; i++) {
    const q = LADDER[i], ghost = raceOf(track, levelAt(q), { seed: `rival:${q}:${track.id}` });
    if (ghost) out.push({ q, ghost: { ...ghost, sim: 'virtual', name: undefined } });
    await each(i);
  }
  return out.sort((a, b) => b.ghost.time - a.ghost.time);
}

/** The time under which no real run is believed: FLOOR × the ladder's fastest. */
// (and under the ace's time when that is faster, `ace` from season.js aceOf: a run that beats the ace is never thrown out)
export const floorOf = (virtual, ace = Infinity) => virtual.length ? Math.round(Math.min(...virtual.map(v => v.ghost.time), Number.isFinite(ace) ? ace : Infinity) * FLOOR) : 0;

export function realistic(ghost, track, floor = 0) {
  if (!ghost || ghost.v !== GHOST_V || ghost.track !== track.id || ghost.len !== Math.round(track.length)) return false;
  const s = ghost.s;
  if (!Array.isArray(s) || s.length % 5 || s.length < 50 || !s.every(Number.isFinite)) return false;
  const n = s.length / 5, laps = track.laps || 1;
  if (!Number.isInteger(ghost.clock) || Math.abs(n * SAMPLE_MS - ghost.clock) > 3 * SAMPLE_MS) return false;
  // The time that counts is the clock, the time it crossed the line (nothing taken off since ghost v 4)
  if (ghost.b || ghost.time !== ghost.clock || ghost.time < floor) return false;
  // Every lap driven: it got round to the finish (the furthest sample: the last can read 0 past the line)
  let far = 0;
  for (let i = 0; i < n; i++) far = Math.max(far, s[i * 5 + 4]);
  if (far < laps * track.length - 40) return false;
  // Never faster than the car goes over half a second, and no jump between two samples
  const apart = (i, j) => Math.hypot(s[i * 5] - s[j * 5], s[i * 5 + 1] - s[j * 5 + 1]);
  for (let i = 1; i < n; i++) {
    if (apart(i, i - 1) > STEP) return false;
    if (i >= SPAN && apart(i, i - SPAN) > TOP_SPEED * SPAN * SAMPLE_MS / 1000) return false;
  }
  return true;
}

/**
 * The rivals: the real rows just above `me.t` (all of them when the player has no time yet), the nearest
 * first, up to RIVALS; the places left go to a virtual driver EASY slower than `me.t` and to those above it, SPREAD apart. Rows are { jid, t, n, co }
 * already checked; `virtual` is the ladder. Fastest first.
 */
/**
 * The leader's race (the owner, 2026-12-15: «un jugador que va primero debe competir contra los tres tiempos más
 * cercanos al As y los fantasmas que tengan mejor tiempo que él (bronce, plata, oro, etc.)»): with nobody above
 * on the board, the medals faster than the player's time, each a ghost at its time (`kind: 'medal'`, `level` 0
 * bronze to 3 the ace), the nearest RIVALS of them; past every medal, the ace's too, three drivers NEAR_ACE of
 * the ace's time, a little faster and slower. Each races the ladder's driver nearest its time, at that time
 * (ghost.js `hastened`). `medals`: [{ level, t }].
 */
export const NEAR_ACE = [-0.008, 0, 0.008];
function leader(mine, medals, virtual) {
  const nearest = t => virtual.reduce((a, v) => (Math.abs(v.ghost.time - t) < Math.abs(a.ghost.time - t) ? v : a)).q;
  const faster = medals.filter(m => m.t < mine).sort((a, b) => b.t - a.t).slice(0, RIVALS);
  if (faster.length) return faster.map(m => ({ kind: 'medal', level: m.level, q: nearest(m.t), beyond: true, t: m.t })).sort((a, b) => a.t - b.t);
  const ace = Math.min(...medals.map(m => m.t));
  return NEAR_ACE.map(k => Math.round(ace * (1 + k))).map(t => ({ kind: 'virtual', near: true, q: nearest(t), beyond: true, t }));
}

export function choose({ rows = [], me = {}, virtual = [], medals = null, n = RIVALS, easy = true, rnd = Math.random }) {
  const mine = Number.isFinite(me.t) ? me.t : Infinity;
  const above = rows.filter(r => r.jid !== me.jid && r.t < mine).sort((a, b) => a.t - b.t);
  if (medals && Number.isFinite(mine) && !above.length && virtual.length) return leader(mine, medals, virtual);
  const out = above.slice(-n).map(r => ({ kind: 'real', jid: r.jid, n: r.n, co: r.co, t: r.t }));
  const add = v => out.push({ kind: 'virtual', q: v.q, t: v.ghost.time });
  // One to leave behind (the owner, 2026-12-01: «que el tercero sea algo más lento que los otros para
  // poder dejarlo atrás con cierta facilidad»): where a virtual driver fills a place, one of them is slower
  // than the player, about EASY of the race (never more than EASY_MOST: a car that far back is no rival).
  // A player with no time yet has none: the slowest of the ladder is already the one to beat
  // (and only beside a rival ahead: with nobody faster the run races the record, as before)
  let slower = null;
  // (nobody faster at all: all three go beyond, none slower)
  const best = !out.length && !virtual.some(v => v.ghost.time < mine);
  // (`easy: false`, the race beside the player's own record: every fill is a challenge, none slower)
  if (easy && out.length < n && Number.isFinite(mine) && !best) {
    const want = mine * (1 + EASY);
    slower = virtual.filter(v => v.ghost.time > mine + APART && v.ghost.time <= mine * (1 + EASY_MOST))
      .sort((a, b) => Math.abs(a.ghost.time - want) - Math.abs(b.ghost.time - want))[0] || null;
  }
  // The virtual ones above the player, the nearest first, each SPREAD of the race apart from every rival
  // already in (the owner, 2026-12-01: «los tres competidores virtuales están un poco juntos y eso no da
  // tanto realismo», then «dale más separación»: the ladder's steps are tenths, so the three nearest
  // finished within a second of each other and drove as one car). Near the top of the ladder there may
  // not be three so far apart: the places left go to the nearest again, never one a hair (APART) from a
  // rival already in
  const room = n - (slower ? 1 : 0);
  const fills = virtual.filter(v => v.ghost.time < mine).sort((a, b) => b.ghost.time - a.ghost.time);
  for (const gap of [v => SPREAD * Math.min(mine, v.ghost.time), () => APART]) {
    for (const v of fills) {
      if (out.length >= room) break;
      if (out.some(o => Math.abs(o.t - v.ghost.time) < gap(v))) continue;
      add(v);
    }
  }
  if (slower && out.length) add(slower);
  // The places still left: the ladder's fastest, hastened ahead of the player (and of every rival in)
  const top = virtual.reduce((a, v) => !a || v.ghost.time < a.ghost.time ? v : a, null);
  const between = ([lo, hi]) => lo + (hi - lo) * rnd();
  let ahead = Math.min(mine, ...out.map(o => o.t)) * (1 - between(BEYOND));
  while (top && Number.isFinite(mine) && out.length < n) {
    out.push({ kind: 'virtual', q: top.q, beyond: true, t: Math.round(ahead) });
    ahead *= 1 - between(SPREAD_BEYOND);
  }
  return out.sort((a, b) => a.t - b.t);
}

/** A ghost as the board keeps it: its race, without the name (the board row carries it). */
export const encode = ghost => JSON.stringify({ v: ghost.v, track: ghost.track, len: ghost.len, time: ghost.time, clock: ghost.clock, ...(Array.isArray(ghost.s) ? { d: pack(ghost.s) } : {}), gates: ghost.gates, ...(ghost.colour ? { colour: ghost.colour } : {}), ...(ghost.pattern && ghost.pattern !== 'plain' ? { pattern: ghost.pattern } : {}), ...(ghost.co ? { co: ghost.co } : {}), ...(carNumber(ghost.number) ? { number: ghost.number } : {}) });
/** A car's number (livery.js NUMBER), or null. */
export const carNumber = n => (Number.isInteger(n) && n >= 1 && n <= 99 ? n : null);
export function decode(text) {
  try {
    const o = JSON.parse(text);
    if (!o || typeof o !== 'object') return null;
    // (`d`: the samples packed, ghost.js `pack`, since 2026-12-07; a run kept before has them as `s`)
    if (typeof o.d === 'string') { const s = unpack(o.d); if (!s) return null; o.s = s; delete o.d; }
    return o;
  } catch (_) { return null; }
}

/**
 * The course's key on the board, `<id><ERA><week>-<length>` (c07b2970-1612): its id and its length, so a
 * course drawn again starts a new board; ERA, so the boards started again when the pads began to push
 * instead of taking seconds off (2026-12-02: a time with clocks taken off is not the same race); and the
 * week (tracks.js `weekOf`), so each week's ranking starts empty (the owner, 2026-12-02: «agrega ranking
 * semanal. Una pista nueva vendrá cada semana»), and a course that comes back weeks later starts again.
 * The rules allow `[a-z0-9]{1,12}-[0-9]{2,5}` (firebase/database.rules.json): an id of 6 letters at
 * most, the era and a week of 4 digits (until the year 2161) fit.
 */
export const ERA = 'd';   // 'd' since the circuits were drawn again, longer, with room after the slow bends (2026-12-05); 'c' since the pads added to the turbo (2026-12-04)
export const boardKey = (track, ms = Date.now()) => `${track.id}${ERA}${weekOf(ms)}-${Math.round(track.length)}`;
/**
 * The course's board of all time, `<id><ERA>-<length>` (c07b-1612, the key every board had before the
 * week's): the best each player ever drove there, whatever the week (the owner, 2026-12-02: «el ranking
 * global de Derrape, que es para todos los tiempos»). A run goes on both.
 */
export const everKey = track => `${track.id}${ERA}-${Math.round(track.length)}`;
/** Whether a run kept on this phone was driven this week (`wk`, set at the finish): only such a run goes on the week's board. */
export const thisWeek = (ghost, ms = Date.now()) => !!ghost && ghost.wk === weekOf(ms);

/**
 * Who the rivals are, in words (the owner, 2026-12-02: «Daddy + dos computadores con niveles distintos» o
 * «Daddy, Juanjo y un computador»): the players by the names the ranking shows, the virtual drivers
 * counted with `bots` (rules.js `rivalsBots`: one, two, three of them); a 🤖 each until then, and a line
 * saying what the robot is.
 */
export function rivalsWords(rivals, bots, lang) {
  const names = rivals.filter(r => r.kind !== 'virtual').map(r => r.n || r.name), n = rivals.length - names.length;
  return new Intl.ListFormat(lang, { type: 'conjunction' }).format([...names, ...(n ? [bots[Math.min(n, bots.length) - 1]] : [])]);
}
