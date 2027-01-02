#!/usr/bin/env node
/**
 * The CI failure log (D-518): every red `tests` or `end-to-end` run on a PR becomes a record, the
 * records are grouped by a deterministic signature, and a signature seen on two PRs reaches the
 * processes round as "ready for a mechanism" (D-273).
 *
 *   node tools/agents/failures.mjs capture --log <file> --store <failures.json> --check <tests|end-to-end> --run <id> --commit <sha> --branch <b> [--pr <n>]
 *   node tools/agents/failures.mjs link --store <failures.json> --check <c> --commit <sha> --branch <b> [--pr <n>]
 *   node tools/agents/failures.mjs prune --store <failures.json> --archive <archive.json>
 *   node tools/agents/failures.mjs classify [<file.log>]   # the signatures of a log, without storing
 *   node tools/agents/failures.mjs retried <run> [attempt]  # an end-to-end run's second-attempt passes, without storing
 *   node tools/agents/failures.mjs check                   # ready and flaky signatures (also in processes.mjs check)
 *   node tools/agents/failures.mjs promote <signature> <key>   # makes it a processes.mjs pattern
 *
 * `capture` and `link` of an end-to-end run also record, as flaky, each script that failed and then passed
 * on its second attempt inside its job (CI_RETRIES, D-299): the run ends green, so no red log ever named
 * them. They read the run and attempt from --run/--attempt or failure-log.yml's RUN and ATTEMPT.
 *
 * `capture`, `link` and `prune` are run by `.github/workflows/failure-log.yml` on the `failure-log`
 * branch, which holds only `failures.json` and `archive.json` (why not main or Firebase: D-518).
 * `check` and `promote` run in the round: they read that branch with `git show origin/failure-log:…`
 * and write only `docs/processes.json`. No model is involved: same signature, same pattern.
 * Only CI logs go in: never owner or player data.
 */
import { execFileSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const BRANCH = 'failure-log';
const REPO = 'ellokojavi/juegos-de-salon';
const DAY = 24 * 3600 * 1000;
/** Records older than this whose pattern already has a mechanism go to archive.json. */
export const KEEP_DAYS = 90;
/** Distinct PRs a signature needs before the round is asked for a mechanism. */
export const READY = 2;

/* ------------------------------------------------------------------ */
/* Pure logic (tested by failures.test.mjs)                           */
/* ------------------------------------------------------------------ */

/** The error text without what changes from run to run: paths, line numbers, hashes, times, durations. */
export function normalize(text) {
  return String(text)
    .replace(/\x1b\[[0-9;]*m/g, '')
    .replace(/\d{4}-\d\d-\d\dT[\d:.]+Z?/g, '<time>')
    .replace(/\b\d{4}-\d\d-\d\d\b/g, '<date>')
    .replace(/\b\d\d:\d\d(:\d\d(\.\d+)?)?\b/g, '<time>')
    .replace(/(file:\/\/)?\/?([\w.@-]+\/)+([\w.@-]+)/g, '$3')
    .replace(/(\.m?[jt]sx?|\.py|\.html|\.json):\d+(:\d+)?/g, '$1')
    .replace(/\bline \d+\b/gi, 'line <n>')
    .replace(/\b[0-9a-f]{7,40}\b/g, '<hash>')
    .replace(/\b\d+(\.\d+)?\s?(ms|s|px)\b/g, '<n>$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Same test and same normalized error, same signature: 10 hex characters. */
export function signature(test, error) {
  return createHash('sha1').update(`${test}\n${normalize(error)}`).digest('hex').slice(0, 10);
}

/** A line of `gh run view --log-failed` is "job<TAB>step<TAB>time text": the text alone. */
const text = line => line.replace(/^[^\t]*\t[^\t]*\t\S+Z ?/, '');
/** End-to-end's summary job, which fails whenever any script did. */
const GATE = /^Run echo "list: \S+ · scripts: /;
const NOISE = /^\s+at |^Node\.js v|^\s*\^?\s*$|^##\[(endgroup|group)\]/;
const ERRORISH = /✗|\bERROR\b|Error\b|AssertionError|assert|expected|FAIL|Cannot|not defined|not a function|Timeout/i;

/**
 * The failing tests of a failed run's log, each with its first error lines. `tests` marks a failure
 * with `##[error]<file> failed` at the end of the file's group; the end-to-end scripts start with
 * `▶ <script>` and end, when red, with `##[error]exited with 1: ✗ <what failed>`.
 */
export function parseLog(log) {
  const failures = [];
  let current = null, lines = [], step = null, stepLines = [];
  for (const raw of String(log).split('\n')) {
    const t = text(raw);
    const s = raw.split('\t')[1];
    if (s !== step) { step = s; stepLines = []; }
    let m;
    // A step that failed with no test of its own (the README check, a lint): the step is the test
    if (/^##\[error\]Process completed with exit code/.test(t)) {
      if (step && !failures.some(f => f.step === step)) failures.push({ test: step, error: excerpt(stepLines), step, bare: true });
      continue;
    }
    if (!NOISE.test(t)) stepLines.push(t);
    if ((m = t.match(/^##\[group\](\S+\.(?:m?js|py))\s*$/))) { current = m[1]; lines = []; continue; }
    if ((m = t.match(/^▶ (\S+)/))) { current = m[1]; lines = []; continue; }
    if ((m = t.match(/^##\[error\](\S+) failed\s*$/))) {
      failures.push({ test: m[1], error: excerpt(lines), step });
      continue;
    }
    if ((m = t.match(/^##\[error\]exited with \d+: (.*)$/)) && current) {
      if (!failures.some(f => f.test === current)) failures.push({ test: current, error: m[1].trim() || excerpt(lines), step });
      continue;
    }
    if (current && !NOISE.test(t)) lines.push(t);
  }
  // A step with no test of its own counts only when no test failed: end-to-end's gate job ("Run echo
  // \"list: success · scripts: failure\"") fails whenever a script does, and is not a failure of its own
  // The gate alone is not recorded either: its signature is the same for every script that ever fails
  // (61a35d3903 grouped #1133 and #1144, two unrelated breaks, as one "pattern")
  const kept = failures.filter(f => !(f.bare && GATE.test(f.step || '')));
  const tests = kept.filter(f => !f.bare);
  return (tests.length ? tests : kept).map(({ test, error }) => ({ test, error }));
}

/**
 * The scripts of an end-to-end job's log that failed and then passed on their second attempt in the
 * job (ci.mjs, CI_RETRIES, D-299). The run ends green, so `capture` never saw them: in the week to
 * 2026-12-18 nine such passes (splash/sequence.mjs five times, duels/challenge.mjs three,
 * cup/tournament.mjs:cup one) left the log at zero flakes. Each comes with its first attempt's first
 * ✗ line, the line a red run of the same failure records (`exited with 1: ✗ …`), so both share a signature.
 */
export function retried(log) {
  const out = [], first = new Map();
  let current = null, lines = [];
  for (const raw of String(log).split('\n')) {
    const t = text(raw).replace(/\x1b\[[0-9;]*m/g, '');
    let m;
    if ((m = t.match(/^▶ (\S+)( \(second attempt\))?\s*$/))) { current = m[2] ? null : m[1]; lines = []; continue; }
    if ((m = t.match(/^##\[warning\](\S+) failed on the first attempt/))) { first.set(m[1], lines); current = null; continue; }
    if ((m = t.match(/^##\[warning\](\S+) passed on the second attempt/)) && first.has(m[1])) {
      const l = first.get(m[1]);
      out.push({ test: m[1], error: (l.find(x => /^✗/.test(x.trim())) || excerpt(l)).trim() });
      continue;
    }
    if (current && !NOISE.test(t)) lines.push(t);
  }
  return out;
}

/** The first three lines that look like an error, or the last three lines when none does. */
export function excerpt(lines) {
  const errs = lines.filter(l => ERRORISH.test(l) && !/^✓/.test(l.trim()));
  return (errs.length ? errs.slice(0, 3) : lines.slice(-3)).map(l => l.trim()).join('\n').slice(0, 500);
}

const emptyLog = () => ({ records: [] });
const prKey = r => (r.pr ? `#${r.pr}` : r.branch);

/** Adds one record per failing test of a run (a run seen twice is not added twice). Returns those added. */
export function capture(store, failures, { check, run, commit, branch, pr = null, date }) {
  const added = [];
  for (const f of failures) {
    if (store.records.some(r => r.run === run && r.test === f.test)) continue;
    const r = { run, check, pr, branch, commit, test: f.test, error: f.error, signature: signature(f.test, f.error), date, fix: null, flaky: false };
    store.records.push(r);
    added.push(r);
  }
  return added;
}

/** Records the scripts that passed on their second attempt (`retried`) as flaky, once per run. Returns those added. */
export function captureRetried(store, failures, o) {
  const added = capture(store, failures, o);
  for (const r of added) r.flaky = true;
  return added;
}

/**
 * The same PR passed the same check: each of its open records gets its outcome. Passing on the very
 * commit that failed, with no change, is flaky; on a later commit, that commit is the fix, with what
 * it changed (`stat(from, to)`: the files and lines from the failed commit to the green one).
 */
export function link(store, { check, commit, branch, pr = null, date }, stat = () => null) {
  const open = store.records.filter(r => r.check === check && !r.fix && !r.flaky && (pr ? r.pr === pr : r.branch === branch));
  for (const r of open) {
    if (r.commit === commit) r.flaky = true;
    else r.fix = { commit, date, stat: stat(r.commit, commit) };
  }
  return open;
}

/** The patterns of docs/processes.json that a signature was promoted to. */
const patternOf = (memory, sig) => (memory?.patterns || []).find(p => (p.signatures || []).includes(sig));

/**
 * The signatures to look at: `ready` are real failures (not flaky) seen on at least READY distinct
 * PRs whose pattern has no mechanism yet; `flaky` are those that passed on the same commit, counted
 * apart (flakiness is its own pattern: fix or quarantine the test).
 */
export function summarize(store, memory) {
  const groups = new Map();
  for (const r of store.records) {
    const g = groups.get(r.signature) || { signature: r.signature, test: r.test, error: r.error, check: r.check, real: [], flaky: [] };
    (r.flaky ? g.flaky : g.real).push(r);
    groups.set(r.signature, g);
  }
  const ready = [], flaky = [], watching = [];
  for (const g of groups.values()) {
    const p = patternOf(memory, g.signature);
    g.pattern = p?.key || null;
    g.prs = [...new Set(g.real.map(prKey))];
    if (p?.mechanism) continue;
    if (g.prs.length >= READY) ready.push(g);
    else if (g.real.length) watching.push(g);
    if (g.flaky.length) flaky.push(g);
  }
  const byCount = (a, b) => b.prs.length - a.prs.length || b.flaky.length - a.flaky.length;
  return { ready: ready.sort(byCount), flaky: flaky.sort(byCount), watching };
}

/** Records older than KEEP_DAYS whose pattern has a mechanism leave the log for the archive. */
export function prune(store, archive, memory, now = Date.now()) {
  const old = r => now - Date.parse(r.date) > KEEP_DAYS * DAY && patternOf(memory, r.signature)?.mechanism;
  const moved = store.records.filter(old);
  store.records = store.records.filter(r => !old(r));
  archive.records.push(...moved);
  return moved.length;
}

/** Records a promoted signature as a processes.mjs pattern: one sighting per PR, the signature remembered. */
export function promote(store, memory, sig, key, { date }) {
  const rs = store.records.filter(r => r.signature === sig);
  if (!rs.length) throw new Error(`No record has the signature ${sig}.`);
  let p = memory.patterns.find(x => x.key === key);
  if (!p) memory.patterns.push(p = { key, what: `CI ${rs[0].check}: ${rs[0].test} · ${rs[0].error.split('\n')[0]}`, seen: [], mechanism: null });
  p.signatures = [...new Set([...(p.signatures || []), sig])];
  for (const r of rs) if (!p.seen.some(v => v.commit === r.commit)) p.seen.push({ date: r.date, what: `${prKey(r)} ${r.check}: ${r.test}`, commit: r.commit });
  return p;
}

const link_ = r => (r.pr ? `https://github.com/${REPO}/pull/${r.pr}` : r.branch);
const runUrl = r => `https://github.com/${REPO}/actions/runs/${r.run}`;

/** The lines processes.mjs check prints for the failure log. */
export function report({ ready, flaky }) {
  const out = [];
  if (!ready.length) out.push('No CI failure seen on two PRs without a mechanism.');
  for (const g of ready) {
    out.push(`- ⚠️ READY FOR A MECHANISM \`${g.signature}\` · ${g.check} · ${g.test} · ${g.prs.length} PRs${g.pattern ? ` (pattern ${g.pattern})` : ''}: ${g.error.split('\n')[0]}`);
    for (const r of g.real) out.push(`    - ${r.date.slice(0, 10)} ${link_(r)} · run ${runUrl(r)}${r.fix ? ` · fixed by ${r.fix.commit.slice(0, 7)}${r.fix.stat ? ` (${r.fix.stat})` : ''}` : ' · not fixed yet'}`);
  }
  for (const g of flaky) out.push(`- 🎲 flaky \`${g.signature}\` · ${g.check} · ${g.test} · passed on the same commit ${g.flaky.length} time(s): fix or quarantine the test. ${g.flaky.map(runUrl).join(' ')}`);
  if (ready.length) out.push('→ For each one: node tools/agents/failures.mjs promote <signature> <key>, then a mechanism (a test before an instruction) and processes.mjs mechanism <key> "…" --pr <url>.');
  return out;
}

/* ------------------------------------------------------------------ */
/* What reads files, git and GitHub                                   */
/* ------------------------------------------------------------------ */

const readJson = (file, empty) => (existsSync(file) ? { ...empty(), ...JSON.parse(readFileSync(file, 'utf8')) } : empty());
const writeJson = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
const flag = (args, name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const sh = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const memoryFile = () => join(ROOT, 'docs/processes.json');
const readMemory = () => readJson(memoryFile(), () => ({ patterns: [] }));

/** The log on the failure-log branch, as GitHub has it now. */
export function loadRemote() {
  try { sh('git', ['fetch', '-q', 'origin', BRANCH]); } catch { /* not created yet */ }
  try { return { ...emptyLog(), ...JSON.parse(sh('git', ['show', `origin/${BRANCH}:failures.json`])) }; } catch { return emptyLog(); }
}

/** What changed from the failed commit to the green one, from GitHub's compare (the CI checkout may not have them). */
function compareStat(from, to) {
  try {
    const c = JSON.parse(sh('gh', ['api', `repos/${REPO}/compare/${from}...${to}`]));
    const files = c.files || [];
    const add = files.reduce((s, f) => s + f.additions, 0), del = files.reduce((s, f) => s + f.deletions, 0);
    return `${files.length} file(s) +${add} −${del}: ${files.slice(0, 5).map(f => f.filename).join(', ')}${files.length > 5 ? ', …' : ''}`;
  } catch { return null; }
}

/**
 * The second-attempt passes of an end-to-end run: the log of each job that ran scripts (a step named
 * "Scripts", e2e.yml), read with `gh run view --log` as the red runs' logs are, all at once (one by
 * one, a full run's twenty jobs took 26 s of the failure log's 5 minutes).
 */
async function retriedOfRun(run, attempt) {
  const a = String(attempt || 1);
  const { jobs = [] } = JSON.parse(sh('gh', ['api', `repos/${REPO}/actions/runs/${run}/attempts/${a}/jobs?per_page=100`]));
  const logs = await Promise.all(jobs.filter(j => (j.steps || []).some(s => s.name === 'Scripts'))
    .map(j => promisify(execFile)('gh', ['run', 'view', String(run), '-R', REPO, '--attempt', a, '--job', String(j.id), '--log'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 })));
  return logs.flatMap(l => retried(l.stdout));
}

/** An end-to-end run's second-attempt passes go in as flaky; a GitHub hiccup here never loses the rest of the record. */
async function recordRetried(s, o) {
  if (o.check !== 'end-to-end' || !o.run) return;
  try {
    for (const r of captureRetried(s, await retriedOfRun(o.run, o.attempt), o)) console.log(`${r.signature} ${r.test}: flaky, passed on its second attempt: ${r.error.split('\n')[0]}`);
  } catch (e) { console.log(`::warning::the second-attempt passes of run ${o.run} were not read: ${e.message}`); }
}

function runArgs(args) {
  const pr = flag(args, '--pr');
  // failure-log.yml's job sets RUN and ATTEMPT for every step: `link` reads them from there
  return { check: flag(args, '--check'), run: Number(flag(args, '--run') || process.env.RUN) || null, attempt: Number(flag(args, '--attempt') || process.env.ATTEMPT) || null, commit: flag(args, '--commit'), branch: flag(args, '--branch'), pr: pr ? Number(pr) : null, date: new Date().toISOString() };
}

async function main([command, ...args]) {
  switch (command) {
    case 'capture': {
      const store = flag(args, '--store'), log = flag(args, '--log'), o = runArgs(args);
      if (!store || !log || !o.check || !o.commit) throw new Error('Usage: capture --log <file> --store <file> --check <c> --run <id> --commit <sha> --branch <b> [--pr <n>]');
      const s = readJson(store, emptyLog);
      let failures = parseLog(readFileSync(log, 'utf8'));
      if (!failures.length) failures = [{ test: `(${o.check})`, error: 'no failing test found in the log' }];
      const added = capture(s, failures, o);
      await recordRetried(s, o);
      writeJson(store, s);
      for (const r of added) console.log(`${r.signature} ${r.test}: ${r.error.split('\n')[0]}`);
      return;
    }
    case 'link': {
      const store = flag(args, '--store'), o = runArgs(args);
      if (!store || !o.check || !o.commit) throw new Error('Usage: link --store <file> --check <c> --commit <sha> --branch <b> [--pr <n>]');
      const s = readJson(store, emptyLog);
      const done = link(s, o, compareStat);
      await recordRetried(s, o);
      writeJson(store, s);
      for (const r of done) console.log(`${r.signature} ${r.test}: ${r.flaky ? 'flaky' : `fixed by ${o.commit.slice(0, 7)}`}`);
      return;
    }
    case 'prune': {
      const store = flag(args, '--store'), arch = flag(args, '--archive');
      const s = readJson(store, emptyLog), a = readJson(arch, emptyLog);
      const n = prune(s, a, readMemory());
      if (n) { writeJson(store, s); writeJson(arch, a); }
      return console.log(`${n} record(s) archived.`);
    }
    case 'classify': {
      const log = readFileSync(args[0] || 0, 'utf8');
      for (const f of parseLog(log)) console.log(`${signature(f.test, f.error)} ${f.test}\n  ${normalize(f.error)}`);
      return;
    }
    case 'retried': {
      if (!args[0]) throw new Error('Usage: retried <run> [attempt]');
      for (const f of await retriedOfRun(Number(args[0]), Number(args[1]) || 1)) console.log(`${signature(f.test, f.error)} ${f.test}\n  ${normalize(f.error)}`);
      return;
    }
    case 'check':
      return console.log(report(summarize(loadRemote(), readMemory())).join('\n'));
    case 'promote': {
      const [sig, key] = args;
      if (!sig || !key) throw new Error('Usage: promote <signature> <key>');
      const m = JSON.parse(readFileSync(memoryFile(), 'utf8'));
      const p = promote(loadRemote(), m, sig, key, { date: new Date().toISOString().slice(0, 10) });
      writeJson(memoryFile(), m);
      return console.log(`${key}: seen ${p.seen.length} time(s); now give it a mechanism (processes.mjs mechanism ${key} "…" --pr <url>).`);
    }
    default:
      console.error('Usage: node tools/agents/failures.mjs capture | link | prune | classify [log] | retried <run> [attempt] | check | promote <signature> <key>');
      process.exit(2);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exit(1); });
}
