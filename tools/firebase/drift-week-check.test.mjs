import assert from 'node:assert/strict';
import { weekOfKey, misplaced } from './drift-week-check.mjs';

assert.equal(weekOfKey('c07d2971-2138'), 2971, 'a week board');
assert.equal(weekOfKey('mercerd2971-3631'), 2971, 'a stage\'s week board');
assert.equal(weekOfKey('c07d-2138'), null, 'the board of all time');
assert.equal(weekOfKey('c07-1121'), null, 'an old board with no week');
// The real case (2026-12-07): Saturday 2026-12-05's run copied into the week that began on Sunday
const sat = Date.UTC(2026, 11, 5, 22), sun = Date.UTC(2026, 11, 6, 17);
const found = misplaced({ 'c07d2971-2138': { a: { at: sat, n: 'Daddy', t: 1 }, b: { at: sun, n: 'Pancho', t: 2 } }, 'c07d-2138': { a: { at: sat, n: 'Daddy', t: 1 } } });
assert.deepEqual(found.map(f => [f.key, f.n, f.week]), [['c07d2971-2138', 'Daddy', 2970]], 'only the row written in another week, never the all-time board');
console.log('drift-week-check ✓');
