// What ready.mjs passed on, kept per worktree outside git, for the push guard (D-660). Its own file: ready.mjs
// runs the push guard's checks, so the guard importing ready.mjs back left both waiting for each other.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const stampFile = root => execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-path', 'ready-stamp'], { cwd: root, encoding: 'utf8' }).trim();
const treeOf = root => execFileSync('git', ['rev-parse', 'HEAD^{tree}'], { cwd: root, encoding: 'utf8' }).trim();
/** Whether `ready.mjs` passed on exactly what HEAD holds in this worktree. */
export function isReady(root) {
  try { return readFileSync(stampFile(root), 'utf8').trim() === treeOf(root); } catch { return false; }
}
export const markReady = root => writeFileSync(stampFile(root), treeOf(root) + '\n');
