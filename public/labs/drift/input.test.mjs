/**
 * Drift: the controls' arithmetic (input.js). The lab's point mode (a tester, 2026-12-01: «el control
 * es difícil»): the finger's place across the stage steers, the middle straight, POINT_FULL of the way
 * to an edge full lock, through the same soft curve as the thumb that slides.
 *   node public/labs/drift/input.test.mjs
 */
import assert from 'node:assert/strict';
import { pointSteer, POINT_FULL, steerOf, curve, MODES, GAS, goOf } from './input.js';

const W = 390;
assert.equal(pointSteer(W / 2, W), 0, 'the middle goes straight');
assert.equal(pointSteer(W, W), 1, 'the right edge is full lock right');
assert.equal(pointSteer(0, W), -1, 'the left edge is full lock left');
assert.equal(pointSteer(W / 2 + POINT_FULL * W / 2, W), 1, 'full lock from POINT_FULL of the way out');
assert.equal(pointSteer(W * 0.75, W), curve(0.25 / (POINT_FULL / 2)), 'between, the soft curve');
assert.equal(pointSteer(W * 0.75, W), steerOf(0.25 / (POINT_FULL / 2)), 'the same curve as the thumb that slides');
assert.deepEqual(MODES, ['drag', 'point'], 'the game’s way first');
console.log('✓ input: the point mode steers by the finger’s place, the middle straight, full lock near the edges');

// The second way to accelerate (a tester, 2026-12-02: «me gustaría que acelerara siempre automático»)
assert.deepEqual(GAS, ['hold', 'auto'], 'the game’s way first');
assert.equal(goOf({ thumb: true }), true, 'held: a thumb down accelerates');
assert.equal(goOf({ armed: true }), false, 'held: lifted, it does not');
assert.equal(goOf({ gas: 'auto', armed: true }), true, 'auto: lifted, it goes on');
assert.equal(goOf({ gas: 'auto', armed: false }), false, 'auto: before the first touch (and after a pause) it waits');
assert.equal(goOf({ gas: 'auto', armed: true, thumb: true, brake: 0.5 }), false, 'auto: braking stops the throttle');
assert.equal(goOf({ key: true, brake: 1 }), false, 'never while braking');
console.log('✓ input: by itself, the car accelerates from the first touch, lifted or not, and never while braking');
