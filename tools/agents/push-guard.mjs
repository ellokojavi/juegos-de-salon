// Push guard: a Claude Code PreToolUse hook (.claude/settings.json) that stops a `git push` while a
// generated file is stale, so CI does not go red for it (D-518 signatures decisions-index-stale and
// readme-tests-block-stale: four red `tests` runs on #1253, #1273, #1284, #1286).
// It checks the worktree the push runs from:
//   - docs/DECISIONS.md against docs/decisions/  → node tools/agents/decision.mjs index
//   - README.md generated blocks (ERROR lines)   → python3 tools/release/readme.py update
//   - README.md's sealed facts (a module appeared) → python3 tools/release/readme.py seal (red `tests` on #2054)
//   - the decision files themselves (unknown topic, Status not canonical, a number twice)
//     → node tools/agents/document.mjs decisions (signature 754d57b1bc: red `tests` on #1492, #1574)
//   - stylesheets against the design-lint gate    → node tools/agents/design-lint.mjs --gate
//     (signature design-lint-gate: red `tests` on #1244 and #1245)
//   - a game's cover changed without landing-fold.mjs passing on it here (#1624, #1629: five pushes
//     each) → node tools/e2e/landing-fold.mjs --only <game> (tools/e2e/landing-stamp.mjs)
//   - a /labs/ card over its word limit            → node public/labs/short-cards.test.mjs
//     (signature 97c0b5ca90: red `tests` on #1696, #1699, #1667, each after bringing main in, D-594)
//   - a page under public/ that no footer script measures or excuses (D-599)
//     → node tools/e2e/footer-bottom.test.mjs (signature 03ba96abef: red `tests` on #1809, #1851)
//   - a new architecture hit not allowlisted     → node tools/agents/architecture.test.mjs
//     (signature ea485401a9: red `tests` on #1655, #1912)
//   - a new Spanish exported name (D-316)         → node tools/agents/identifiers.test.mjs
//     (signature 965641ffe6: red `tests` on #1667 four times, #1886)
//   - a file whose name or text gives a Cryptic clue's answer away (D-595), mostly a changelog entry
//     named after its branch → node public/labs/cryptic/engine.test.mjs
//     (signature 7634b25fbc: red `tests` on #1873 three times, #2210 with changelog/push-adios-loop.md)
//   - a branch that brings changes but no changelog/<branch>.md entry (D-300)
//     → node tools/release/changelog.mjs new [patch|minor]
//   - a changelog entry changelog.test.mjs would refuse (no "level:" first line, no "- …" line)
//     (signature 000802302f: red `tests` on #2006, #2089, entries written by hand)
//   - a file the branch changes with edits not committed, or its changelog entry not added: the push sends the
//     commit without them (#2391 went out without its entry, its e2e checks and its spec, which a
//     `git reset --soft` + `git commit` with no `git add` left behind; they rode into the next PR, #2392)
//   - a branch that touches the site pushed before ready.mjs passed on it (#2476, D-660): that one runs all of
//     this and the unit tests at once; when it passed on exactly this commit, nothing is checked twice here
// Exit 2 blocks the push and tells the session what to run; anything unexpected lets it through.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseEntry } from '../release/changelog.mjs';
import { isReady } from './ready-stamp.mjs';

export function isPush(command) {
  return /(^|[;&|\s(])git\s+(-C\s+\S+\s+)?push(\s|$)/.test(command || '');
}

/** The folder a push runs in: `git -C <dir>`, else the last `cd <dir>` before the push, else the
 *  session's cwd. Sessions work in worktrees with `cd <worktree> && git push`, while the hook's cwd
 *  is the main folder: checking that let stale README blocks through (#1416, #1436). */
export function pushDir(command, cwd) {
  const at = command.search(/(^|[;&|\s(])git\s+(-C\s+\S+\s+)?push(\s|$)/);
  const before = at < 0 ? command : command.slice(0, at + 1);
  const unq = x => x.replace(/^["']|["']$/g, '');
  const c = before.match(/git\s+-C\s+(\S+)/) || command.match(/git\s+-C\s+(\S+)\s+push/);
  if (c) return resolve(cwd, unq(c[1]));
  let dir = cwd;
  for (const m of before.matchAll(/(?:^|[;&|(]\s*)cd\s+("[^"]+"|'[^']+'|[^\s;&|)]+)/g)) dir = resolve(dir, unq(m[1]));
  return dir;
}

export function problems(cwd, run = (cmd, args) => spawnSync(cmd, args, { cwd, encoding: 'utf8' })) {
  const out = [];
  if (existsSync(join(cwd, 'tools/agents/decision.mjs'))) {
    const r = run('node', ['tools/agents/decision.mjs', 'index', '--check']);
    if (r.status === 1) out.push('docs/DECISIONS.md is stale: node tools/agents/decision.mjs index, then commit it');
  }
  if (existsSync(join(cwd, 'tools/agents/document.mjs'))) {
    const r = run('node', ['tools/agents/document.mjs', 'decisions']);
    const lines = (r.stdout || '').split('\n').filter(l => l.startsWith('✗')).map(l => l.replace(/^✗\s*/, ''));
    if (r.status === 1 && lines.length) out.push(`a decision file would fail document.test.mjs: fix it in docs/decisions/, then commit it\n  ${lines.join('\n  ')}`);
  }
  if (existsSync(join(cwd, 'tools/release/readme.py'))) {
    const r = run('python3', ['tools/release/readme.py', 'check']);
    const errors = `${r.stdout || ''}${r.stderr || ''}`.split('\n').filter(l => /^\s*ERROR\b/.test(l) && /went stale/.test(l));
    if (errors.length) out.push(`README.md has stale generated blocks: python3 tools/release/readme.py update, then commit it\n  ${errors.join('\n  ')}`);
    // A sealed fact that moved (a module that appeared: #2054, red `tests` for a new file under a game's
    // folder): the ERROR line whose next line says how to seal it
    const all = `${r.stdout || ''}${r.stderr || ''}`.split('\n');
    const unsealed = all.filter((l, i) => /^\s*ERROR\b/.test(l) && !/went stale/.test(l) && /readme\.py seal/.test(all[i + 1] || ''));
    if (unsealed.length) out.push(`README.md's sealed facts moved: reread what the line names in the README, then python3 tools/release/readme.py seal, and commit docs/facts.json\n  ${unsealed.join('\n  ')}`);
  }
  if (existsSync(join(cwd, 'tools/agents/design-lint.mjs'))) {
    const r = run('node', ['tools/agents/design-lint.mjs', '--gate']);
    if (r.status === 1) out.push('a stylesheet breaks the design-lint gate: node tools/agents/design-lint.mjs --gate, then use the token or allowlist the hit with its reason (docs/DESIGN.md §4)');
  }
  if (existsSync(join(cwd, 'tools/e2e/landing-stamp.mjs'))) {
    const r = run('node', ['tools/e2e/landing-stamp.mjs', '--check']);
    if (r.status === 1) out.push((r.stdout || '').trim() || 'a cover changed without its landing-fold run: node tools/e2e/landing-fold.mjs --only <game>');
  }
  if (existsSync(join(cwd, 'public/labs/short-cards.test.mjs'))) {
    const r = run('node', ['public/labs/short-cards.test.mjs']);
    const long = `${r.stdout || ''}${r.stderr || ''}`.split('\n').filter(l => /^\s+#seccion-/.test(l)).map(l => l.trim());
    if (r.status === 1 && long.length) out.push(`a /labs/ card is over its word limit (D-594): shorten it in public/labs/index.html, then commit it\n  ${long.join('\n  ')}`);
  }
  if (existsSync(join(cwd, 'tools/e2e/footer-bottom.test.mjs'))) {
    const r = run('node', ['tools/e2e/footer-bottom.test.mjs']);
    const why = `${r.stdout || ''}${r.stderr || ''}`.split('\n').find(l => /pages no script measures|entries for pages that do not exist|measured and excused at once/.test(l));
    if (r.status === 1 && why) out.push(`a page is not placed for the footer check (D-599): add it to PAGES or NO_FOOTER in tools/e2e/pages-footer-bottom.mjs, then commit it\n  ${why.replace(/^.*?(pages no|entries|measured)/, '$1').trim()}`);
  }
  if (existsSync(join(cwd, 'tools/agents/architecture.test.mjs'))) {
    const r = run('node', ['tools/agents/architecture.test.mjs']);
    const text = `${r.stdout || ''}${r.stderr || ''}`;
    const hits = text.split('\n').filter(l => /^\+\s+'/.test(l)).map(l => l.replace(/^\+\s+'|',?$/g, ''));
    if (r.status === 1 && /a new hit: fix it/.test(text)) out.push(`a new architecture hit (docs/ARCHITECTURE.md): fix it, or add an entry with its why to docs/architecture-allowlist.json, then commit it${hits.length ? `\n  ${hits.join('\n  ')}` : ''}`);
  }
  if (existsSync(join(cwd, 'tools/agents/identifiers.test.mjs'))) {
    const r = run('node', ['tools/agents/identifiers.test.mjs']);
    const line = `${r.stdout || ''}${r.stderr || ''}`.split('\n').find(l => /new Spanish exported names/.test(l));
    if (r.status === 1 && line) out.push(`a new Spanish exported name (D-316): name it in English, then commit it\n  ${line.replace(/^.*?:\s*(public|tools)/, '$1').replace(/^.*D-316\):\s*/, '')}`);
  }
  if (existsSync(join(cwd, 'public/labs/cryptic/engine.test.mjs'))) {
    const r = run('node', ['public/labs/cryptic/engine.test.mjs']);
    const line = `${r.stdout || ''}${r.stderr || ''}`.split('\n').find(l => /gives an answer away|names a clue's answer/.test(l));
    if (r.status === 1 && line) out.push(`a file gives a Cryptic answer away (D-595): rename it (a changelog entry: git mv it to another name) or reword it, then commit it\n  ${line.replace(/^.*?ERR_ASSERTION\]:\s*/, '')}`);
  }
  out.push(...missingChangelog(run));
  out.push(...badChangelog(run));
  out.push(...leftBehind(run));
  return out;
}

/** Whether the command stages and commits everything before its push (`git add -A` / `git add .` and `git commit`, or
 *  `git commit -a`): the hook runs before the command, so what it would commit is not left behind. */
export function commitsAllFirst(command) {
  const at = String(command || '').search(/(^|[;&|\s(])git\s+(-C\s+\S+\s+)?push(\s|$)/);
  const before = at < 0 ? '' : command.slice(0, at);
  const addAll = /git\s+(-C\s+\S+\s+)?add\s+(-A|--all|\.)(\s|$|;|&)/.test(before);
  const commit = /git\s+(-C\s+\S+\s+)?commit\b/.test(before);
  const commitAll = /git\s+(-C\s+\S+\s+)?commit\s+([^;&|]*\s)?-[a-zA-Z]*a/.test(before);
  return (addAll && commit) || commitAll;
}

/** Edits the push would leave behind (#2391): a file the branch changes that has uncommitted edits, or the branch's
 *  own changelog entry not yet added. Silent when git cannot answer or on main. */
export function leftBehind(run) {
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  const name = (branch.stdout || '').trim();
  if (branch.status !== 0 || !name || name === 'HEAD' || name === 'main') return [];
  const diff = run('git', ['diff', '--name-only', 'origin/main...HEAD']);
  const status = run('git', ['status', '--porcelain', '--untracked-files=all']);
  if (diff.status !== 0 || status.status !== 0) return [];
  const mine = new Set((diff.stdout || '').split('\n').filter(Boolean));
  const entry = `changelog/${name.replace(/\//g, '-')}.md`;
  const left = (status.stdout || '').split('\n').filter(Boolean)
    .map(l => ({ code: l.slice(0, 2), file: l.slice(3).replace(/^"|"$/g, '') }))
    .filter(({ code, file }) => (code === '??' ? file === entry : mine.has(file)))
    .map(({ file }) => file);
  if (!left.length) return [];
  return [`edits this branch's commits do not hold yet (the push would leave them behind): git add them and commit, or drop them\n  ${left.join('\n  ')}`];
}

/** A branch that touches the site goes through ready.mjs first (D-660). Silent on main, or when git cannot answer. */
export function notReady(cwd, run = (cmd, args) => spawnSync(cmd, args, { cwd, encoding: 'utf8' })) {
  if (!existsSync(join(cwd, 'tools/agents/ready.mjs'))) return [];
  const name = (run('git', ['rev-parse', '--abbrev-ref', 'HEAD']).stdout || '').trim();
  const diff = run('git', ['diff', '--name-only', 'origin/main...HEAD']);
  if (!name || name === 'HEAD' || name === 'main' || diff.status !== 0) return [];
  if (!(diff.stdout || '').split('\n').some(f => f.startsWith('public/'))) return [];
  return ['this commit has not passed the one check before a push (D-660): commit, then node tools/agents/ready.mjs (it runs the unit tests, the covers and everything above at once)'];
}

/** A topic branch that brings changes must bring its changelog entry (D-300). Silent when git
 *  cannot answer (no origin/main, detached HEAD) or on main itself. */
/** Agent ledgers whose guide says a PR with only them needs no changelog entry (ideas.md: "nothing in public/, so it
 *  needs no changelog entry"); the ideas round of 2027-01-01 was stopped here with docs/ideas.json alone. */
export const LEDGER_ONLY = new Set(['docs/ideas.json']);

export function missingChangelog(run) {
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  const name = (branch.stdout || '').trim();
  if (branch.status !== 0 || !name || name === 'HEAD' || name === 'main') return [];
  const diff = run('git', ['diff', '--name-only', 'origin/main...HEAD']);
  if (diff.status !== 0) return [];
  const files = (diff.stdout || '').split('\n').filter(Boolean);
  if (!files.length || files.some(f => /^changelog\/[^/]+\.md$/.test(f) && f !== 'changelog/README.md')) return [];
  if (files.every(f => LEDGER_ONLY.has(f))) return [];
  return [`the branch has no changelog entry (D-300): node tools/release/changelog.mjs new [patch|minor], write it, then commit it`];
}

/** The branch's changelog entries, as committed, must parse (signature 000802302f): a hand-written
 *  entry without its "level:" line turned `tests` red on #2006 and #2089. Silent when git cannot answer. */
export function badChangelog(run) {
  const diff = run('git', ['diff', '--name-only', '--diff-filter=AM', 'origin/main...HEAD']);
  if (diff.status !== 0) return [];
  const out = [];
  for (const f of (diff.stdout || '').split('\n').filter(f => /^changelog\/[^/]+\.md$/.test(f) && f !== 'changelog/README.md')) {
    const r = run('git', ['show', `HEAD:${f}`]);
    if (r.status !== 0) continue;
    const { error } = parseEntry(r.stdout || '');
    if (error) out.push(`${f} would fail changelog.test.mjs: ${error}; fix it, then commit it`);
  }
  return out;
}

/** A blocked command runs none of its parts: a `git commit` chained before the push did not happen either.
 *  #2354 merged without its second commit, made in the same command as a push this guard stopped. */
export function chainedNote(command) {
  const parts = String(command || '').split(/&&|\|\||;|\n/).map(s => s.trim()).filter(Boolean);
  const others = parts.filter(s => !/^git\s+(-C\s+\S+\s+)?push\b/.test(s) && !/^cd\s/.test(s));
  if (!others.length) return '';
  return `\nNothing in this command ran, so these did not happen either; run them again after the fix: ${others.map(s => s.length > 60 ? `${s.slice(0, 57)}…` : s).join(' · ')}`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let input = {};
  try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { process.exit(0); }
  const command = input?.tool_input?.command;
  if (!isPush(command)) process.exit(0);
  const cwd = pushDir(command, input.cwd || process.cwd());
  if (isReady(cwd)) process.exit(0);
  let found = [];
  try { found = [...problems(cwd), ...notReady(cwd)]; } catch { process.exit(0); }
  // A command that adds and commits everything before its push leaves nothing behind (the hook runs first)
  if (commitsAllFirst(command)) found = found.filter(f => !f.startsWith('edits this branch'));
  if (!found.length) process.exit(0);
  console.error(`Push stopped (push-guard.mjs, D-518): CI would go red for something found here.\n- ${found.join('\n- ')}${chainedNote(command)}`);
  process.exit(2);
}
