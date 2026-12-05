#!/usr/bin/env node
/**
 * Derrape's launch: the lab players' real times fill the boards on day one (the owner, 2026-12-05:
 * «mantén los tiempos que los jugadores reales de Labs han creado para popular las tablas»).
 *
 * 1. The week's course board: when this week races the same course as last week (the launch week,
 *    2026-12-06 to 12, races Lomas Suaves again), last week's times and ghosts are copied to this week's
 *    board (driftTimes, driftGhosts), each player's best kept if they already raced this week.
 * 2. Rankings' global table `drift` (records/drift, «siempre», and this Rankings week for a run of this
 *    week): each player's best over every course's board of all time, as the game writes it (result.js globalEntry: the score and the
 *    time scaled to an 80 s course), never over a better row already there.
 *
 *   node tools/firebase/drift-seed.mjs            # dry run: says what it would write
 *   node tools/firebase/drift-seed.mjs --apply    # writes it (the admin key, firebase-admin.mjs)
 *
 * Run it after the game's circuit lengths are final: a board's key carries the course's length.
 */
import { existsSync } from 'node:fs';
import { token, read, write } from './firebase-admin.mjs';
import { normalizar, esMejor, semana, SIEMPRE } from '../../public/assets/js/records.js';

const ROOT = new URL('../../public/', import.meta.url).pathname;
const dir = ['drift/', 'labs/drift/'].find(d => existsSync(ROOT + d + 'tracks.js'));
const mod = f => import(new URL(`../../public/${dir}${f}`, import.meta.url).href);
const [T, E, R, P, Res] = await Promise.all(['tracks.js', 'engine.js', 'rivals.js', 'pacer.js', 'result.js'].map(mod));

const APPLY = process.argv.includes('--apply');
const now = Date.now(), WEEK = 7 * 864e5;
const course = T.courseFor(now), track = E.buildTrack(T.TRACKS[course]);
const thisKey = R.boardKey(track, now), lastKey = R.boardKey(track, now - WEEK), everKey = R.everKey(track);
const t = await token();
const changes = {};

// 1. Last week's board carried into this week's, when the course is the same
if (T.courseFor(now - WEEK) === course && lastKey !== thisKey) {
  const [lastT, lastG, thisT] = await Promise.all([read(`driftTimes/${lastKey}`, t), read(`driftGhosts/${lastKey}`, t), read(`driftTimes/${thisKey}`, t)]);
  for (const [jid, row] of Object.entries(lastT || {})) {
    if (thisT?.[jid] && thisT[jid].t <= row.t) continue;
    changes[`driftTimes/${thisKey}/${jid}`] = row;
    if (lastG?.[jid]) changes[`driftGhosts/${thisKey}/${jid}`] = lastG[jid];
  }
  console.log(`week board: ${lastKey} → ${thisKey}, ${Object.keys(lastT || {}).length} players`);
} else console.log(`week board: ${course} is not last week's course (or the same key): nothing to carry`);

// 2. The global table from every course's board of all time (this era, the course's length today):
// each player's best scaled run; on this Rankings week too when that run was driven this week
const all = await read('driftTimes', t) || {};
const best = {};
for (const id of Object.keys(T.TRACKS)) {
  const tr = id === 'test' ? null : E.buildTrack(T.TRACKS[id]);
  const rows = tr && all[R.everKey(tr)];
  if (!rows) continue;
  const medals = P.medalsOf(P.pacerGhost(tr, { level: 'expert' }), tr.id);
  for (const [jid, row] of Object.entries(rows)) {
    const entry = Res.globalEntry(row.t, medals), r = entry && normalizar(entry);
    if (!r || r.s <= 0) continue;
    console.log(`  ${row.n}: ${E.clock(row.t)} on ${id} → ${r.s} pts · ${E.clock(r.ms)} on 80 s`);
    if (!best[jid] || esMejor(r, best[jid].r)) best[jid] = { r, row };
  }
}
const week = semana(now);
for (const [jid, { r, row }] of Object.entries(best)) {
  for (const p of semana(row.at || 0) === week ? [SIEMPRE, week] : [SIEMPRE]) {
    const before = await read(`records/drift/${p}/${jid}`, t);
    if (!esMejor(r, before)) continue;
    changes[`records/drift/${p}/${jid}`] = { ...r, at: row.at || now, n: row.n, ...(row.co ? { co: row.co } : {}) };
  }
}

console.log(`${Object.keys(changes).length} writes${APPLY ? '' : ' (dry run: --apply to write)'}`);
for (const k of Object.keys(changes)) console.log('  ' + k);
if (APPLY && Object.keys(changes).length) { await write('', 'PATCH', changes, t); console.log('written'); }
