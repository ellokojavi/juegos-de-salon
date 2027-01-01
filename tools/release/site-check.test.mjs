// The weekly look at the site from outside (site-check.mjs), without the network: what counts as worse, what as solved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { IDS, PRIVATE, answering, expiresIn, get, judge, notRequired, tags } from './site-check.mjs';

test('a failure is worse unless it is a known gap, and a gap that passes is solved', () => {
  const r = [{ id: 'a', ok: false }, { id: 'b', ok: false }, { id: 'c', ok: true }, { id: 'd', ok: true }];
  const { worse, fixed } = judge(r, { b: 'known', c: 'known' });
  assert.deepEqual([worse.map(x => x.id), fixed.map(x => x.id)], [['a'], ['c']]);
});

test('it reads a DMARC record and an expiry', () => {
  assert.deepEqual(tags('"v=DMARC1; p=none; rua=mailto:x@y.z"'), { v: 'DMARC1', p: 'none', rua: 'mailto:x@y.z' });
  assert.equal(expiresIn('Contact: x\nExpires: 2027-01-11T00:00:00Z\n', Date.parse('2027-01-01T00:00:00Z')), 10);
  assert.equal(expiresIn('nothing'), -1);
});

test('every gap names a check that exists, with its item in the plan', () => {
  const { gaps } = JSON.parse(readFileSync(new URL('site-check.json', import.meta.url), 'utf8'));
  for (const [id, why] of Object.entries(gaps)) { assert.ok(IDS.includes(id), id); assert.match(why, /#\d+/, id); }
});

test('main has to require the tests and the owner\'s approval', () => {
  const of = (contexts, enabled = true) => ({ protection: { enabled, required_status_checks: { contexts } } });
  assert.deepEqual(notRequired(of(['tests', 'end-to-end', 'owner-approval', 'more'])), []);
  assert.deepEqual(notRequired(of(['tests', 'end-to-end'])), ['owner-approval']);
  assert.equal(notRequired(of(['tests', 'end-to-end', 'owner-approval'], false)).length, 3, 'protection off');
  assert.equal(notRequired({}).length, 3);
});

test('the private nodes are ones the rules know', () => {
  const { rules } = JSON.parse(readFileSync(new URL('../../firebase/database.rules.json', import.meta.url), 'utf8'));
  for (const n of PRIVATE.filter(Boolean)) { assert.ok(rules[n], `${n} is not in the rules any more`); assert.notEqual(rules[n]['.read'], true, `${n} is public in the rules`); }
});

test('being asked to slow down is not an open door', async () => {
  const say = list => async () => { const status = list.length > 1 ? list.shift() : list[0]; return { status, ok: status < 300 }; };
  assert.equal((await get('x', { fetchFn: say([429, 429, 401]), pause: 1 })).status, 401);
  await assert.rejects(get('x', { fetchFn: say([429]), pause: 1 }), /429/);
  assert.deepEqual(await answering(['a', 'b'], { fetchFn: say([429, 401, 200]), pause: 1 }), ['b']);
});
