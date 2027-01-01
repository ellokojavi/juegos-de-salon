// Run: node tools/agents/e2e-headroom.test.mjs
// The end-to-end groups' headroom before groups.test.mjs's alarm (D-585), and its warning under WARN_S.
import assert from 'node:assert/strict';
import { headroom, report, WARN_S } from './e2e-headroom.mjs';

const h = headroom(['a', 'b', 'c'], { a: 300, b: 100, c: 100 }, { target: 200, maximum: 2 });
assert.deepEqual([h.heaviest, h.longest, h.alarm, h.left, h.low], [300, 300, 345, 45, true], 'the longest job sets the alarm, and 45 s is low');
assert.equal(headroom(['x'], { x: 400 }, { target: 400 }).alarm, 460, '400 × 1.15 rounds to 460, not 459.99…');
assert.equal(headroom(['x'], { x: 100 }, { target: 400 }).low, false, `360 s of headroom is not low (under ${WARN_S} s is)`);
assert.equal(headroom(['x', 'y'], { x: 100, y: 100 }, { target: 100, maximum: 1 }).left, -85, 'over the alarm: negative headroom');
const lines = await report();
assert.match(lines[0], /^- the heaviest group \d+ s, the alarm \d+ s .*: -?\d+ s of headroom$/);
console.log(`e2e-headroom: ok · ${lines[0].slice(2)}`);
