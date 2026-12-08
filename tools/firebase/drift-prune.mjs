#!/usr/bin/env node
/**
 * Derrape: the runs of closed week boards, pruned (the review of 2026-12-07: a run is ~29 KB, every one
 * was kept twice, on its week's board and on the board of all time, and no week's board was ever emptied).
 * A week's board is read again only for its champion (champions.js `championOf`), so of a closed week
 * this keeps only the champion's run: a phone that reads the champion later skips the runs that are gone
 * just as it skipped the ones it did not believe, and finds the same champion. A board of a closed week
 * that is not the week's course as raced now (another era or length) is never read: all its runs go.
 * The times (`driftTimes`, ~100 bytes a row) stay. Weeks closed for less than GRACE weeks are left whole.
 *
 *   node tools/firebase/drift-prune.mjs [--grace n]     lists what it would delete (n: closed weeks left whole, GRACE)
 *   node tools/firebase/drift-prune.mjs --apply [--backup <file>]   deletes it, first writing the runs to <file>
 *
 * Run every Monday by the Drift prune workflow (.github/workflows/drift-prune.yml), its backup kept as
 * the run's artifact. Needs the administrator key (firebase-admin.mjs).
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { weekOf, TRACKS, courseFor } from '../../public/drift/tracks.js';
import { buildTrack } from '../../public/drift/engine.js';
import { boardKey } from '../../public/drift/rivals.js';
import { championOf, msOfWeek } from '../../public/drift/champions.js';
import { weekOfKey } from './drift-week-check.mjs';

/** Closed weeks younger than this many weeks are left whole. */
export const GRACE = 1;

/** The board key a phone reads for week wk's champion (champions.js), or null. */
export function championKey(wk) {
  const def = TRACKS[courseFor(msOfWeek(wk))];
  return def ? boardKey(buildTrack(def), msOfWeek(wk)) : null;
}

/**
 * What to delete. Pure: `keys` the week boards of driftGhosts with their jids ({ key: [jid] }),
 * `champions` { key: jid | null } for the boards a phone reads, `now` this week.
 * → [{ key, jids: 'all' | [jid] }]
 */
export function plan(keys, champions, now, keyOf = championKey, grace = GRACE) {
  const out = [];
  for (const [key, jids] of Object.entries(keys)) {
    const wk = weekOfKey(key);
    if (wk === null || wk >= now - grace) continue;
    if (key !== keyOf(wk)) { out.push({ key, jids: 'all' }); continue; }
    const keep = champions[key];
    const drop = jids.filter(j => j !== keep);
    if (drop.length) out.push({ key, jids: drop });
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { firebaseConfig } = await import('../../public/assets/js/firebase-config.js');
  const { token, write } = await import('./firebase-admin.mjs');
  const t = await token();
  const rest = async (path, q = {}) => {
    const qs = new URLSearchParams({ ...q, access_token: t });
    const r = await fetch(`${firebaseConfig.databaseURL}/${path}.json?${qs}`);
    if (!r.ok) throw new Error(`could not read ${path}/ (HTTP ${r.status})`);
    return r.json();
  };
  // The store as a phone reads it (jugador-firebase.js `get` and `debajo`), as administrator
  const J = { almacen: {
    get: path => rest(path),
    async debajo(path, field, until, n) {
      const q = { orderBy: JSON.stringify(field), limitToLast: n + 1 };
      if (until != null) q.endAt = JSON.stringify(Number(until));
      const rows = Object.entries((await rest(path, q)) || {}).map(([id, r]) => ({ id, ...r }));
      return rows.filter(r => typeof r[field] === 'number' && (until == null || r[field] < until)).sort((a, b) => a[field] - b[field]).slice(-n);
    },
  } };
  const g = process.argv.indexOf('--grace'), grace = g > 0 ? Number(process.argv[g + 1]) : GRACE;
  const now = weekOf(Date.now()), keys = {};
  for (const key of Object.keys((await rest('driftGhosts', { shallow: 'true' })) || {})) {
    const wk = weekOfKey(key);
    if (wk !== null && wk < now - grace) keys[key] = Object.keys((await rest(`driftGhosts/${key}`, { shallow: 'true' })) || {});
  }
  const champions = {};
  for (const key of Object.keys(keys)) if (key === championKey(weekOfKey(key))) champions[key] = await championOf(J, weekOfKey(key));
  const todo = plan(keys, champions, now, championKey, grace);
  const count = todo.reduce((a, x) => a + (x.jids === 'all' ? keys[x.key].length : x.jids.length), 0);
  for (const x of todo) console.log(`${x.key}: ${x.jids === 'all' ? `all ${keys[x.key].length} (not a board a phone reads)` : `${x.jids.length}, keeping the champion ${champions[x.key] || '(none)'}`}`);
  if (!process.argv.includes('--apply')) { console.log(`Would delete ${count} run(s) on ${todo.length} closed week board(s). Run with --apply.`); process.exit(0); }
  const at = process.argv.indexOf('--backup'), backup = at > 0 ? process.argv[at + 1] : null;
  if (backup) {
    const saved = {};
    for (const x of todo) saved[x.key] = x.jids === 'all' ? await rest(`driftGhosts/${x.key}`) : Object.fromEntries(await Promise.all(x.jids.map(async j => [j, await rest(`driftGhosts/${x.key}/${j}`)])));
    writeFileSync(backup, JSON.stringify(saved));
  }
  for (const x of todo) {
    if (x.jids === 'all') await write(`driftGhosts/${x.key}`, 'DELETE', undefined, t);
    else await write(`driftGhosts/${x.key}`, 'PATCH', Object.fromEntries(x.jids.map(j => [j, null])), t);
  }
  console.log(`✓ deleted ${count} run(s) on ${todo.length} closed week board(s)${backup ? `, backup in ${backup}` : ''}`);
}
