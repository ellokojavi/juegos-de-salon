/**
 * Drift's standings over the race (standings.js), in node: the cars in race order with their gap to the
 * leader; a car overtakes the moment it is ahead; a car with no gap yet keeps its place.
 *   node public/labs/drift/standings.test.mjs
 */
import assert from 'node:assert/strict';
import { order, HOLD } from './standings.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const ids = r => r.map(x => x.id).join(' ');

ok('the order is by time ahead of the player; the gaps are to the leader', () => {
  const r = order([{ id: 'me', d: 0 }, { id: 'a', d: 1.5 }, { id: 'b', d: -0.8 }, { id: 'c', d: 0.4 }]);
  assert.equal(ids(r), 'a c me b');
  assert.deepEqual(r.map(x => x.pos), [1, 2, 3, 4]);
  assert.deepEqual(r.map(x => +x.gap.toFixed(2)), [0, 1.1, 1.5, 2.3]);
});

ok('an overtake shows at once (no hold), an exact tie keeps the last order (no flicker)', () => {
  assert.equal(HOLD, 0);
  let r = order([{ id: 'me', d: 0 }, { id: 'a', d: 0.3 }]);
  assert.equal(ids(r), 'a me');
  r = order([{ id: 'me', d: 0 }, { id: 'a', d: 0 }], r.map(x => x.id));
  assert.equal(ids(r), 'a me', 'a tie: a stays ahead');
  assert.equal(r[1].gap, 0);
  r = order([{ id: 'me', d: 0 }, { id: 'a', d: -0.01 }], r.map(x => x.id));
  assert.equal(ids(r), 'me a', 'a hundredth ahead: the player is ahead at once');
});

ok('before the first gate: the cars keep the order given, with no gaps', () => {
  const r = order([{ id: 'a', d: null }, { id: 'b', d: null }, { id: 'me', d: 0 }]);
  assert.equal(ids(r), 'a b me');
  assert.deepEqual(r.map(x => x.gap), [null, null, 0]);
});

ok('three places change at once in one step', () => {
  const r = order([{ id: 'me', d: 0 }, { id: 'a', d: -1 }, { id: 'b', d: -2 }, { id: 'c', d: -3 }], ['c', 'b', 'a', 'me']);
  assert.equal(ids(r), 'me a b c');
});

console.log(`\n${n} checks: standings all good`);
