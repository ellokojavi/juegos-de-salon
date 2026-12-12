// The icon view's tiles turning over (lab flag home-icon-flip): which game turns next.
import assert from 'node:assert/strict';
import { pickNext, GAP, SHOW, TUNE } from './icon-flip.js';

const ids = ['aletazo', 'croc', 'zip', 'tango'];
// Never the one just shown, never one known to have no moving cover
for (let i = 0; i < 50; i++) {
  const id = pickNext(ids, { last: 'croc', none: new Set(['zip']) });
  assert.ok(['aletazo', 'tango'].includes(id), id);
}
// Random among the rest: the first and the last of the pool can both come out
assert.equal(pickNext(ids, { rand: () => 0 }), 'aletazo');
assert.equal(pickNext(ids, { rand: () => 0.999 }), 'tango');
// Nothing in sight to turn: nothing turns
assert.equal(pickNext([], {}), null);
assert.equal(pickNext(['croc'], { last: 'croc' }), null);
// One at a time, with a rest between: a tile shows its animation a few seconds, not a blink nor a loop
assert.ok(GAP >= 2000 && SHOW >= 3000 && TUNE < SHOW);
console.log('icon-flip: ok');
