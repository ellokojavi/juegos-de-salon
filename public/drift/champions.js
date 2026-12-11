/**
 * Drift: the week's champion and the designs they win (the owner, 2026-12-04: «entregarle al campeón de la
 * semana uno de los tres premios … hay que salir campeón 3 semanas para obtener los tres patrones. En
 * orden sería: Cuadros, Dorado y Bandera»).
 *
 * The champion of a week is the fastest time on that week's board (board.js `driftTimes/<boardKey>`)
 * whose run is one the car could have driven (the owner, 2026-12-05: a made-up time must not win):
 * its run (`driftGhosts`) passes rivals.js `realistic`, as the rivals' runs do, with the floor of the
 * course's virtual drivers (`floorOf(ladder)`); a time that does not is passed over for the next. It is
 * read once the week is over: a closed week's board takes no more runs (a run goes up to the week it was
 * driven in, rivals.js `thisWeek`), so its champion never changes and is kept on the phone once read.
 * Each week won gives the next prize in PRIZES' order (patterns.js), so the prizes follow the profile
 * (its `jid`): on any phone, the same weeks give the same designs.
 *
 *   FIRST_WEEK                         the first week whose board counts (the week boards began, 2026-12-02)
 *   weeksToCheck(now)                  the closed weeks, FIRST_WEEK up to last week
 *   msOfWeek(wk)                       a moment in the middle of week wk
 *   championOf(J, wk, { floorFor, check }) the jid of that week's fastest believable run, or null (none)
 *   wins(J, jid, now, storage, opts)       how many closed weeks the player won (read once per week, then kept)
 *   prizesFor(n)                       the designs n weeks won give: the first n of WEEK_PRIZES
 *   beatAce(J, jid, now, storage, opts) whether the player's best on a round of the championship reached its
 *                                      ace (season.js `levelOf`, the level «As» the Circuitos tab shows) with a
 *                                      time a person can drive (over the course's floor): it gives La Franja
 *                                      (patterns.js ACE_PRIZE; the owner, 2026-12-10, for Pancho, the first to
 *                                      beat an ace, «y para todos los que le ganen a un as»). A closed round's
 *                                      answer is kept on the phone; the round being raced is read again each visit.
 */
import { TRACKS, courseFor, weekOf } from './tracks.js';
import { buildTrack } from './engine.js';
import { boardKey, decode, realistic, ladder, floorOf } from './rivals.js';
import { WEEK_PRIZES } from './patterns.js';
import { medalsOf, pacerGhost } from './pacer.js';
import { aceOf, OLD_ACE, levelOf, rounds, boardKeyOf } from './season.js';

export const FIRST_WEEK = weekOf(Date.UTC(2026, 11, 2, 12));
const DAY = 864e5;

export const msOfWeek = wk => (wk * 7) * DAY + DAY / 2;
export function weeksToCheck(now = Date.now()) {
  const out = [];
  for (let wk = FIRST_WEEK; wk < weekOf(now); wk++) out.push(wk);
  return out;
}

/** How many rows of a week's board are read to find its fastest (the store reads the slowest under a limit). */
const READ = 100;
/** The fastest runs checked, at most: past them a week has no believable champion. */
const CHECK = 10;
/** The floor of a course's believable times (rivals.js): FLOOR × its fastest virtual driver. */
const ladderFloor = async track => floorOf(await ladder(track), aceOf(medalsOf(pacerGhost(track, { level: 'expert' }), track.id)));

export async function championOf(J, wk, { floorFor = ladderFloor, check = realistic } = {}) {
  // (the course as raced: its length is the built road's, which the board's key carries)
  const def = TRACKS[courseFor(msOfWeek(wk))];
  if (!def) return null;
  const track = buildTrack(def);
  const key = boardKey(track, msOfWeek(wk));
  const rows = (await J.almacen.debajo(`driftTimes/${key}`, 't', null, READ))
    .filter(r => /^[a-z0-9]{8}$/.test(r.id) && Number.isFinite(r.t))
    .sort((a, b) => a.t - b.t).slice(0, CHECK);
  if (!rows.length) return null;
  const floor = await floorFor(track);
  for (const r of rows) {
    const row = await J.almacen.get(`driftGhosts/${key}/${r.id}`);
    const ghost = typeof row?.g === 'string' ? decode(row.g) : null;
    if (ghost && ghost.time === r.t && check(ghost, track, floor)) return r.id;
  }
  return null;
}

const KEY = 'juegos-de-salon:drift:champions';
const read = storage => { try { const o = JSON.parse(storage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } };
const write = (storage, o) => { try { storage.setItem(KEY, JSON.stringify(o)); } catch (_) {} };

export async function wins(J, jid, now = Date.now(), storage = globalThis.localStorage, opts = {}) {
  if (!J || !jid) return 0;
  const kept = read(storage);
  let n = 0, changed = false;
  for (const wk of weeksToCheck(now)) {
    if (!(wk in kept)) {
      try { kept[wk] = await championOf(J, wk, opts); changed = true; } catch (_) { continue; }
    }
    if (kept[wk] === jid) n++;
  }
  if (changed) write(storage, kept);
  return n;
}

export const prizesFor = n => WEEK_PRIZES.slice(0, Math.max(0, Math.min(WEEK_PRIZES.length, n)));

/** A course's medals, as the game shows them (the expert pacer's run). */
const medalsAt = track => medalsOf(pacerGhost(track, { level: 'expert' }), track.id);
/** A round's ace: 3 % under gold, or on round 1 of season 1 the fastest virtual driver's (season.js `OLD_ACE`). */
const aceAt = async (track, r, medals) => (OLD_ACE(r) ? Math.min(...(await ladder(track)).map(v => v.ghost.time)) : aceOf(medals));

const ACES = 'juegos-de-salon:drift:aces';
export async function beatAce(J, jid, now = Date.now(), storage = globalThis.localStorage, { aceFor = aceAt, floorFor = ladderFloor, medalsFor = medalsAt } = {}) {
  if (!J || !jid) return false;
  let kept = {};
  try { kept = JSON.parse(storage.getItem(ACES) || '{}') || {}; } catch (_) {}
  const keep = () => { try { storage.setItem(ACES, JSON.stringify(kept)); } catch (_) {} };
  for (const r of rounds(now)) {
    const id = `${jid}:${r.season}-${r.n}`;
    if (kept[id] === true) return true;
    if (kept[id] === false) continue;
    const def = TRACKS[r.course];
    if (!def) continue;
    const track = buildTrack(def);
    const times = (await Promise.all(r.weeks.map(w => J.almacen.get(`driftTimes/${boardKeyOf(track, w)}/${jid}`).catch(() => null))))
      .map(x => x?.t).filter(Number.isFinite);
    const t = times.length ? Math.min(...times) : NaN, medals = Number.isFinite(t) ? medalsFor(track) : null;
    const won = !!medals && levelOf(t, medals, await aceFor(track, r, medals)) === 4 && t >= await floorFor(track);
    if (won) { kept[id] = true; keep(); return true; }
    if (r.closed) { kept[id] = false; keep(); }
  }
  return false;
}
