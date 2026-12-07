// How a session learns what became of its PR (D-400): it waits, asking GitHub every minute, until
// the PR merges or closes, or something needs the session (a required check red, a conflict). Run
// in the background right after turning on auto-merge, it costs no tokens while it waits, works in
// any environment with `gh`, and does not depend on the app's PR monitor reading in time (which is
// why the `end-to-end` check used to be held two minutes, D-323).
//
//   node tools/agents/wait-pr.mjs <n> [--every 60] [--max-hours 2]
//
// It prints one line and exits: `merged`, `closed`, `failed: <check>`, `conflict`, `no checks` or `timeout`,
// with code 0 for merged and 1 otherwise, or `unreadable` (code 3) when GitHub could not be read
// several times in a row. The session then checks on GitHub and does what follows.
// It reads the PR with `gh pr view` and, where that fails (some cloud sessions refuse GitHub's
// GraphQL API), with the REST API; it no longer retries one error forever in silence (D-441: a
// session's PR went red and its waiter kept "trying again" for 25 minutes). A PR it stops watching,
// on a timeout or anything else, is not lost: pending-watch.yml lists stuck PRs every day.
// A conflict counts only once it is read CONFLICT_READS times in a row: right after a push GitHub
// still reports the head before it (and recomputes mergeability lazily), so a single read said
// `conflict` for PRs that were mergeable (#919, #928). A conflict only in generated files (the
// decisions index, docs/facts.json, the README's generated blocks) is resolved by sync-pr.mjs, once,
// when run from the PR's own worktree, and the wait goes on (D-580); a real one is reported.
// A PR on which GitHub started no check at all (#2211, 2026-12-07: not even its preview, for 43 minutes,
// while other PRs ran) is woken once with `gh pr update-branch` after NO_CHECKS_MIN minutes, which sends
// the event its workflows wait for; if that cannot wake it, `no checks` is reported instead of a silent timeout.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sync } from './sync-pr.mjs';

/** Consecutive failed reads before giving up (D-441). */
export const MAX_ERRORS = 5;

/** Consecutive reads that must say conflict before it is reported (a stale read is not one). */
export const CONFLICT_READS = 3;

/**
 * Consecutive reads that must show a red required check before it is reported (2026-11-29: right after
 * a push, the first read still listed the previous commit's red end-to-end, though GitHub already showed
 * the new head; a minute later the new runs had replaced it).
 */
export const FAILED_READS = 2;

/** A red check read once is held back until FAILED_READS reads in a row show it: { seen, reds }. */
export function holdRed(seen, reds = 0) {
  if (!String(seen || '').startsWith('failed')) return { seen, reds: 0 };
  const n = reds + 1;
  return { seen: n >= FAILED_READS ? seen : null, reds: n };
}

/**
 * Whether to stop on what was just read. A conflict only stops after CONFLICT_READS reads in a
 * row; anything else stops at once. Returns { stop, conflicts } with the updated streak.
 */
export function settle(seen, conflicts = 0) {
  if (seen !== 'conflict') return { stop: !!seen, conflicts: 0 };
  const n = conflicts + 1;
  return { stop: n >= CONFLICT_READS, conflicts: n };
}

/** Minutes an open PR may show no check at all before it is woken (and then reported). */
export const NO_CHECKS_MIN = 10;

/** Whether an open PR has waited NO_CHECKS_MIN minutes since `since` (ms) with no check started. */
export function unstarted({ state, checks }, since, now = Date.now()) {
  return state === 'OPEN' && !checks.length && now - since >= NO_CHECKS_MIN * 60 * 1000;
}

/** The checks `main` requires (D-216). */
export const REQUIRED = ['tests', 'end-to-end'];

/**
 * What the PR's state means for the session, or null to keep waiting.
 * @param {{ state: string, mergeable: string, checks: { name: string, conclusion: string|null }[] }} pr
 */
export function outcome({ state, mergeable, checks }) {
  if (state === 'MERGED') return 'merged';
  if (state === 'CLOSED') return 'closed';
  // CANCELLED is not red (D-618): a newer push, or the merge queue on a behind PR, cancels a run and another follows
  const red = checks.find(c => REQUIRED.includes(c.name) && ['FAILURE', 'TIMED_OUT', 'ACTION_REQUIRED'].includes(c.conclusion));
  if (red) return `failed: ${red.name}`;
  if (mergeable === 'CONFLICTING') return 'conflict';
  return null;
}

/**
 * The same state through the REST API (D-441): `pulls/<n>` and the check runs of its head commit,
 * shaped as `gh pr view` gives it. `mergeable_state` "dirty" is a conflict.
 */
export function fromRest(pull, runs) {
  return {
    state: pull.merged ? 'MERGED' : pull.state === 'closed' ? 'CLOSED' : 'OPEN',
    mergeable: pull.mergeable_state === 'dirty' ? 'CONFLICTING' : 'MERGEABLE',
    checks: runs.map(c => ({ name: c.name, conclusion: c.conclusion ? c.conclusion.toUpperCase() : null })),
    head: pull.head?.sha,
  };
}

const run = args => JSON.parse(execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
const REPO = 'ellokojavi/juegos-de-salon';

function read(pr) {
  try {
    const j = run(['pr', 'view', pr, '--json', 'state,mergeable,statusCheckRollup,headRefOid']);
    return { state: j.state, mergeable: j.mergeable, checks: (j.statusCheckRollup || []).map(c => ({ name: c.name, conclusion: c.conclusion || null })), head: j.headRefOid };
  } catch (_) {
    const pull = run(['api', `repos/${REPO}/pulls/${pr}`]);
    return fromRest(pull, run(['api', `repos/${REPO}/commits/${pull.head.sha}/check-runs?per_page=100`]).check_runs);
  }
}

/**
 * Whether a read is of an older head than the one this folder just pushed (2026-11-29: run right
 * after a push, the waiter read the previous commit's red `tests` and said `failed` while the new run
 * had not started). Only from the PR's own branch, with HEAD pushed: then GitHub must catch up to it.
 */
export function staleHead(seenHead, local, upstream) {
  return Boolean(seenHead && local && local === upstream && seenHead !== local);
}
function localHeads() {
  try { const git = a => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); return [git(['rev-parse', 'HEAD']), git(['rev-parse', '@{u}'])]; } catch (_) { return [null, null]; }
}

/** Whether this folder is the PR's own branch, so syncing it here is the session's own work. */
function onHead(pr) {
  try { return run(['pr', 'view', pr, '--json', 'headRefName']).headRefName === execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim(); } catch (_) { return false; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
  const pr = process.argv[2];
  if (!/^\d+$/.test(pr || '')) { console.error('usage: node tools/agents/wait-pr.mjs <n> [--every 60] [--max-hours 2]'); process.exit(2); }
  const every = arg('--every', 60) * 1000;
  const until = Date.now() + arg('--max-hours', 2) * 3600 * 1000;
  let errors = 0, conflicts = 0, reds = 0, synced = false, woken = false, since = Date.now();
  for (;;) {
    let seen = null;
    try {
      const r = read(pr);
      seen = outcome(r);
      // No check started at all: wake the PR once by updating its branch; still nothing after that, say so
      if (!seen && unstarted(r, since)) {
        if (woken) seen = 'no checks';
        else {
          woken = true; since = Date.now();
          try { execFileSync('gh', ['pr', 'update-branch', pr], { stdio: 'ignore' }); console.error(`wait-pr: no check started in ${NO_CHECKS_MIN} min; updated the branch to wake them`); }
          catch (_) { seen = 'no checks'; }
        }
      }
      errors = 0;
      const h = holdRed(seen, reds);
      if (h.reds && !h.seen) console.error(`wait-pr: GitHub says ${seen} (${h.reds}/${FAILED_READS}); reading again to be sure it is this commit's`);
      ({ seen, reds } = h);
      if (seen && seen !== 'merged' && seen !== 'closed' && staleHead(r.head, ...localHeads()) && onHead(pr)) {
        console.error(`wait-pr: GitHub still shows ${String(r.head).slice(0, 7)}, not the pushed head; reading again`);
        seen = null;
      }
    } catch (e) {
      const why = (e.stderr?.toString() || e.message).trim().split('\n').at(-1);
      if (++errors >= MAX_ERRORS) { console.log(`#${pr}: unreadable (${why})`); process.exit(3); }
      console.error(`wait-pr: ${why}; trying again (${errors}/${MAX_ERRORS})`);
    }
    if (seen || conflicts) {
      const s = settle(seen, conflicts);
      conflicts = s.conflicts;
      // A conflict only in generated files fixes itself (D-580): merge main, regenerate, push, keep waiting
      if (s.stop && seen === 'conflict' && !synced && onHead(pr)) {
        synced = true;
        if (sync() === 0) { conflicts = 0; await new Promise(r => setTimeout(r, every)); continue; }
      }
      if (s.stop) { console.log(`#${pr}: ${seen}`); process.exit(seen === 'merged' ? 0 : 1); }
      if (conflicts) console.error(`wait-pr: GitHub says conflict (${conflicts}/${CONFLICT_READS}); reading again to be sure`);
    }
    if (Date.now() > until) { console.log(`#${pr}: timeout`); process.exit(1); }
    await new Promise(r => setTimeout(r, every));
  }
}
