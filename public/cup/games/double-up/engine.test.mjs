// Doblete's score in La Copa: 0 to 100, always growing with the points, inside what the cup's rules take.
import assert from 'node:assert/strict';
import { generateDay, score, tiebreak } from './engine.js';
import { outsideRules } from '../../engine.js';
import { result } from './ui.js';

assert.deepEqual(generateDay('KQRST', 1), generateDay('KQRST', 1), 'the same board for everyone in a day');
assert.notDeepEqual(generateDay('KQRST', 1), generateDay('KQRST', 2));
assert.notDeepEqual(generateDay('KQRST', 1), generateDay('KQRST', 1, { sal: 'ensayo' }), 'the trial never shows the day\'s board');

assert.equal(score(0), 0);
assert.equal(score(4), 1, 'any merge is worth something');
for (let p = 0, last = 0; p <= 60000; p += 37) { const s = score(p); assert.ok(s >= last && s <= 100, `${p} → ${s}`); last = s; }
assert.ok(score(548) >= 30 && score(548) <= 45 && score(1996) >= 55 && score(1996) <= 65 && score(20500) >= 98, `${score(548)} ${score(1996)} ${score(20500)}`);
assert.ok(tiebreak(3204) > tiebreak(3200) && score(3204) === score(3200), 'the points break a tie of scores');

for (const points of [0, 4, 3180, 25000, 400000]) {
  const r = result({ fin: true, points, tile: 256, moves: 300, ms: 90000, card: '🟦⬛⬛⬛' });
  assert.deepEqual(outsideRules({ ...r, ms: 90000, r: r.resumen }), [], `${points}: a result La Copa's rules take`);
}
console.log('✓ Doblete in La Copa: its score, its tiebreak and its result');
