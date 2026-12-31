// The Visual references workflow (.github/workflows/visual-refs.yml) commits the runner's reference
// PNGs to a PR's branch, through visual-refs-commit.yml. What keeps it safe and narrow, so a later edit cannot loosen it
// unseen: never on a fork's PR (no pull_request_target, the same-repo guard), the token in another workflow than the
// branch's code, only the references the PR itself changes, and no loop on its own commit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { REF_DIR, badBranch, commit, refused } from '../agents/visual-refs-commit.mjs';

const yml = readFileSync(new URL('../../.github/workflows/visual-refs.yml', import.meta.url), 'utf8');
const code = yml.split('\n').filter(l => !/^\s*#/.test(l)).join('\n');

test('it never runs with write access on a fork', () => {
  assert.doesNotMatch(code, /pull_request_target/);
  assert.match(code, /if: github\.event_name == 'workflow_dispatch' \|\| github\.event\.pull_request\.head\.repo\.full_name == github\.repository/);
});

test('the workflow that runs the branch code holds no secret and cannot write', () => {
  assert.match(code, /persist-credentials: false/);
  assert.match(code, /permissions:\n  contents: read\n/);
  assert.doesNotMatch(code, /secrets\.|: write|git push/);
});

test('on a PR it remakes only the references the PR changes, and skips its own commit', () => {
  assert.match(code, /paths:\s*\n\s*- 'tools\/e2e\/visual\/ref\/\*\.png'/);
  assert.match(code, /git diff --name-only --diff-filter=AM "\$BASE"\.\.\.HEAD -- 'tools\/e2e\/visual\/ref\/\*-intro\.png'/);
  assert.match(code, /--update --part "\$p"/);
  const subject = readFileSync(new URL('../agents/visual-refs-commit.mjs', import.meta.url), 'utf8').match(/'-qm', `([^`(]+)/)[1].trim();
  assert.match(code, new RegExp(`grep -q '\\^${subject}'`), 'the skip matches the commit it makes');
});

const commitYml = readFileSync(new URL('../../.github/workflows/visual-refs-commit.yml', import.meta.url), 'utf8').split('\n').filter(l => !/^\s*#/.test(l)).join('\n');

test('the commit runs main\'s code only, never on a fork, and starts the checks again (MERGE_QUEUE_TOKEN, D-586)', () => {
  assert.match(commitYml, /on:\n  workflow_run:\n    workflows: \[Visual references\]/);
  assert.match(commitYml, /ref: main\n\s+persist-credentials: false/);
  assert.match(commitYml, /workflow_run\.head_repository\.full_name == github\.repository/);
  assert.match(commitYml, /TOKEN: \$\{\{ secrets\.MERGE_QUEUE_TOKEN \}\}/);
  // What the branch chose (its name, its files) reaches the shell only through the environment
  for (const [, run] of commitYml.matchAll(/run: \|\n((?:          .*\n?)+)/g)) assert.doesNotMatch(run, /\$\{\{/);
});

test('only plain PNGs with a reference\'s name are taken', () => {
  const ok = { name: 'hangman-intro.png', file: true, size: 9000, magic: '89504e470d0a1a0a' };
  assert.equal(refused(ok), null);
  for (const [change, why] of [[{ name: '../x.png' }, /name/], [{ name: '.png' }, /name/], [{ name: 'a.sh' }, /name/], [{ file: false }, /plain/], [{ size: 4 << 20 }, /over/], [{ magic: '3c73766720' }, /PNG/]]) assert.match(refused({ ...ok, ...change }), why);
  assert.equal(badBranch('copa-reglas'), null);
  for (const b of ['', 'main', '-x', 'a..b', 'a b']) assert.ok(badBranch(b), b);
});

test('it commits to the branch as it was when the run started, and only there', () => {
  const root = mkdtempSync(join(tmpdir(), 'visual-refs-test-')), remote = join(root, 'r.git'), work = join(root, 'w'), dir = join(root, 'refs');
  const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git(root, 'init', '-q', '--bare', remote); git(root, 'init', '-q', '-b', 'topic', work);
  mkdirSync(join(work, REF_DIR), { recursive: true }); mkdirSync(dir);
  const png = n => Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from(String(n))]);
  writeFileSync(join(work, REF_DIR, 'zip-intro.png'), png(1)); writeFileSync(join(work, 'code.js'), 'x');
  git(work, 'add', '-A'); git(work, 'commit', '-qm', 'one'); git(work, 'push', '-q', remote, 'topic');
  const sha = git(work, 'rev-parse', 'HEAD');
  writeFileSync(join(dir, 'zip-intro.png'), png(2));
  assert.match(commit(dir, { branch: 'topic', sha, remote }), /committed zip-intro\.png to topic/);
  assert.equal(git(remote, 'diff', '--name-only', sha, 'topic'), `${REF_DIR}/zip-intro.png`);
  assert.match(commit(dir, { branch: 'topic', sha, remote }), /moved on/);
  assert.throws(() => commit(dir, { branch: 'main', sha, remote }), /not a branch/);
});
