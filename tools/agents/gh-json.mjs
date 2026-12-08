// gh's read commands (`pr list`, `issue list`, `issue view`, `run list`) with `--json`, and the same
// answer through the REST API where GitHub's GraphQL is refused. Claude cloud sessions refuse it since
// 2026-12-07: `processes.mjs check` died on its first `gh pr list` and the round of that day never ran
// (#2224). Only reads: a write still goes through gh itself.
import { execFileSync } from 'node:child_process';

/** Whether a failed gh call was GraphQL being refused (and not, say, a missing label). */
export const refused = e => /graphql/i.test(`${e?.stderr || ''}${e?.message || ''}`);

const upper = s => (s ? String(s).toUpperCase() : '');

/** A pull from `pulls` (and, if asked, its check runs and its detail) shaped as `gh pr list --json` gives it. */
export function prFromRest(p, runs = [], detail = null) {
  const m = detail || p;
  return {
    number: p.number, title: p.title, url: p.html_url, createdAt: p.created_at,
    baseRefName: p.base?.ref, headRefName: p.head?.ref, headRefOid: p.head?.sha, isDraft: Boolean(p.draft),
    state: p.merged_at ? 'MERGED' : upper(p.state),
    mergeable: m.mergeable_state === 'dirty' ? 'CONFLICTING' : m.mergeable === true ? 'MERGEABLE' : 'UNKNOWN',
    autoMergeRequest: p.auto_merge || null,
    statusCheckRollup: runs.map(c => ({ name: c.name, status: upper(c.status), conclusion: upper(c.conclusion) })),
  };
}

/** An issue from `issues` shaped as `gh issue list --json` gives it; `comments` only when fetched. */
export function issueFromRest(i, comments) {
  const o = {
    number: i.number, title: i.title, url: i.html_url, body: i.body || '', createdAt: i.created_at, state: upper(i.state),
    labels: (i.labels || []).map(l => ({ name: typeof l === 'string' ? l : l.name })), author: { login: i.user?.login },
  };
  if (comments) o.comments = comments.map(c => ({ body: c.body || '', author: { login: c.user?.login }, createdAt: c.created_at }));
  return o;
}

/** A workflow run shaped as `gh run list --json` gives it. */
export const runFromRest = r => ({ conclusion: r.conclusion || '', status: r.status, createdAt: r.created_at, url: r.html_url });

/** The flags of a gh command line: `{ state: 'open', json: [...], … }` and the positional words. */
export function parse(args) {
  const flags = {}, words = [];
  for (let k = 0; k < args.length; k++) {
    if (args[k].startsWith('--')) flags[args[k].slice(2)] = args[k + 1], k++;
    else words.push(args[k]);
  }
  flags.json = (flags.json || '').split(',').filter(Boolean);
  return { flags, words };
}

const pick = (o, keys) => (keys.length ? Object.fromEntries(keys.filter(k => k in o).map(k => [k, o[k]])) : o);

/** The same read through REST. `api(path)` returns the parsed JSON of `gh api <path>`. */
export function viaRest(args, repo, api) {
  const { flags, words } = parse(args);
  const [what, verb] = words;
  if (flags.search) throw new Error(`gh-json: --search has no REST twin here (${args.join(' ')})`);
  const limit = Number(flags.limit || 30), wants = k => flags.json.includes(k);
  const pages = (path, keep = () => true) => {
    const out = [];
    for (let page = 1; out.length < limit; page++) {
      const got = api(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
      out.push(...got.filter(keep));
      if (got.length < 100) break;
    }
    return out.slice(0, limit);
  };
  const comments = n => pages(`repos/${repo}/issues/${n}/comments`);
  if (what === 'pr' && verb === 'list') {
    const state = flags.state === 'all' ? 'all' : flags.state || 'open';
    return pages(`repos/${repo}/pulls?state=${state}`).map(p => pick(prFromRest(
      p,
      wants('statusCheckRollup') ? api(`repos/${repo}/commits/${p.head.sha}/check-runs?per_page=100`).check_runs : [],
      wants('mergeable') ? api(`repos/${repo}/pulls/${p.number}`) : null,
    ), flags.json));
  }
  if (what === 'issue' && verb === 'list') {
    const q = [`state=${flags.state || 'open'}`, flags.label && `labels=${encodeURIComponent(flags.label)}`].filter(Boolean).join('&');
    return pages(`repos/${repo}/issues?${q}`, i => !i.pull_request)
      .map(i => pick(issueFromRest(i, wants('comments') ? comments(i.number) : null), flags.json));
  }
  if (what === 'issue' && verb === 'view') {
    const n = words[2];
    return pick(issueFromRest(api(`repos/${repo}/issues/${n}`), wants('comments') ? comments(n) : null), flags.json);
  }
  if (what === 'run' && verb === 'list') {
    const q = [flags.branch && `branch=${flags.branch}`, flags.status && `status=${flags.status}`, `per_page=${Math.min(limit, 100)}`].filter(Boolean).join('&');
    return api(`repos/${repo}/actions/workflows/${flags.workflow}/runs?${q}`).workflow_runs.slice(0, limit).map(r => pick(runFromRest(r), flags.json));
  }
  throw new Error(`gh-json: no REST twin for gh ${what} ${verb}`);
}

/**
 * `gh <args> -R <repo>` parsed as JSON; where GraphQL is refused, the same through REST. `run` is
 * `(cmd, args) => stdout`, so a caller passes its own (cwd, stdio) and a test passes a fake.
 */
export function ghJson(args, repo, run = (c, a) => execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })) {
  try { return JSON.parse(run('gh', [...args, '-R', repo])); }
  catch (e) {
    if (!refused(e)) throw e;
    return viaRest(args, repo, path => JSON.parse(run('gh', ['api', path])));
  }
}
