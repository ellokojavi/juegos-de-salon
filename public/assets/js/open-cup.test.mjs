// The invitation to the open New Year's cup (open-cup.js): only while it can be joined, and never to someone already in it
import assert from 'node:assert/strict';
import { mayShowResult, RESULTS_A_DAY, invitation, myCups, CUP, FROM, UNTIL, TEXT } from './open-cup.js';
import { PRESETS, OPEN_MAX } from '../../cup/presets.js';
import { IDIOMAS } from './i18n.js';

const P = PRESETS['new-year-open'];
assert.deepEqual({ ...CUP }, { alias: P.alias, start: P.start, max: OPEN_MAX }, 'the same cup as cup/presets.js');
assert.equal(FROM, Date.parse('2026-12-25T12:00:00-03:00'), "it starts at Chile's noon on Christmas Day");
assert.equal(UNTIL, Date.parse('2026-12-31T00:00:00-03:00'), "sign-up closes at Chile's midnight");
const now = Date.parse('2026-12-27T15:00:00Z');
const cup = { meta: { alias: 'new-year', start: '2026-12-29' }, players: { a: { name: 'Ana', j: 'jid00001' }, b: { name: 'Beto', out: true } } };
const inv = o => invitation({ now, code: 'KQRST', cup, ...o });
assert.deepEqual(inv(), { code: 'KQRST', n: 1 }, 'who left does not count');
assert.equal(inv({ now: FROM - 1 }), null);
assert.equal(inv({ now: UNTIL }), null);
assert.equal(inv({ code: null }), null, 'not created yet');
assert.equal(inv({ cup: null }), null);
assert.equal(inv({ cup: { ...cup, closed: true } }), null);
assert.equal(inv({ cup: { ...cup, fin: 1 } }), null);
assert.equal(inv({ cup: { ...cup, meta: { alias: 'new-year', start: '2027-01-10' } } }), null, 'another cup with its link');
assert.equal(inv({ mine: ['KQRST'] }), null, 'this phone is in it');
assert.equal(inv({ jid: 'jid00001' }), null, 'this player joined on another phone');
assert.equal(inv({ cup: { ...cup, players: Object.fromEntries(Array.from({ length: CUP.max }, (_, i) => [i, { name: `p${i}` }])) } }), null, 'full');
assert.deepEqual(myCups(() => [{ code: 'KQRST' }, null]), ['KQRST']);
assert.deepEqual(myCups(() => null), []);
for (const l of IDIOMAS) assert.deepEqual(Object.keys(TEXT[l]).sort(), Object.keys(TEXT.es).sort(), `every text in ${l}`);
{
  const m = new Map(), store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const noon = new Date(2026, 11, 27, 12).getTime();
  for (let i = 0; i < RESULTS_A_DAY; i++) assert.ok(mayShowResult(store, noon));
  assert.ok(!mayShowResult(store, noon), 'no more under a result that day');
  assert.ok(mayShowResult(store, noon + 864e5), 'again the next day');
  assert.ok(mayShowResult({ getItem() { throw new Error('blocked'); } }, noon), 'blocked storage never throws');
}
console.log('✓ open-cup.test.mjs');
