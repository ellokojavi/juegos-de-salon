/**
 * Drift's crowd (cheer.js), in node: who jumps, when a crowd bursts into confetti, and that reduced
 * motion keeps everyone still.
 *   node public/labs/drift/cheer.test.mjs
 */
import assert from 'node:assert/strict';
import { cheer, FLASH_LIFE, FLASH_NEAR, DUCK, holdsFlare, MAX_SMOKE } from './cheer.js';
import { fanPose, PHOTO } from './scenery.js';

const fans = Array.from({ length: 12 }, (_, i) => ({ x: 100 + (i % 4), y: 10 + Math.floor(i / 4), ph: i }));
const pass = (c, still, from = -60, to = 160) => {
  for (let x = from; x <= to; x += 0.5) c.update({ x, y: 0, vx: 30, vy: 0 }, 1 / 60, still);
};

// Near the car the fans jump; far, they stand
const c = cheer();
c.setup(fans);
c.update({ x: 100, y: 0, vx: 0, vy: 0 }, 1 / 60, false);
assert.ok(c.excite(100, 10) > 0.6);
assert.ok([0, 50, 100, 150].some(t => c.lift(fans[0], t) > 0), 'a fan by the car jumps');
c.update({ x: -200, y: 0, vx: 0, vy: 0 }, 1 / 60, false);
assert.equal(c.lift(fans[0], 100), 0, 'far from the car nobody jumps');

// A car going by at speed: one burst of confetti and streamers, which flutter down and are gone
const b = cheer();
b.setup(fans);
let most = 0, streamers = 0;
for (let x = -60; x <= 160; x += 0.5) { b.update({ x, y: 0, vx: 30, vy: 0 }, 1 / 60, false); most = Math.max(most, b.parts.length); streamers = Math.max(streamers, b.parts.filter(p => p.kind === 'streamer').length); }
assert.ok(most >= 30, `a burst: ${most} pieces`);
assert.ok(streamers > 0, 'streamers among the confetti');
const peak = Math.max(0, ...b.parts.map(p => p.z));
assert.ok(peak > 0.5, `thrown up: ${peak.toFixed(1)} m`);
for (let i = 0; i < 60 * 6; i++) b.update({ x: 1000, y: 0, vx: 0, vy: 0 }, 1 / 60, false);
assert.equal(b.parts.length, 0, 'gone after a few seconds');

// Once per pass: driving on nearby does not burst again; it bursts again after the car has gone away
const o = cheer();
o.setup(fans);
o.update({ x: 60, y: 0, vx: 30, vy: 0 }, 1 / 60, false);
const first = o.parts.length;
assert.ok(first > 0);
for (let i = 0; i < 60 * 6; i++) o.update({ x: 80 + (i % 20), y: 0, vx: 30, vy: 0 }, 1 / 60, false);
assert.equal(o.parts.length, 0, 'no second burst while the car stays near');
o.update({ x: 400, y: 0, vx: 30, vy: 0 }, 1 / 60, false);
o.update({ x: 60, y: 0, vx: 30, vy: 0 }, 1 / 60, false);
assert.ok(o.parts.length > 0, 'a new pass, a new burst');

// A slow car gets no burst; reduced motion: no jumps, no bursts
const s = cheer(); s.setup(fans);
s.update({ x: 80, y: 0, vx: 3, vy: 0 }, 1 / 60, false);
assert.equal(s.parts.length, 0);
const q = cheer(); q.setup(fans);
pass(q, true);
assert.equal(q.parts.length, 0);
q.update({ x: 100, y: 0, vx: 0, vy: 0 }, 1 / 60, true);
assert.equal(q.lift(fans[0], 100), 0);

// The grandstands burst too
const st = cheer();
st.setup([], [{ x: 50, y: 20, h: 0, side: 1, len: 24, dep: 6 }]);
st.update({ x: 30, y: 0, vx: 30, vy: 0 }, 1 / 60, false);
assert.ok(st.parts.length > 0, 'a grandstand bursts');
// Confetti leaves from the hands, above the ground the fan stands on
const hz = cheer(); hz.setup([{ x: 100, y: 10, z: 3, ph: 0 }]);
hz.update({ x: 60, y: 0, vx: 30, vy: 0 }, 1 / 600, false);
assert.ok(hz.parts.length && hz.parts.every(p => p.z > 4.5), 'from 1.9 m above a fan on 3 m of ground');

// The photographers (one fan in four) flash as the car comes, each flash gone in FLASH_LIFE s; the
// others never; nobody far from the car; none with reduced motion
assert.equal(Array.from({ length: 32 }, (_, v) => fanPose(v)).filter(p => p === PHOTO).length, 8, 'one fan in four takes photos');
const snap = [{ x: 100, y: 10, z: 2, h: -Math.PI / 2, v: 12 }, { x: 102, y: 10, z: 2, h: -Math.PI / 2, v: 0 }];
const ph = cheer(); ph.setup(snap);
let shots = 0, longest = 0;
for (let x = -60; x <= 160; x += 0.5) {
  const before = ph.flashes.length;
  ph.update({ x, y: 0, vx: 30, vy: 0 }, 1 / 60, false);
  shots += Math.max(0, ph.flashes.length - before);
  longest = Math.max(longest, ...ph.flashes.map(f => f.age));
  assert.ok(ph.flashes.every(f => Math.hypot(f.x - snap[0].x, f.y - snap[0].y) < 0.5 && f.z > 3.5), 'from the photographer’s camera, at the face');
}
assert.ok(shots >= 3, `${shots} flashes as the car went by`);
assert.ok(longest < FLASH_LIFE, 'each a blink');
for (let i = 0; i < 60; i++) ph.update({ x: 100 + FLASH_NEAR + 20, y: 0, vx: 0, vy: 0 }, 1 / 60, false);
assert.equal(ph.flashes.length, 0, 'none far from the car');
const still = cheer(); still.setup(snap);
for (let x = -60; x <= 160; x += 0.5) still.update({ x, y: 0, vx: 30, vy: 0 }, 1 / 60, true);
assert.equal(still.flashes.length, 0, 'none with reduced motion');

console.log('cheer: jumps near the car, one burst a pass, none slow or with reduced motion, grandstands too, the photographers flash');

// The rally turn (2026-12-01): the crowd answers what the driver does, and the last lap is another crowd
{
  const fans2 = Array.from({ length: 16 }, (_, i) => ({ x: 100 + (i % 4), y: 10 + Math.floor(i / 4), ph: i, v: i, z: 0, late: i >= 12 }));
  const at = (more = {}) => ({ x: 100, y: 0, vx: 30, vy: 0, ...more });
  // A drift in front of a crowd lifts it and throws a second, bigger burst, once a pass
  const d = cheer(); d.setup(fans2);
  d.update(at(), 1 / 60, false);
  const first = d.parts.length;
  const calm = Math.max(...[0, 40, 80, 120, 160].map(t => d.lift(fans2[0], t)));
  d.update(at({ drifting: 1 }), 1 / 60, false);
  assert.ok(d.parts.length > first, 'a drift throws again');
  const more = d.parts.length;
  d.update(at({ drifting: 1 }), 1 / 60, false);
  assert.equal(d.parts.length, more, 'once a pass');
  const wild = Math.max(...[0, 30, 60, 90, 120, 150].map(t => d.lift(fans2[0], t)));
  assert.ok(wild > calm * 1.3, `lifted by the drift: ${wild.toFixed(2)} against ${calm.toFixed(2)}`);
  for (let i = 0; i < 60 * 3; i++) d.update(at(), 1 / 60, false);
  assert.ok(Math.max(...[0, 40, 80, 120, 160].map(t => d.lift(fans2[0], t))) < calm * 1.05, 'and settles');

  // A hit in front of a crowd: its people duck for DUCK s and nobody jumps; a hit far away changes nothing
  const h = cheer(); h.setup(fans2);
  h.update(at({ touches: 0 }), 1 / 60, false);
  assert.equal(h.state(fans2[0]), 'cheer');
  h.update(at({ touches: 1 }), 1 / 60, false);
  assert.equal(h.state(fans2[0]), 'duck');
  assert.ok([0, 50, 100, 150].every(t => h.lift(fans2[0], t) === 0), 'nobody jumps while ducking');
  for (let i = 0; i < 60 * (DUCK + 0.1); i++) h.update(at({ touches: 1 }), 1 / 60, false);
  assert.equal(h.state(fans2[0]), 'cheer', 'up again');
  h.update({ x: 400, y: 0, vx: 30, vy: 0, touches: 2 }, 1 / 60, false);
  assert.equal(h.state(fans2[0]), 'calm', 'a hit far from them is not theirs');
  // (with reduced motion a crowd still ducks: a pose, not a movement)
  const hq = cheer(); hq.setup(fans2);
  hq.update(at({ touches: 0 }), 1 / 60, true); hq.update(at({ touches: 1 }), 1 / 60, true);
  assert.equal(hq.state(fans2[0]), 'duck');

  // The last lap: those who came late are there, and the flares smoke in the car's colour
  const l = cheer(); l.setup(fans2);
  l.update(at(), 1 / 60, false);
  assert.ok(l.shown(fans2[0]) && !l.shown(fans2[15]), 'the late ones are not there yet');
  assert.equal(l.smoke.length, 0, 'no flare before the last lap');
  for (let i = 0; i < 60; i++) l.update(at({ final: true, colour: '#2f6bff' }), 1 / 60, false);
  assert.ok(l.shown(fans2[15]), 'the late ones have come');
  assert.ok(fans2.some(holdsFlare) && l.smoke.length > 3 && l.smoke.every(p => p.col === '#2f6bff'), `${l.smoke.length} puffs`);
  for (let i = 0; i < 60 * 30; i++) l.update(at({ final: true }), 1 / 60, false);
  assert.ok(l.smoke.length <= MAX_SMOKE);
  const lq = cheer(); lq.setup(fans2);
  for (let i = 0; i < 60; i++) lq.update(at({ final: true }), 1 / 60, true);
  assert.equal(lq.smoke.length, 0, 'no smoke with reduced motion');
  l.reset();
  assert.ok(!l.shown(fans2[15]) && l.smoke.length === 0, 'a new run starts with the first lap\'s crowd');
  console.log('✓ the crowd answers a drift and a hit; the last lap brings more people and flares');
}

// Streamers leave a raised hand (the owner, 2026-12-03: «que la serpentina salga desde los brazos … y no
// desde muy arriba»): the ribbon starts in the hand, rises 1 to 3.5 m, and the crowd has its arms up then
{
  const { HAND, fanScale } = await import('./scenery.js');
  const fan = { x: 100, y: 10, z: 2, h: -Math.PI / 2, v: 4, ph: 0 };   // (variant 4: arms up when cheering)
  const c = cheer(); c.setup([fan]);
  let first = null, top = 0, arms = false;
  for (let x = -20; x <= 140 && !first; x += 0.5) { c.update({ x, y: 0, vx: 30, vy: 0 }, 1 / 60, false); first = c.parts.find(p => p.kind === 'streamer') || null; if (first) arms = c.state(fan) === 'cheer'; }
  assert.ok(first, 'a streamer');
  // (its ribbon's far end is where it left: a hand, HAND.out to a side and HAND.up high, with the fan's jump)
  const k = fanScale(fan.v), [sx, sy, sz] = first.tail.at(-1), d = Math.hypot(sx - fan.x, sy - fan.y);
  assert.ok(Math.abs(d - HAND.out * k) < 0.01 && sz >= fan.z + HAND.up * k - 0.01 && sz <= fan.z + HAND.up * k + 0.8, `from a hand: ${d.toFixed(2)} m aside, ${(sz - fan.z).toFixed(2)} m up`);
  assert.ok(Math.hypot(first.x - sx, first.y - sy, first.z - sz) < 0.3, 'and its ribbon runs from the hand to it');
  assert.ok(arms, 'the crowd has its arms up as it throws');
  const z0 = sz;
  for (let i = 0; i < 120; i++) { c.update({ x: 140, y: 0, vx: 30, vy: 0 }, 1 / 60, false); top = Math.max(top, first.z); }
  assert.ok(top - z0 > 1 && top - z0 < 3.5, `thrown as by an arm: ${(top - z0).toFixed(1)} m up`);
  console.log('✓ cheer: streamers leave a raised hand, the ribbon from it, thrown 1 to 3.5 m up');
}

// A grandstand throws from its people's raised hands and out over the road, never up through its roof (5 m)
{
  const { STAND_HAND } = await import('./cheer.js');
  const st = { x: 100, y: 14, h: 0, side: 1, len: 18, dep: 4, z: 0, v: 0 };
  const c = cheer(); c.setup([], [st]);
  for (let x = -20; x <= 140 && !c.parts.length; x += 0.5) c.update({ x, y: 0, vx: 30, vy: 0 }, 1 / 60, false);
  assert.ok(c.parts.length, 'it throws');
  const tops = c.parts.map(p => p.z);
  for (let i = 0; i < 120; i++) { c.update({ x: 140, y: 0, vx: 30, vy: 0 }, 1 / 60, false); c.parts.forEach((p, j) => { tops[j] = Math.max(tops[j] ?? 0, p.z); }); }
  assert.ok(Math.max(...tops) < STAND_HAND + 2 * 1.2 + 1, `under the roof: at most ${Math.max(...tops).toFixed(1)} m`);
  console.log('✓ cheer: a grandstand throws from its hands, out over the road, under its roof');
}
