// Drift's far backdrop (backdrop.js): a volcano and a range of broad massifs on the horizon of every setting,
// the same for everyone on a stage, inside the far plane and far from the road, still.
import assert from 'node:assert/strict';
import { backdrop, LOOKS } from './backdrop.js';

const FAR = 340;
const pts = m => { const out = []; for (let i = 0; i < m.p.length; i += 3) out.push([m.p[i], m.p[i + 1], m.p[i + 2]]); return out; };
for (const setting of Object.keys(LOOKS)) {
  const a = backdrop({ setting, seed: 'c01', far: FAR }), b = backdrop({ setting, seed: 'c01', far: FAR }), c = backdrop({ setting, seed: 'c02', far: FAR });
  assert.deepEqual(a.solid.p, b.solid.p, `${setting}: the same stage, the same horizon`);
  assert.notDeepEqual(a.solid.p, c.solid.p, `${setting}: another stage, another horizon`);
  assert.ok(a.peaks >= (LOOKS[setting].rainier ? 12 : 20) && a.volcano.top > 36, `${setting}: a range (${a.peaks}) and a volcano ${a.volcano.top.toFixed(0)} m high`);
  // Broad massifs, not thin spikes (the owner, 2026-12-03: «haz las montañas del fondo más anchas … Se ve muy
  // extraño con tantos picos delgados»): a dozen to a score of them round the ring, each standing over 10 m at
  // least as wide at half its height as it is high, with its lesser peaks; and still cheap to draw
  // (fewer round Mount Rainier, which stands alone: the owner, 2026-12-12)
  assert.ok(a.massifs.length >= (LOOKS[setting].rainier ? 7 : 12) && a.massifs.length <= 22, `${setting}: ${a.massifs.length} massifs`);
  for (const m of a.massifs) if (m.top > 10) assert.ok(m.wide >= m.top, `${setting}: a massif ${m.top.toFixed(0)} m high only ${m.wide.toFixed(0)} m wide at half its height`);
  assert.ok(a.massifs.some(m => m.peaks > 1), `${setting}: massifs with lesser peaks`);
  assert.ok(a.solid.count < 3200, `${setting}: ${a.solid.count} triangles in the range and the volcano`);
  for (const [k, m] of Object.entries({ solid: a.solid, glow: a.glow, haze: a.haze })) {
    for (const [x, y, z] of pts(m)) {
      const d = Math.hypot(x, y, z);
      assert.ok(d < FAR * 0.98, `${setting} ${k}: inside the far plane (${d.toFixed(0)} m)`);
      assert.ok(Math.hypot(x, y) > FAR * 0.4 || z > 40, `${setting} ${k}: far from the road (${Math.hypot(x, y).toFixed(0)} m out, ${z.toFixed(0)} up)`);
    }
  }
  // (seen over the ground's far hills, under the top of the view: the volcano 9.5 to 11 degrees up)
  // (Mount Rainier, the island's: higher, 12 to 13.5 degrees, the great mountain of the horizon)
  const deg = Math.atan2(a.volcano.top, a.volcano.d) * 180 / Math.PI, [lo, hi] = LOOKS[setting].rainier ? [12, 13.5] : [9, 11.5];
  assert.ok(deg > lo && deg < hi, `${setting}: the volcano ${deg.toFixed(1)}° over the horizon`);
  assert.equal(a.glow.count > 0, !!(LOOKS[setting].glow || LOOKS[setting].skyline || LOOKS[setting].rainier), `${setting}: lava only where it glows (sunset, night), the city's windows and Rainier's ice`);
}
// A stage's volcano stands ahead of it, a circuit's anywhere
const toward = backdrop({ setting: 'meadow', seed: 'ss01', far: FAR, ahead: 1 }).volcano.a;
assert.ok(Math.abs(Math.atan2(Math.sin(toward - 1), Math.cos(toward - 1))) <= 0.56, 'a stage\'s volcano within 32° of the way it runs');
// Isla Mercenario (the owner, 2026-12-12): Mount Rainier always where it stands from the real island, 156°
// (south-south-east), white, with no plume and no lava
for (const seed of ['mercer', 'c01']) for (const hour of [null, 'sunset', 'night']) {
  const r = backdrop({ setting: 'island', seed, far: FAR, hour });
  // (a bearing of 156°, clockwise from north, is -66° from east, anticlockwise)
  const real = (90 - 156) * Math.PI / 180;
  assert.ok(Math.abs(Math.atan2(Math.sin(r.volcano.a - real), Math.cos(r.volcano.a - real))) < 1e-9, 'Rainier to the south-south-east, as from the real island');
  // (its ice in the unlit mesh, never orange lava: white by day)
  // Alone: no massif of the range within `alone` of its bearing, at either end or its middle
  const off = t => Math.abs(Math.atan2(Math.sin(t - r.volcano.a), Math.cos(t - r.volcano.a)));
  for (const m of r.massifs) for (const t of [m.a0, m.a0 + m.span / 2, m.a0 + m.span]) assert.ok(off(t) >= LOOKS.island.rainier.alone, 'a massif beside Rainier');
  if (!hour) assert.ok(r.glow.c.every(c => c[2] >= c[0] - 0.02), 'no lava on Rainier');
  // (nothing see-through on its bearing: no plume, and no cloud that would read as one)
  for (const [x, y] of pts(r.haze)) assert.ok(Math.abs(Math.atan2(Math.sin(Math.atan2(y, x) - r.volcano.a), Math.cos(Math.atan2(y, x) - r.volcano.a))) > 0.3, 'no plume');
}
{
  // Its ice: most of the faces over a third of its height are white
  const r = backdrop({ setting: 'island', seed: 'mercer', far: FAR }), P = [...pts(r.solid), ...pts(r.glow)], C = [...r.solid.c, ...r.glow.c], near = (x, y) => Math.hypot(x - Math.cos(r.volcano.a) * r.volcano.d, y - Math.sin(r.volcano.a) * r.volcano.d) < r.volcano.top * 2.3;
  let up = 0, white = 0;
  for (let t = 0; t < C.length; t++) {
    const [x, y, z] = P[t * 3];
    if (!near(x, y) || z < r.volcano.top * 0.45) continue;
    up++; if (C[t][0] > 0.72 && C[t][2] > 0.76) white++;
  }
  assert.ok(up > 40 && white / up > 0.7, `Rainier white with ice: ${white} of ${up} high faces`);
}
// Night: stars and mesas; day: snow and clouds
assert.ok(LOOKS.plain.stars > 0 && LOOKS.plain.mesas && !LOOKS.plain.snow, 'the plain at night: stars and mesas');
assert.ok(LOOKS.meadow.snow && LOOKS.meadow.clouds > 0, 'the meadow: snow on the peaks, clouds');
// The city at night (2026-12-04): its skyline of towers with lit windows, stars, no snow
const city = backdrop({ setting: 'city', seed: 'v03', far: FAR });
assert.ok(LOOKS.city.skyline && LOOKS.city.stars > 0 && !LOOKS.city.snow && city.glow.count > 400, `the city: a skyline lit at night (${city.glow.count} lit triangles)`);
console.log('✓ backdrop: a range, a volcano with its plume, clouds or stars, on every setting\'s horizon, seeded per stage, inside the far plane');
