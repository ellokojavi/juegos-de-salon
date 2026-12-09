// #2229: the repository's Actions policy is an allowlist of events; a workflow on an event it does
// not list fails to start with no log. Add the event to actions-policy.json and run
// `node tools/agents/actions-policy.mjs apply` (the owner's token) in the same PR.
import assert from 'node:assert/strict';
import { events, missing, workflows, allowed } from './actions-policy.mjs';

assert.deepEqual(events('name: x\non:\n  push:\n    branches: [main]\n  pull_request_target:\n    types: [edited]\n  workflow_dispatch:\n\njobs:\n  a:\n'), ['push', 'pull_request_target', 'workflow_dispatch']);
assert.deepEqual(events('on: push\njobs:\n'), ['push']);
assert.deepEqual(events('on: [push, pull_request] # both\njobs:\n'), ['push', 'pull_request']);
assert.deepEqual(events('name: no trigger\n'), []);
assert.deepEqual(missing([{ file: 'a.yml', events: ['push', 'issue_comment'] }], ['push']), [{ file: 'a.yml', event: 'issue_comment' }]);

const wfs = workflows();
assert.ok(wfs.length > 10 && wfs.every(w => w.events.length), `every workflow names its events: ${wfs.filter(w => !w.events.length).map(w => w.file)}`);
assert.ok(allowed().includes('pull_request_target'));
const gaps = missing(wfs);
assert.deepEqual(gaps, [], `events the Actions policy does not allow (their runs would never start): ${gaps.map(g => `${g.event} in ${g.file}`).join(', ')}. Add them to tools/agents/actions-policy.json and run node tools/agents/actions-policy.mjs apply`);
console.log('actions-policy: ok');
