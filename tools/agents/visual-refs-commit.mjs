#!/usr/bin/env node
/**
 * Commits the runner's visual references to their branch (visual-refs-commit.yml). The PNGs come from a
 * run of that branch's own code, so they are data: each must be a plain PNG file with a reference's name
 * and size, and it goes only to tools/e2e/visual/ref/. Nothing of the branch is run.
 *
 *   BRANCH=<branch> SHA=<the run's commit> TOKEN=<token> node tools/agents/visual-refs-commit.mjs <folder>
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, lstatSync, mkdtempSync, openSync, readSync, closeSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REF_DIR = 'tools/e2e/visual/ref';
export const MAX_BYTES = 3 << 20;
const PNG = '89504e470d0a1a0a';

/** Why a file is not a reference, or null: `{ name, file, size, magic }` (`file`: a plain file, not a link or a folder). */
export function refused({ name, file, size, magic }) {
  if (!/^[a-z0-9][a-z0-9-]*\.png$/.test(name)) return 'not a reference name';
  if (!file) return 'not a plain file';
  if (size > MAX_BYTES) return `over ${MAX_BYTES} bytes`;
  return magic === PNG ? null : 'not a PNG';
}

/** Why a branch is never written to, or null. */
export const badBranch = b => (!b || b === 'main' || b.startsWith('-') || !/^[\w./-]+$/.test(b) || b.includes('..') ? `${b || '(none)'} is not a branch this commits to` : null);

export function look(dir) {
  return readdirSync(dir).map(name => {
    const path = join(dir, name), st = lstatSync(path);
    if (!st.isFile()) return { name, file: false, size: 0, magic: '' };
    const fd = openSync(path, 'r'), b = Buffer.alloc(8);
    readSync(fd, b, 0, 8, 0); closeSync(fd);
    return { name, file: true, size: st.size, magic: b.toString('hex') };
  });
}

/** Commits and pushes; `remote` is where the branch lives. Returns what it did, in a line. */
export function commit(dir, { branch, sha, remote }) {
  const no = badBranch(branch);
  if (no) throw new Error(no);
  const files = look(dir), bad = files.map(f => [f.name, refused(f)]).filter(([, why]) => why);
  if (bad.length) throw new Error(`refused: ${bad.map(([n, why]) => `${JSON.stringify(n)} (${why})`).join(', ')}`);
  if (!files.length) return 'nothing to commit';
  const repo = mkdtempSync(join(tmpdir(), 'visual-refs-'));
  const git = (...a) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...a], { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q');
  git('fetch', '-q', '--depth=1', remote, `refs/heads/${branch}`);
  if (git('rev-parse', 'FETCH_HEAD') !== sha) return `${branch} moved on since that run: its newest push makes its own references`;
  // Only the references are checked out: the branch's other files are never on disk
  git('sparse-checkout', 'set', '--no-cone', `/${REF_DIR}/`);
  git('checkout', '-q', '--detach', 'FETCH_HEAD');
  if (!lstatSync(join(repo, REF_DIR)).isDirectory()) throw new Error(`${REF_DIR} is not a folder on ${branch}`);
  for (const f of files) {
    const to = join(repo, REF_DIR, f.name);
    try { if (!lstatSync(to).isFile()) throw new Error(`${f.name} is not a plain file on ${branch}`); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    copyFileSync(join(dir, f.name), to);
  }
  git('add', '--', REF_DIR);
  const names = git('diff', '--cached', '--name-only').split('\n').filter(Boolean);
  if (!names.length) return 'the references already match the runner';
  git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-qm', `Visual references from the runner (${names.length})`,
    '-m', "Remade on GitHub's runner: the references this branch changes, as the end-to-end check renders them. Before pushing again: git pull --ff-only");
  git('push', '-q', remote, `HEAD:refs/heads/${branch}`);
  return `committed ${names.map(n => n.split('/').pop()).join(', ')} to ${branch}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { BRANCH, SHA, TOKEN, GITHUB_REPOSITORY } = process.env;
  try { console.log(`::notice::${commit(process.argv[2], { branch: BRANCH, sha: SHA, remote: `https://x-access-token:${TOKEN}@github.com/${GITHUB_REPOSITORY}.git` })}`); }
  catch (e) { console.log(`::error::${String(e.stderr || e.message).replaceAll(TOKEN || '\0', '***').trim()}`); process.exit(1); }
}
