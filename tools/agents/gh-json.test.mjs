// gh-json.mjs: a gh read refused for GraphQL is answered through REST with gh's own JSON shape (#2224).
import assert from 'node:assert/strict';
import { ghJson, parse, prFromRest, issueFromRest, refused } from './gh-json.mjs';

const REPO = 'o/r';
const graphqlRefused = () => { const e = new Error('Command failed'); e.stderr = 'HTTP 403: GitHub GraphQL is not available from Claude Code sessions'; throw e; };

// porcelain works: its answer as is, REST untouched
assert.deepEqual(ghJson(['issue', 'list', '--json', 'number'], REPO, (c, a) => { assert.equal(a[0], 'issue'); return '[{"number":1}]'; }), [{ number: 1 }]);

// another failure is not hidden
assert.throws(() => ghJson(['issue', 'list'], REPO, () => { const e = new Error('label not found'); e.stderr = 'could not add label'; throw e; }), /label not found/);
assert.ok(refused({ stderr: 'GitHub GraphQL is not available' }) && !refused({ stderr: 'HTTP 404' }));

assert.deepEqual(parse(['pr', 'list', '--state', 'open', '--json', 'a,b']), { flags: { state: 'open', json: ['a', 'b'] }, words: ['pr', 'list'] });

// pr list: the fields `waits` reads, from pulls + check runs + detail
const pull = { number: 7, title: 'T', html_url: 'u', created_at: '2026-12-01T00:00:00Z', base: { ref: 'main' }, head: { ref: 'x', sha: 'abc' }, draft: false, state: 'open', auto_merge: null };
const calls = [];
const api = { 'repos/o/r/pulls?state=open&per_page=100&page=1': [pull], 'repos/o/r/commits/abc/check-runs?per_page=100': { check_runs: [{ name: 'tests', status: 'completed', conclusion: 'failure' }] }, 'repos/o/r/pulls/7': { mergeable: false, mergeable_state: 'dirty' } };
const fake = (c, a) => { if (a[0] !== 'api') graphqlRefused(); calls.push(a[1]); if (!(a[1] in api)) throw new Error(`unexpected ${a[1]}`); return JSON.stringify(api[a[1]]); };
const [pr] = ghJson(['pr', 'list', '--state', 'open', '--limit', '100', '--json', 'number,createdAt,baseRefName,isDraft,mergeable,autoMergeRequest,statusCheckRollup'], REPO, fake);
assert.deepEqual(pr, { number: 7, createdAt: '2026-12-01T00:00:00Z', baseRefName: 'main', isDraft: false, mergeable: 'CONFLICTING', autoMergeRequest: null, statusCheckRollup: [{ name: 'tests', status: 'COMPLETED', conclusion: 'FAILURE' }] });
assert.equal(prFromRest({ ...pull, auto_merge: { merge_method: 'merge' } }).autoMergeRequest.merge_method, 'merge');

// issue list: pull requests left out, labels and comments as gh gives them
api['repos/o/r/issues?state=closed&labels=feedback&per_page=100&page=1'] = [
  { number: 9, title: 'I', body: null, created_at: 'd', state: 'closed', labels: [{ name: 'feedback' }], user: { login: 'p' } },
  { number: 8, title: 'PR', pull_request: {}, labels: [], user: { login: 'p' }, state: 'closed' },
];
api['repos/o/r/issues/9/comments?per_page=100&page=1'] = [{ body: 'hi', user: { login: 'o' }, created_at: 'c' }];
assert.deepEqual(ghJson(['issue', 'list', '--label', 'feedback', '--state', 'closed', '--limit', '60', '--json', 'number,body,comments,state,labels'], REPO, fake),
  [{ number: 9, body: '', state: 'CLOSED', labels: [{ name: 'feedback' }], comments: [{ body: 'hi', author: { login: 'o' }, createdAt: 'c' }] }]);
assert.equal(issueFromRest({ number: 1, labels: ['x'], user: {}, state: 'open' }).labels[0].name, 'x');

// run list
api['repos/o/r/actions/workflows/publish.yml/runs?branch=main&status=completed&per_page=1'] = { workflow_runs: [{ conclusion: 'success', status: 'completed', created_at: 't', html_url: 'u' }] };
assert.deepEqual(ghJson(['run', 'list', '--workflow', 'publish.yml', '--branch', 'main', '--status', 'completed', '--limit', '1', '--json', 'conclusion'], REPO, fake), [{ conclusion: 'success' }]);

// what has no REST twin says so instead of answering wrong
assert.throws(() => ghJson(['issue', 'list', '--search', 'x'], REPO, fake), /--search/);
console.log('gh-json: ok');
