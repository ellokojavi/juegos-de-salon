/**
 * Drift's instructions demo (how-demo.js), in node: the thumb sits where a run's mark would put it for an
 * input, and lifts only on a straight, not too often; the expert drives the week's stage in the demo,
 * the thumb pressing, steering to full lock and lifting.
 *   node public/labs/drift/how-demo.test.mjs
 */
import assert from 'node:assert/strict';
import { thumbOf, lifts, REACH, LIFT_EVERY, DOT_R } from './how-demo.js';
import { RING_BRAKE } from './input.js';
import { curve } from './input.js';
import * as E from './engine.js';
import { TRACKS, courseFor } from './tracks.js';
import { driver, LEVELS } from './pacer.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const near = (a, b, e = 0.05) => Math.abs(a - b) < e;

ok('the thumb: lifted with no throttle and no brake', () => {
  assert.deepEqual(thumbOf(E.IDLE), { down: false, dx: 0, dy: 0 });
});
ok('the thumb: sideways as far as the steering asks (the inverse of the curve), both ways', () => {
  for (const x of [0, 0.3, 0.7, 1]) {
    const t = thumbOf({ go: true, steer: curve(x), brake: 0 });
    assert.ok(t.down && near(t.dx, x * REACH, 0.1) && t.dy === 0, `${x}: ${JSON.stringify(t)}`);
    assert.ok(near(thumbOf({ go: true, steer: -curve(x), brake: 0 }).dx, -x * REACH, 0.1));
  }
});
ok('the thumb: braking, its dot touches the red as in a run (the mark\'s bottom fifth), the rim at full', () => {
  const red = RING_BRAKE * REACH;
  assert.ok(thumbOf({ go: false, steer: 0, brake: 0.01 }).dy + DOT_R >= red - 0.5, 'a light brake: on the red');
  assert.ok(Math.abs(thumbOf({ go: false, steer: 0, brake: 1 }).dy + DOT_R - REACH) < 0.01, 'full: at the rim');
});
const track = E.buildTrack(TRACKS[courseFor(Date.now())]);
ok('lifting: not again within LIFT_EVERY s', () => {
  const g = E.newGame({ track, mode: 'demo' });
  assert.equal(lifts(g, 1, 1 - LIFT_EVERY + 0.5), false);
});
ok('the demo: the expert drives the stage, steering to full lock, the thumb lifting on straights', () => {
  const g = E.newGame({ track, mode: 'demo' }), drive = driver(LEVELS.expert, { reach: 70, seed: 'how:test' });
  let full = 0, liftsSeen = 0, last = -LIFT_EVERY;
  for (let i = 0; i < 40 / E.STEP; i++) {
    const t = i * E.STEP;
    if (lifts(g, t, last)) { last = t; liftsSeen++; }
    const inp = drive(g);
    if (Math.abs(thumbOf(inp).dx) > REACH * 0.95) full++;
    E.step(g, inp); g.events.length = 0;
  }
  assert.ok(g.progress > 300, `it moves (${g.progress})`);
  assert.ok(full > 0, 'full lock at some point');
  assert.ok(liftsSeen >= 2, `lifts on straights (${liftsSeen})`);
});
console.log(`\n${n} checks: how demo all good`);
