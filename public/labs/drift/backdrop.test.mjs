// Drift's far backdrop (backdrop.js): a volcano and a range on the horizon of every setting, the same for
// everyone on a stage, inside the far plane and far from the road, still.
import assert from 'node:assert/strict';
import { backdrop, LOOKS } from './backdrop.js';

const FAR = 340;
const pts = m => { const out = []; for (let i = 0; i < m.p.length; i += 3) out.push([m.p[i], m.p[i + 1], m.p[i + 2]]); return out; };
for (const setting of Object.keys(LOOKS)) {
  const a = backdrop({ setting, seed: 'c01', far: FAR }), b = backdrop({ setting, seed: 'c01', far: FAR }), c = backdrop({ setting, seed: 'c02', far: FAR });
  assert.deepEqual(a.solid.p, b.solid.p, `${setting}: the same stage, the same horizon`);
  assert.notDeepEqual(a.solid.p, c.solid.p, `${setting}: another stage, another horizon`);
  assert.ok(a.peaks >= 20 && a.volcano.top > 40, `${setting}: a range (${a.peaks}) and a volcano ${a.volcano.top.toFixed(0)} m high`);
  for (const [k, m] of Object.entries({ solid: a.solid, glow: a.glow, haze: a.haze })) {
    for (const [x, y, z] of pts(m)) {
      const d = Math.hypot(x, y, z);
      assert.ok(d < FAR * 0.98, `${setting} ${k}: inside the far plane (${d.toFixed(0)} m)`);
      assert.ok(Math.hypot(x, y) > FAR * 0.4 || z > 40, `${setting} ${k}: far from the road (${Math.hypot(x, y).toFixed(0)} m out, ${z.toFixed(0)} up)`);
    }
  }
  // (seen over the ground's far hills, under the top of the view: the volcano 9.5 to 11 degrees up)
  const deg = Math.atan2(a.volcano.top, a.volcano.d) * 180 / Math.PI;
  assert.ok(deg > 9 && deg < 11.5, `${setting}: the volcano ${deg.toFixed(1)}° over the horizon`);
  assert.equal(a.glow.count > 0, !!LOOKS[setting].glow, `${setting}: lava only where it glows (sunset, night)`);
}
// A stage's volcano stands ahead of it, a circuit's anywhere
const toward = backdrop({ setting: 'meadow', seed: 'ss01', far: FAR, ahead: 1 }).volcano.a;
assert.ok(Math.abs(Math.atan2(Math.sin(toward - 1), Math.cos(toward - 1))) <= 0.56, 'a stage\'s volcano within 32° of the way it runs');
// Night: stars and mesas; day: snow and clouds
assert.ok(LOOKS.plain.stars > 0 && LOOKS.plain.mesas && !LOOKS.plain.snow, 'the plain at night: stars and mesas');
assert.ok(LOOKS.meadow.snow && LOOKS.meadow.clouds > 0, 'the meadow: snow on the peaks, clouds');
console.log('✓ backdrop: a range, a volcano with its plume, clouds or stars, on every setting\'s horizon, seeded per stage, inside the far plane');
