#!/usr/bin/env node
/**
 * Derrape's week boards hold only that week's runs (the owner, 2026-12-07: the week's ranking looked
 * the same as the global one on a Monday). Four Saturday runs had been copied, `at` and all, into the
 * board of the week that began on Sunday (`c07d2971-2138`), by no code in the repo; they were taken out
 * by hand, with a backup. This finds any such row again: a row on a week's board
 * (`driftTimes/<id><ERA><week>-<length>`) whose `at`, the server's hour it was written, falls in
 * another week (tracks.js `weekOf`, Sunday at midnight Pacific). A phone cannot write one: it writes
 * the week of the moment it writes, with the server's hour.
 *
 *   node tools/firebase/drift-week-check.mjs            lists them (exit 0)
 *   node tools/firebase/drift-week-check.mjs --alarm    also keeps one issue open while any is there, closed when none
 *
 * Run every hour by the heartbeat (notifications.yml). It never deletes: the owner decides, and the
 * row's run is on the global board too. Needs the administrator key (firebase-admin.mjs).
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { weekOf } from '../../public/drift/tracks.js';

/** The week of a week board's key, or null for a board of all time (`c07d-2138`). Pure. */
export const weekOfKey = k => { const m = /[a-z](\d{4})-\d{2,5}$/.exec(k); return m ? Number(m[1]) : null; };

/** The rows of `boards` ({ key: { jid: { at, n, t } } }) written outside their board's week. Pure, for the test. */
export function misplaced(boards) {
  const out = [];
  for (const [k, rows] of Object.entries(boards || {})) {
    const wk = weekOfKey(k);
    if (wk === null) continue;
    for (const [jid, r] of Object.entries(rows || {})) {
      if (Number.isFinite(r?.at) && weekOf(r.at) !== wk) out.push({ key: k, jid, n: r.n, at: r.at, week: weekOf(r.at) });
    }
  }
  return out;
}

export const ALARM_TITLE = 'Derrape: a week board holds runs from another week';
const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

function alarm(found) {
  const open = JSON.parse(gh('issue', 'list', '--state', 'open', '--search', `in:title "${ALARM_TITLE}"`, '--json', 'number,title')).filter(i => i.title === ALARM_TITLE);
  const body = `The heartbeat checks Derrape's week boards every hour (\`tools/firebase/drift-week-check.mjs\`). These rows were written in another week than their board's, so the week's ranking shows runs that are not this week's:\n\n${found.map(f => `- \`driftTimes/${f.key}/${f.jid}\` ${f.n}: written in week ${f.week} (${new Date(f.at).toISOString()})`).join('\n')}\n\nNo code writes such a row: find what copied it. Back up \`driftTimes\` and \`driftGhosts\` of the key, then remove the rows from both; the runs stay on the global board. This issue closes itself when none is left.`;
  if (found.length && !open.length) gh('issue', 'create', '--title', ALARM_TITLE, '--body', body);
  else if (found.length) gh('issue', 'edit', String(open[0].number), '--body', body);
  else for (const i of open) gh('issue', 'close', String(i.number), '--comment', 'No week board holds a run from another week now.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { token, read } = await import('./firebase-admin.mjs');
  const t = await token();
  const keys = Object.keys(await read('driftTimes', t, { shallow: true }) || {}).filter(k => weekOfKey(k) !== null);
  // Only the boards of the last two weeks: older ones are closed and their champion already read
  const now = weekOf(Date.now()), boards = {};
  for (const k of keys.filter(k => weekOfKey(k) >= now - 1)) boards[k] = await read(`driftTimes/${k}`, t);
  const found = misplaced(boards);
  if (process.argv.includes('--alarm')) alarm(found);
  console.log(found.length ? found.map(f => `✗ driftTimes/${f.key}/${f.jid} ${f.n}: written in week ${f.week}`).join('\n') : `✓ ${Object.keys(boards).length} week boards, every row in its week`);
}
