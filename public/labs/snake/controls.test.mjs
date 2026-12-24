// node public/labs/snake/controls.test.mjs — how a finger's path becomes turns, and which late turns are forgiven
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { createSwipes, canRetake, aboutToCrash, graceMs, FIRST, NEXT } from './controls.js';

{ // A short swipe is enough; a diagonal waits until it is clear
  const w = createSwipes();
  w.down(1, 0, 0);
  assert.equal(w.move(1, FIRST - 1, 0), null); assert.equal(w.move(1, FIRST, 2), 'right');
  assert.equal(w.move(1, FIRST, 2 - NEXT + 1), null); assert.equal(w.move(1, FIRST, 2 - NEXT), 'up', 'a second turn without lifting');
  w.up(1); assert.equal(w.move(1, 200, 0), null, 'a lifted finger draws nothing');
  w.down(1, 0, 0); assert.equal(w.move(1, 12, 12), null); assert.equal(w.move(1, 12, 20), 'down');
}
{ // Two thumbs: the second one landing or lifting does not cut the first
  const w = createSwipes();
  w.down(1, 0, 0); w.down(2, 300, 0); assert.equal(w.move(2, 300, 20), 'down'); w.up(2);
  assert.equal(w.move(1, -20, 0), 'left');
}
{ // A late turn takes the last step again, unless that step turned, did something, or the way is closed
  const before = { ...E.newGame('a'), fruit: 0 }, straight = E.step(before), last = { before, after: straight.state, events: straight.events };
  assert.ok(canRetake(last, 'up') && canRetake(last, 'down'));
  assert.ok(!canRetake(last, 'right') && !canRetake(last, 'left'), 'neither straight on nor back');
  assert.ok(!canRetake({ ...last, events: [{ type: 'eat' }] }, 'up'));
  const up = E.step(before, 'up');
  assert.ok(!canRetake({ before, after: up.state, events: up.events }, 'left'), 'a turn already taken is kept: the next one queues');
  const shut = { ...before, skins: [{ id: 0, cells: [E.ahead(before, before.snake[0], 'up')], soft: 0 }] };
  assert.ok(!canRetake({ ...last, before: shut }, 'up'));
}
{ // The step that would crash is known before it is taken
  const s = { ...E.newGame('a'), fruit: 0 };
  assert.ok(!aboutToCrash(s)); assert.ok(aboutToCrash({ ...s, skins: [{ id: 0, cells: [s.snake[0] + 1], soft: 0 }] }));
}
for (const step of [175, 105]) assert.ok(graceMs(step) <= step * 0.4 && graceMs(step) >= 40);
console.log('✓ snake controls');
