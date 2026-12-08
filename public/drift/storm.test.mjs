// The storm gauge (storm.js): where the bar goes under the HUD, and how full each tube is.
import assert from 'node:assert/strict';
import { gaugeBox, tubeFills, STORM_SHARE, STORM_SHARES, STORM_THICK, STORM_THICKS } from './storm.js';

const LEVELS = [0.45, 1.0, 1.7];

// Centred, under the lowest HUD box it would overlap, and only those in the top of the screen
const stand = { left: 10, right: 150, top: 72, bottom: 152 }, map = { left: 304, right: 380, top: 62, bottom: 138 };
const b = gaugeBox({ W: 390, H: 844, share: STORM_SHARE, above: [stand, map, { left: 120, right: 270, top: 700, bottom: 760 }] });
assert.equal(b.cx, 195);
assert.equal(b.length, 117, '30 % of 390 px');
assert.equal(gaugeBox({ W: 375, H: 812, share: STORM_SHARE }).length, 113, '30 % of 375 px');
assert.equal(b.thick, 11, 'a little thinner than the 14 px it had at 46 %');
assert.equal(gaugeBox({ W: 375, H: 812, share: STORM_SHARE }).thick, 11);
assert.ok(b.cy - b.thick / 2 > stand.bottom, 'the bar sits under the standings');
assert.ok(b.cy < 844 * 0.3, 'a box low on the screen (the hint) does not push it down');
assert.equal(Math.round(b.seg * 3 + 20), b.length, 'three tubes and two gaps make the length');
// A share of the width (the owner, 2026-12-07; 30 % since 2026-12-08): 124 px on a Pixel 9 Pro (412 px), never under 90 px
assert.equal(gaugeBox({ W: 412, H: 915 }).length, 124);
assert.equal(gaugeBox({ W: 240, H: 600, share: STORM_SHARES[0] }).length, 90);
// A box beside it, not over it, does not push it down
assert.equal(gaugeBox({ W: 390, H: 844, share: 30, above: [{ left: 0, right: 60, top: 0, bottom: 300 }] }).cy, gaugeBox({ W: 390, H: 844, share: 30 }).cy);
// Longer is thicker, and never wider than the screen with its margins
// The thickness is the panel's own (the owner, 2026-12-08), 11 px by default, within its range, whatever the length
assert.equal(STORM_THICK, 11);
assert.equal(gaugeBox({ W: 390, H: 844, share: 80 }).thick, STORM_THICK);
assert.equal(gaugeBox({ W: 390, H: 844, thick: 16 }).thick, 16);
assert.equal(gaugeBox({ W: 390, H: 844, thick: 99 }).thick, STORM_THICKS[1]);
assert.equal(gaugeBox({ W: 390, H: 844, thick: 1 }).thick, STORM_THICKS[0]);
assert.ok(gaugeBox({ W: 390, H: 844, thick: 20 }).cy > gaugeBox({ W: 390, H: 844, thick: 8 }).cy, 'a thicker bar grows downward, its top under the HUD');
assert.ok(gaugeBox({ W: 320, H: 700, share: STORM_SHARES[1] }).length <= 320 - 2 * 23);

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

// A view saved with the old default (46 %, every save kept it until 2026-12-08) gets the new one; another choice stays
{
  const { loadTuning } = await import('./tuning.js');
  const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const KEY = 'juegos-de-salon:drift:tuning';
  store.set(KEY, JSON.stringify({ v: 99, view: { stormShare: 46 } }));
  assert.equal(loadTuning().stormShare, STORM_SHARE, 'the old default becomes the new one');
  store.set(KEY, JSON.stringify({ v: 99, view: { stormShare: 60, stormThick: 15 } }));
  assert.equal(loadTuning().stormShare, 60, 'a share chosen on the panel stays');
  assert.equal(loadTuning().stormThick, 15, 'and a thickness');
  store.set(KEY, JSON.stringify({ v: 99, view: { stormThick: 'x' } }));
  assert.equal(loadTuning().stormThick, STORM_THICK, 'a broken one is the default');
  delete globalThis.localStorage;
  console.log('storm: the old default moves to the new one');
}
