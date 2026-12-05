/**
 * Drift: the week's champion and the designs they win (the owner, 2026-12-04: «entregarle al campeón de la
 * semana uno de los tres premios … hay que salir campeón 3 semanas para obtener los tres patrones. En
 * orden sería: Cuadros, Dorado y Bandera»).
 *
 * The champion of a week is the fastest time on that week's board (board.js `driftTimes/<boardKey>`),
 * read once the week is over: a closed week's board takes no more runs (a run goes up to the week it was
 * driven in, rivals.js `thisWeek`), so its champion never changes and is kept on the phone once read.
 * Each week won gives the next prize in PRIZES' order (patterns.js), so the prizes follow the profile
 * (its `jid`): on any phone, the same weeks give the same designs.
 *
 *   FIRST_WEEK                         the first week whose board counts (the week boards began, 2026-12-02)
 *   weeksToCheck(now)                  the closed weeks, FIRST_WEEK up to last week
 *   msOfWeek(wk)                       a moment in the middle of week wk
 *   championOf(J, wk)                  the jid of that week's fastest, or null (no times)
 *   wins(J, jid, now, storage)         how many closed weeks the player won (read once per week, then kept)
 *   prizesFor(n)                       the designs n weeks won give: the first n of PRIZES
 */
import { TRACKS, courseFor, weekOf } from './tracks.js';
import { boardKey } from './rivals.js';
import { PRIZES } from './patterns.js';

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
export async function championOf(J, wk) {
  const track = TRACKS[courseFor(msOfWeek(wk))];
  if (!track) return null;
  const rows = (await J.almacen.debajo(`driftTimes/${boardKey(track, msOfWeek(wk))}`, 't', null, READ))
    .filter(r => /^[a-z0-9]{8}$/.test(r.id) && Number.isFinite(r.t));
  if (!rows.length) return null;
  return rows.reduce((a, b) => (b.t < a.t ? b : a)).id;
}

const KEY = 'juegos-de-salon:drift:champions';
const read = storage => { try { const o = JSON.parse(storage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } };
const write = (storage, o) => { try { storage.setItem(KEY, JSON.stringify(o)); } catch (_) {} };

export async function wins(J, jid, now = Date.now(), storage = globalThis.localStorage) {
  if (!J || !jid) return 0;
  const kept = read(storage);
  let n = 0, changed = false;
  for (const wk of weeksToCheck(now)) {
    if (!(wk in kept)) {
      try { kept[wk] = await championOf(J, wk); changed = true; } catch (_) { continue; }
    }
    if (kept[wk] === jid) n++;
  }
  if (changed) write(storage, kept);
  return n;
}

export const prizesFor = n => PRIZES.slice(0, Math.max(0, Math.min(PRIZES.length, n)));
