// What a waiting session is told about its PR (D-400).
import assert from 'node:assert/strict';
import { outcome, fromRest, MAX_ERRORS, settle, CONFLICT_READS, staleHead, holdRed, FAILED_READS, unstarted, NO_CHECKS_MIN } from './wait-pr.mjs';

const open = (checks = [], mergeable = 'MERGEABLE') => ({ state: 'OPEN', mergeable, checks });
assert.equal(outcome({ state: 'MERGED', mergeable: 'UNKNOWN', checks: [] }), 'merged');
assert.equal(outcome({ state: 'CLOSED', mergeable: 'UNKNOWN', checks: [] }), 'closed');
assert.equal(outcome(open([{ name: 'tests', conclusion: null }, { name: 'end-to-end', conclusion: null }])), null, 'still running: keep waiting');
assert.equal(outcome(open([{ name: 'tests', conclusion: 'SUCCESS' }, { name: 'end-to-end', conclusion: 'FAILURE' }])), 'failed: end-to-end');
assert.equal(outcome(open([{ name: 'g03 · cup/out.mjs', conclusion: 'FAILURE' }])), null, 'a group failing on its first try is not the verdict: end-to-end is');
assert.equal(outcome(open([], 'CONFLICTING')), 'conflict');
assert.equal(outcome(open([{ name: 'tests', conclusion: 'SUCCESS' }, { name: 'end-to-end', conclusion: 'CANCELLED' }])), null, 'D-618: a cancelled run is not red: a newer push or the merge queue runs it again');
assert.equal(outcome(open([{ name: 'tests', conclusion: 'SUCCESS' }, { name: 'end-to-end', conclusion: 'SUCCESS' }])), null, 'green and open: auto-merge is about to merge it');
// D-441: the REST API gives the same verdicts where `gh pr view` is refused
const runs = [{ name: 'tests', conclusion: 'success' }, { name: 'end-to-end', conclusion: 'failure' }];
assert.equal(outcome(fromRest({ state: 'open', merged: false, mergeable_state: 'blocked' }, runs)), 'failed: end-to-end');
assert.equal(outcome(fromRest({ state: 'closed', merged: true, mergeable_state: 'unknown' }, [])), 'merged');
assert.equal(outcome(fromRest({ state: 'closed', merged: false, mergeable_state: 'unknown' }, [])), 'closed');
assert.equal(outcome(fromRest({ state: 'open', merged: false, mergeable_state: 'dirty' }, [])), 'conflict');
assert.equal(outcome(fromRest({ state: 'open', merged: false, mergeable_state: 'blocked' }, [{ name: 'tests', conclusion: null }])), null, 'running: keep waiting');
assert.ok(MAX_ERRORS > 1 && MAX_ERRORS <= 10, 'a few errors in a row end the wait, not one and not forever');
// A conflict stops only after CONFLICT_READS reads in a row: a stale read right after a push is not one (#919, #928)
assert.ok(CONFLICT_READS >= 2, 'one read of conflict is not enough');
let st = { conflicts: 0 };
for (let i = 1; i < CONFLICT_READS; i++) { st = settle('conflict', st.conflicts); assert.equal(st.stop, false, `conflict read ${i}: read again`); }
assert.equal(settle('conflict', st.conflicts).stop, true, 'conflict read every time: report it');
assert.deepEqual(settle(null, CONFLICT_READS - 1), { stop: false, conflicts: 0 }, 'the conflict went away: the streak starts over');
assert.equal(settle('merged', 1).stop, true, 'merged stops at once, even mid-streak');
assert.equal(settle('failed: tests').stop, true, 'a red check stops at once');
// A read of an older head than the one just pushed is not the PR's outcome
assert.equal(staleHead('aaa', 'bbb', 'bbb'), true, 'GitHub still shows the previous commit: read again');
assert.equal(staleHead('bbb', 'bbb', 'bbb'), false, 'the pushed head: its checks count');
assert.equal(staleHead('aaa', 'bbb', 'aaa'), false, 'a local commit not pushed yet: GitHub is right');
assert.equal(staleHead(undefined, 'bbb', 'bbb'), false, 'no head read: nothing to compare');
assert.equal(fromRest({ state: 'open', head: { sha: 'abc' } }, []).head, 'abc', 'the REST read carries the head too');
// A red check is reported only once read FAILED_READS times in a row (the first read after a push can be the previous commit's)
assert.ok(FAILED_READS >= 2);
let hr = holdRed('failed: end-to-end', 0);
assert.deepEqual(hr, { seen: null, reds: 1 }, 'red once: read again');
assert.deepEqual(holdRed(null, hr.reds), { seen: null, reds: 0 }, 'the red went away: the streak starts over');
for (let i = 1; i < FAILED_READS; i++) hr = holdRed('failed: tests', hr.reds);
assert.equal(hr.seen, 'failed: tests', 'red every time: report it');
assert.deepEqual(holdRed('merged', 1), { seen: 'merged', reds: 0 }, 'merged passes at once');
console.log('wait-pr: merged, closed, a red required check or a conflict, green');

// A PR with no check at all (#2211: GitHub fired none of its workflows) is woken after NO_CHECKS_MIN minutes, not waited on for hours
const MIN = 60 * 1000;
assert.equal(unstarted(open([]), 0, (NO_CHECKS_MIN - 1) * MIN), false, 'a fresh PR gets time for its checks to start');
assert.equal(unstarted(open([]), 0, NO_CHECKS_MIN * MIN), true, 'no check after NO_CHECKS_MIN minutes: wake it');
assert.equal(unstarted(open([{ name: 'tests', conclusion: null }]), 0, 99 * MIN), false, 'a check running is not unstarted');
assert.equal(unstarted({ state: 'MERGED', checks: [] }, 0, 99 * MIN), false, 'a merged PR is not unstarted');
