// The site an e2e script tests must be the tree the script runs from (pattern stale-port-server):
// twice a usability round found its port held by a leftover http.server from a removed worktree,
// and tournament.mjs failed against an old copy of the site as if the code were broken.
// launch() calls sameTree() once per process when SITE points at this machine.
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PROBE = 'assets/js/games.js';

export const isLocal = site => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(String(site || ''));

/**
 * What this tree changed under public/ against main, committed or not (at most 8 files): another worktree's
 * server serves the same games.js as this one, and on 2026-12-04 a drift run passed the probe on a port held
 * by another session's worktree and shot that tree's game, not this one's. Empty where git cannot say.
 */
export function changedFiles(root = ROOT) {
  try {
    const git = c => execSync(`git -C "${root}" ${c}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const base = git('merge-base HEAD origin/main');
    const list = [...git(`diff --name-only ${base} -- public`).split('\n'), ...git('ls-files --others --exclude-standard -- public').split('\n')];
    return [...new Set(list.filter(f => f && existsSync(`${root}${f}`)).map(f => f.replace(/^public\//, '')))].slice(0, 8);
  } catch (_) { return []; }
}

/** Resolves when `site` serves this tree's public/; rejects naming the port when it serves another one. */
export async function sameTree(site, root = ROOT) {
  const base = String(site).replace(/\/$/, '');
  let served;
  try {
    const r = await fetch(`${base}/${PROBE}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    served = await r.text();
  } catch (e) {
    throw new Error(`SITE ${base}: nothing serves ${PROBE} there (${e.message}); serve this tree: python3 -m http.server <port> -d ${root}public`);
  }
  const mine = readFileSync(`${root}public/${PROBE}`, 'utf8');
  // (and every file this tree changed: those are the ones another worktree's server serves otherwise)
  let differs = served !== mine;
  for (const f of differs ? [] : changedFiles(root)) {
    const r = await fetch(`${base}/${f}`).catch(() => null);
    if (!r?.ok || (await r.text()) !== readFileSync(`${root}public/${f}`, 'utf8')) { differs = true; break; }
  }
  if (differs) throw new Error(`SITE ${base} serves another tree, not ${root} (a leftover server from another worktree?). node tools/agents/clean-worktrees.mjs stops those of removed worktrees; else find it with /usr/sbin/lsof -nP -iTCP:${new URL(base).port || 80} -sTCP:LISTEN, stop that PID, and serve this tree`);
}

let checked = null;
/**
 * Once per process, for a local SITE, the default port included (on 2026-11-29 a run with no SITE met
 * another server on 8765 and failed with an obscure «localStorage access denied»); not on CI, whose
 * server is the checkout itself.
 */
export const DEFAULT_SITE = 'http://localhost:8765';
export function checkSiteOnce(site = process.env.SITE || process.env.SITIO || (process.env.CI ? '' : DEFAULT_SITE)) {
  if (!isLocal(site)) return Promise.resolve();
  // SITE_ROOT: a script that serves another tree's public/ on purpose names it (drift-clip.mjs --root, a branch's
  // `git archive`); on 2026-12-05 the check compared that server with this worktree and stopped the clip
  return (checked ??= sameTree(site, process.env.SITE_ROOT || ROOT));
}
