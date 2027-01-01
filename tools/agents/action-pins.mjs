#!/usr/bin/env node
/**
 * Every GitHub action our workflows use is pinned to a full commit, with its version in a comment:
 * `uses: actions/checkout@<40 hex> # v4.4.0`. A tag like `@v4` can be moved to other code after we chose
 * it; a commit cannot. Only GitHub's own actions are used. `action-pins.test.mjs` checks both.
 *
 *   node tools/agents/action-pins.mjs outdated        # the pins behind their major version's tag
 *   node tools/agents/action-pins.mjs update          # moves them there (same major), to review in a PR
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../../', import.meta.url);
export const FOLDERS = ['.github/workflows/', '.github/previews/'];
export const OWNERS = ['actions', 'github'];
const USES = /^(\s*(?:- )?uses:\s*)([^\s#]+)([ \t]*#[ \t]*(\S+).*)?$/gm;

/** The actions a workflow uses: `{ action, ref, version }`; the repo's own workflows (`./…`) are not actions. */
export const uses = yaml => [...yaml.matchAll(USES)].filter(m => !m[2].startsWith('./'))
  .map(m => { const [action, ref = ''] = m[2].split('@'); return { action, ref, version: m[4] || null }; });

/** Why a use is not a good pin, or null. */
export function badPin({ action, ref, version }) {
  if (!OWNERS.includes(action.split('/')[0])) return `${action} is not one of GitHub's own actions`;
  if (!/^[0-9a-f]{40}$/.test(ref)) return `${action}@${ref} is not pinned to a commit`;
  return /^v\d+\.\d+\.\d+$/.test(version || '') ? null : `${action} does not say its version (# v1.2.3)`;
}

/** The text with each action moved to `latest[action@major]` = `{ sha, version }`. */
export const repin = (yaml, latest) => yaml.replace(USES, (line, head, use, _c, version) => {
  const [action] = use.split('@'), to = latest[`${action}@${/^v\d+/.exec(version || '')?.[0]}`];
  return to ? `${head}${action}@${to.sha} # ${to.version}` : line;
});

export const files = () => FOLDERS.flatMap(d => readdirSync(new URL(d, ROOT)).filter(f => /\.ya?ml$/.test(f)).map(f => d + f));
const read = f => readFileSync(new URL(f, ROOT), 'utf8');

/** What each action's major tag points to today, with the full version that names that commit. */
function latestOf(list) {
  const gh = path => JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8', maxBuffer: 32 << 20 }));
  const out = {};
  for (const { action, version } of list) {
    const major = /^v\d+/.exec(version || '')?.[0], key = `${action}@${major}`;
    if (!major || out[key]) continue;
    const repo = action.split('/').slice(0, 2).join('/'), sha = gh(`repos/${repo}/commits/${major}`).sha;
    const tag = gh(`repos/${repo}/git/matching-refs/tags/${major}.`).map(r => r.ref.replace('refs/tags/', '')).filter(t => /^v\d+\.\d+\.\d+$/.test(t))
      .sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).find(t => gh(`repos/${repo}/commits/${t}`).sha === sha);
    if (tag) out[key] = { sha, version: tag };
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2];
  if (!['outdated', 'update'].includes(cmd)) { console.error('usage: action-pins.mjs outdated | update'); process.exit(2); }
  const all = files().flatMap(f => uses(read(f))), latest = latestOf(all);
  const behind = [...new Set(all.map(u => { const to = latest[`${u.action}@${/^v\d+/.exec(u.version || '')?.[0]}`]; return to && to.sha !== u.ref ? `${u.action} ${u.version} → ${to.version}` : null; }).filter(Boolean))];
  console.log(behind.length ? behind.join('\n') : '✓ every action is at its newest version of that major');
  if (cmd === 'update') for (const f of files()) { const a = read(f), b = repin(a, latest); if (a !== b) writeFileSync(new URL(f, ROOT), b); }
}
