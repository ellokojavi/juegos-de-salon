// The storm gauge (storm.js, lab `drift-storm`): where the bar goes under the HUD, and how full each tube is.
import assert from 'node:assert/strict';
import { gaugeBox, tubeFills, STORM_LENGTH, STORM_LENGTHS } from './storm.js';

const LEVELS = [0.45, 1.0, 1.7];

// Centred, under the lowest HUD box it would overlap, and only those in the top of the screen
const stand = { left: 10, right: 150, top: 72, bottom: 152 }, map = { left: 304, right: 380, top: 62, bottom: 138 };
const b = gaugeBox({ W: 390, H: 844, length: STORM_LENGTH, above: [stand, map, { left: 120, right: 270, top: 700, bottom: 760 }] });
assert.equal(b.cx, 195);
assert.equal(b.length, STORM_LENGTH);
assert.ok(b.cy - b.thick / 2 > stand.bottom, 'the bar sits under the standings');
assert.ok(b.cy < 844 * 0.3, 'a box low on the screen (the hint) does not push it down');
assert.equal(Math.round(b.seg * 3 + 20), STORM_LENGTH, 'three tubes and two gaps make the length');
// A box beside it, not over it, does not push it down
assert.equal(gaugeBox({ W: 390, H: 844, length: 120, above: [{ left: 0, right: 60, top: 0, bottom: 300 }] }).cy, gaugeBox({ W: 390, H: 844, length: 120 }).cy);
// Longer is thicker, and never wider than the screen with its margins
assert.ok(gaugeBox({ W: 390, H: 844, length: 340 }).thick > gaugeBox({ W: 390, H: 844, length: 120 }).thick);
assert.ok(gaugeBox({ W: 320, H: 700, length: STORM_LENGTHS[1] }).length <= 320 - 2 * 23);

// Charging: each tube as far as the drift has gone toward its level
assert.deepEqual(tubeFills({ drift: 0 }, LEVELS), [0, 0, 0]);
assert.deepEqual(tubeFills({ drift: 0.45 }, LEVELS), [1, 0, 0]);
assert.deepEqual(tubeFills({ drift: 1.35 }, LEVELS).map(x => +x.toFixed(2)), [1, 1, 0.5]);
assert.deepEqual(tubeFills({ drift: 3 }, LEVELS), [1, 1, 1]);
// Burning: the tubes the level lit, draining right to left
assert.deepEqual(tubeFills({ boost: 2, boostMax: 2, boostLevel: 3 }, LEVELS), [1, 1, 1]);
assert.deepEqual(tubeFills({ boost: 1, boostMax: 2, boostLevel: 3 }, LEVELS).map(x => +x.toFixed(2)), [1, 0.5, 0]);
assert.deepEqual(tubeFills({ boost: 0.5, boostMax: 1, boostLevel: 1 }, LEVELS), [0.5, 0, 0]);

console.log('storm: ok');
