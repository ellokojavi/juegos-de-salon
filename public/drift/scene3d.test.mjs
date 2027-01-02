// Drift's 3D world (scene3d.js buildWorld): what it must look like on every stage, checked in node on
// the meshes before they reach the GPU. The ground never comes up through the road; a stream's water
// lies in its bed and never floats over the ground nor crosses another stretch of road; both sides of
// the road face up and toward it, so they are lit alike (until 2026-12-02 the right side was wound
// inside out and drawn darker, a stream's water floated up to 15 m over the ground, and earth showed
// through the road in dips).
// Run: node public/drift/scene3d.test.mjs
import assert from 'node:assert/strict';
import { buildTrack, TUNING, newGame, step, autopilot } from './engine.js';
import { TRACKS } from './tracks.js';
import { settingOf, ISLAND } from './scenery.js';
import { buildWorld, UNDER, ROAD_TOP, RIDE, pitFloor, pitZ } from './scene3d.js';
import { AXLE_Z, TYRE_R } from './car3d.js';
import { PIT_TOP } from './props3d.js';
import { park, parked } from './finale.js';
import { FS } from '../assets/js/stage3d/gl3d.js';
import { HIGHWAY, traffic } from './highway.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓ ' + name); };
const ids = Object.keys(TRACKS).filter(id => id !== 'test');
const worlds = ids.map(id => { const track = buildTrack(TRACKS[id]); return [id, track, buildWorld(track, settingOf(track))]; });

// The road's points in a 10 m grid: the nearest one to (x, y), and how far from its centreline
function nearRoad(track) {
  const grid = new Map(), key = (x, y) => `${Math.floor(x / 10)},${Math.floor(y / 10)}`;
  for (const p of track.pts) { const k = key(p.x, p.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  return (x, y, r = 2) => {
    let best = null, d = Infinity;
    const cx = Math.floor(x / 10), cy = Math.floor(y / 10);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const p of grid.get(`${cx + i},${cy + j}`) || []) {
      const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = p; }
    }
    return { p: best, d };
  };
}

ok('the ground lies under the road, its kerbs and its verges, on every stage', () => {
  for (const [id, track, w] of worlds) {
    let worst = -Infinity, at = null;
    for (const p of track.pts) {
      const reach = p.w / 2 + TUNING.kerb + 0.9;
      for (let o = -reach; o <= reach + 1e-6; o += reach / 6) {
        const z = w.groundZ(p.x - Math.sin(p.h) * o, p.y + Math.cos(p.h) * o) - (p.e || 0);
        if (z > worst) { worst = z; at = `${Math.round(p.s)} m, ${o.toFixed(1)} m across`; }
      }
    }
    assert.ok(worst <= -UNDER + 1e-6, `${id}: the ground comes ${(worst + UNDER).toFixed(2)} m up through the road at ${at}`);
  }
});

ok("both sides of the road face up: no face of the road, its kerbs, banks or rails is wound to face down", () => {
  for (const [id, track, w] of worlds) {
    const road = nearRoad(track), pit = w.pit;
    for (const c of w.chunks) {
      const P = c.mesh.p;
      for (let t = 0; t < P.length; t += 9) {
        const ux = P[t + 3] - P[t], uy = P[t + 4] - P[t + 1], uz = P[t + 5] - P[t + 2], vx = P[t + 6] - P[t], vy = P[t + 7] - P[t + 1], vz = P[t + 8] - P[t + 2];
        const nz = ux * vy - uy * vx, l = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, nz) || 1;
        if (nz / l > -0.05) continue;
        const x = (P[t] + P[t + 3] + P[t + 6]) / 3, y = (P[t + 1] + P[t + 4] + P[t + 7]) / 3;
        if (pit && Math.hypot(x - pit.x, y - pit.y) < pit.len / 2 + 14) continue;
        const { p, d } = road(x, y);
        assert.ok(!p || d > p.w / 2 + 2.6, `${id}: a face ${d.toFixed(1)} m from the road at ${Math.round(p?.s)} m faces down (wound inside out: lit from below)`);
      }
    }
  }
});

ok("a stream's water lies in its bed: never over the ground by more than its depth, never on another stretch of road", () => {
  let streams = 0;
  for (const [id, track, w] of worlds) {
    const road = nearRoad(track), P = w.waters.p;
    const wet = new Map(w.streams.map((st, k) => [k, [0, 0]]));
    for (let t = 0; t < P.length; t += 9) {
      const x = (P[t] + P[t + 3] + P[t + 6]) / 3, y = (P[t + 1] + P[t + 4] + P[t + 7]) / 3, { p, d } = road(x, y);
      if (p && d < p.w / 2 + TUNING.kerb + 0.5) continue;   // a ford's water across its own road
      // (a lake's water lies over its own sunk bed, deeper than a stream's: the lakes' disc, the island's lake)
      if (w.lake && Math.hypot(x - w.lake.x, y - w.lake.y) < w.lake.r + 3) continue;
      if (w.shoreZ !== null && [2, 5, 8].every(k => P[t + k] === w.shoreZ)) continue;
      for (let k = 0; k < 9; k += 3) {
        const over = P[t + k + 2] - w.groundZ(P[t + k], P[t + k + 1]);
        assert.ok(over <= 1.0 + 1e-6, `${id}: water floats ${over.toFixed(2)} m over the ground at (${P[t + k].toFixed(0)}, ${P[t + k + 1].toFixed(0)})`);
      }
      // Which stream, which side, and not by another stretch of the road
      w.streams.forEach((st, k) => {
        const dx = x - st.x, dy = y - st.y, along = dx * Math.cos(st.h) + dy * Math.sin(st.h), side = -dx * Math.sin(st.h) + dy * Math.cos(st.h);
        if (Math.abs(along) < 30 && Math.abs(side) < 100) wet.get(k)[side < 0 ? 0 : 1]++;
      });
      if (p && d < p.w / 2 + TUNING.kerb + 2) {
        const gap = Math.min(...w.streams.map(st => { const g = Math.abs(st.s - p.s); return track.loop ? Math.min(g, track.length - g) : g; }));
        assert.ok(gap < 60, `${id}: a stream's water runs onto the road at ${Math.round(p.s)} m`);
      }
    }
    // Each stream shows water on each side where it has room
    w.streams.forEach((st, k) => {
      streams++;
      [0, 1].forEach(sd => { if (st.reach[sd] >= 30) assert.ok(wet.get(k)[sd] > 0, `${id}: the stream at ${Math.round(st.s)} m shows no water on its ${sd ? 'left' : 'right'}`); });
    });
  }
  assert.ok(streams > 20, `the stages have their streams (${streams})`);
});

ok('the car\'s tyres stand on the road\'s surface, and parked in the pits on their apron, with the ground under it', () => {
  // (the owner, 2026-12-03: «cuando el auto se detiene en Pits, las ruedas se ven hundidas en el suelo»:
  // the car's base sat on the road's height, its tyres 6 cm into the road, and the pits stood on the
  // ground at the hangar's middle, up to 0.4 m off the road where the car stops)
  const tyreUnder = e => e + RIDE + AXLE_Z - TYRE_R;
  assert.ok(Math.abs(tyreUnder(0) - ROAD_TOP) < 1e-9, `on the road the tyres are ${(tyreUnder(0) - ROAD_TOP).toFixed(3)} m off its surface`);
  let pits = 0;
  for (const [id, track, w] of worlds) {
    const pit = w.pit;
    if (!pit) continue;
    pits++;
    const g = newGame({ track });
    while (g.mode !== 'done') { step(g, autopilot(g)); g.events.length = 0; }
    for (let k = 0; k < 120 * 10 && !parked(g, pit); k++) { step(g, park(g, pit)); g.events.length = 0; }
    assert.ok(parked(g, pit), `${id}: the car never parked`);
    const gap = tyreUnder(g.car.e) - pitZ(track, pit, g.car.x, g.car.y);
    assert.ok(Math.abs(gap) < 0.03, `${id}: parked, the tyres ${gap > 0 ? 'float' : 'sink'} ${Math.abs(gap).toFixed(2)} m ${gap > 0 ? 'over' : 'into'} the apron`);
    const worst = Math.max(...pitFloor(pit).map(([x, y]) => w.groundZ(x, y) - (pitZ(track, pit, x, y) - PIT_TOP / 2)));
    assert.ok(worst <= 1e-6, `${id}: the ground comes ${worst.toFixed(2)} m up through the pits' apron`);
  }
  assert.ok(pits >= 10, `the circuits have their pits (${pits})`);
});

ok('the grain is the same on both sides of the start: its hash takes no sin of a large number, and the world is not wrapped at x = 0', () => {
  // (a tester's phone, 2026-12-02: the road's left half, x < 0 at the start, came out flat and darker. The
  // old hash was sin(dot(p, …)) of the position wrapped to 0–4096 m, so just left of x = 0 it took sin of
  // about 10⁷, which a phone's GPU gets wrong; and the wrap itself cut the grain along the centre line)
  const hash = FS.slice(FS.indexOf('float hash'), FS.indexOf('float noise'));
  assert.ok(hash && !/\bsin\(/.test(hash) && /mod\(p, 289\.0\)/.test(hash), hash);
  assert.ok(!/mod\(vW\.xy, *4096/.test(FS), 'the world is not wrapped');
});

ok('Mercer Island: the lake along the car\'s right the whole lap, dry land between the road and the shore and on the left, but on its beaches of black sand, where the water comes near', () => {
  const [, track, w] = worlds.find(([id]) => id === 'mercer');
  assert.equal(track.setting, 'island');
  assert.ok(w.shoreZ !== null && w.waters.count > 1000, 'the island\'s lake');
  // (driven anticlockwise: the right is the loop's outside, the lake)
  const turned = track.pts.reduce((t, p, i, P) => i ? t + Math.atan2(Math.sin(p.h - P[i - 1].h), Math.cos(p.h - P[i - 1].h)) : 0, 0);
  assert.ok(turned > 6, `anticlockwise: it turns ${(turned * 180 / Math.PI).toFixed(0)}° left a lap`);
  const off = (p, side, d) => [p.x - Math.sin(p.h) * side * (p.w / 2 + d), p.y + Math.cos(p.h) * side * (p.w / 2 + d)];
  let wet = 0, n = 0;
  for (let i = 0; i < track.pts.length; i += 15) {
    const p = track.pts[i];
    const [lx, ly] = off(p, -1, ISLAND.shore + 25), [hx, hy] = off(p, -1, 18), [ix, iy] = off(p, 1, 18);
    n++;
    if (w.groundZ(lx, ly) < w.shoreZ - 0.5) wet++;
    const onBeach = w.water.onBeach(hx, hy);
    assert.ok(onBeach || w.groundZ(hx, hy) > w.shoreZ + 0.3, `${Math.round(p.s)} m: the houses' strip under water`);
    assert.ok(w.groundZ(ix, iy) > w.shoreZ + 0.3, `${Math.round(p.s)} m: the island under water`);
  }
  // (where the road turns right hard, the lake's side is the inside of the bend and another stretch may be near)
  assert.ok(wet / n > 0.9, `the lake on the right at ${(wet / n * 100).toFixed(0)} % of the lap`);
  // The beaches (the owner: «algunos espacios donde se vea la playa»): dry sand by the road, the water within 25 m
  assert.ok(w.water.beaches.length >= 5, `${w.water.beaches.length} beaches`);
  for (const b of w.water.beaches) {
    const p = track.pts.find(q => q.s >= (b.s0 + b.s1) / 2);
    const [sx, sy] = off(p, -1, ISLAND.sand + 1), [wx, wy] = off(p, -1, 25);
    assert.ok(w.water.onBeach(sx, sy) && w.groundZ(sx, sy) > w.shoreZ + 0.2, `${Math.round(p.s)} m: the beach's sand under water`);
    assert.ok(w.groundZ(wx, wy) < w.shoreZ, `${Math.round(p.s)} m: no water 25 m from the road on a beach`);
  }
});

ok('Isla Mercenario\'s highway (the owner, 2026-12-12): three lanes each way in a trench along the north face, under the circuit at both corners, never touching it, over the lake past them (never under it), cars both ways seen from the north face, the far shore\'s land past it', () => {
  const [, track, w] = worlds.find(([id]) => id === 'mercer'), hw = w.highway;
  assert.equal(HIGHWAY.lanes, 3, 'three lanes each way');
  assert.ok(hw && hw.crossings.length === 2, 'the circuit crosses over it twice, at its two north corners');
  // East to west (within 15° of it), its open trench a little longer than the north face
  assert.ok(Math.abs(Math.sin(hw.dir)) < Math.sin(15 * Math.PI / 180), `${(hw.dir * 180 / Math.PI).toFixed(1)}° off east`);
  const top = Math.max(...track.pts.map(p => p.y)), face = track.pts.filter(p => p.y > top - 60 && Math.cos(p.h) < -0.9);
  // Near the north face (its wall within 6 m of the face's barrier, the car sees down into it), never on it
  const gap = Math.min(...face.map(p => Math.abs(hw.local(p.x, p.y)[1]) - hw.wall - p.w / 2 - TUNING.kerb));
  assert.ok(gap > 1.5 && gap < 6, `${gap.toFixed(1)} m between the face's barrier and the trench`);
  for (const p of track.pts) {
    const [u, v] = hw.local(p.x, p.y), inside = u > hw.ua && u < hw.ub && Math.abs(v) < hw.wall + p.w / 2 + TUNING.kerb;
    if (!inside) continue;
    // (where the circuit is over the trench it is on a crossing, its road at least 6 m over the highway's)
    assert.ok(hw.crossings.some(c => Math.abs(u - c.u) < 40), `the circuit over the trench at ${Math.round(p.s)} m, away from a crossing`);
    assert.ok((p.e || 0) - hw.floor(u) > 6, `${((p.e || 0) - hw.floor(u)).toFixed(1)} m under the circuit at ${Math.round(p.s)} m`);
  }
  // Under the north face by 4 to 9 m: a level down, deep enough to be a trench, shallow enough that its cars show
  for (const p of face) {
    const [u] = hw.local(p.x, p.y);
    if (u < hw.ua || u > hw.ub) continue;
    const d = (p.e || 0) - hw.floor(u);
    assert.ok(d > 4 && d < 9.5, `${d.toFixed(1)} m under the north face at ${Math.round(p.s)} m`);
  }
  for (let u = hw.ua; u < hw.ub; u += 2) assert.ok(Math.abs(hw.floor(u + 2) - hw.floor(u)) / 2 < 0.05, 'ramps under 5 %');
  // Past the island, out over the lake both ways and floating on it, never under it (the owner: «no va bajo el
  // agua, va siempre por sobre ella»)
  const xs = track.pts.map(p => p.x);
  assert.ok(hw.at(hw.ua, 0)[0] < Math.min(...xs) - 300 && hw.at(hw.ub, 0)[0] > Math.max(...xs) + 300, 'out over the lake both ways');
  for (const u of [hw.ua + 20, hw.ub - 20]) assert.ok(hw.floor(u) - w.shoreZ > 0.5 && hw.floor(u) - w.shoreZ < 2, 'floating on the lake');
  // The trench is open (no ground over its road, no tunnel) and the ground round it stands over it; nothing grows on it
  const [W, E] = hw.crossings;
  for (let u = W.east; u < E.west; u += 8) {
    for (const sd of [-1, 1]) {
      // (or the lake's water, by the corners, held back by its wall)
      const [x, y] = hw.at(u, sd * (hw.wall + 4));
      assert.ok(Math.max(w.groundZ(x, y), w.shoreZ) > hw.floor(u) + 2.5, `the ground by the trench at ${u.toFixed(0)}`);
    }
  }
  for (const t of w.tall) assert.ok(!hw.cut(t.x, t.y, t.r), `a tree in the trench at ${t.x.toFixed(0)}, ${t.y.toFixed(0)}`);
  for (const c of w.chunks) {
    const P = c.mesh.p;
    for (let t = 0; t < P.length; t += 9) {
      const x = (P[t] + P[t + 3] + P[t + 6]) / 3, y = (P[t + 1] + P[t + 4] + P[t + 7]) / 3, [u, v] = hw.local(x, y);
      if (u < hw.ua + 1 || u > hw.ub - 1 || Math.abs(v) > hw.half - 0.5) continue;
      // (over its road nothing but the median's barrier and lamps, and the circuit's road at the crossings)
      const z = Math.max(P[t + 2], P[t + 5], P[t + 8]) - hw.floor(u), crossing = hw.crossings.some(cr => u > cr.west - 4 && u < cr.east + 4);
      assert.ok(z < 0.2 || Math.abs(v) < 4 || crossing, `something ${z.toFixed(1)} m over the highway's road at u ${u.toFixed(0)}, v ${v.toFixed(1)}`);
    }
  }
  // Its cars: both ways, on its road, moving at a highway's speed, between the portals
  const a = traffic(hw, 0).map(q => ({ ...q })), b = traffic(hw, 1).map(q => ({ ...q }));
  assert.ok(a.some(q => Math.cos(q.h - hw.dir) > 0.9) && a.some(q => Math.cos(q.h - hw.dir) < -0.9), 'eastbound and westbound');
  const below = a.filter(q => { const [u] = hw.local(q.x, q.y); return u > W.east && u < E.west; }).length;
  assert.ok(below >= 6, `${below} cars in the trench beside the north face`);
  for (const q of b) {
    const [u, v] = hw.local(q.x, q.y);
    assert.ok(u >= hw.ua && u <= hw.ub && Math.abs(v) < hw.half && Math.abs(q.z - hw.floor(u)) < 1e-9, 'on its road');
    // (eastbound on the south side, as they keep right)
    assert.equal(v < 0, Math.cos(q.h - hw.dir) > 0, "keeping right");
  }
  // (each car a second on: 80 to 115 km/h along its lane)
  const lanes = new Map();
  for (const [t, cs] of [[0, a], [1, b]]) for (const q of cs) { const k = Math.round(hw.local(q.x, q.y)[1] * 10); if (!lanes.has(k)) lanes.set(k, [[], []]); lanes.get(k)[t].push(hw.local(q.x, q.y)[0]); }
  let checked = 0;
  for (const [k, [u0, u1]] of lanes) for (const u of u0) {
    const sign = k < 0 ? 1 : -1, next = u1.map(x => (x - u) * sign).filter(d => d > 0).sort((p, q) => p - q)[0];
    if (next !== undefined && u + sign * 40 > hw.ua && u + sign * 40 < hw.ub) { assert.ok(next > 22 && next < 32, `${next.toFixed(1)} m in a second`); checked++; }
  }
  assert.ok(checked > 4, 'cars moving');
  // The far shore: dry land north of the island past the water, with its firs
  const ny = hw.north(-300) + 40;
  assert.ok(w.groundZ(-300, ny) > w.shoreZ + 0.5, 'land on the far shore');
  assert.ok(w.groundZ(-300, (top + hw.north(-300)) / 2 + 10) < w.shoreZ, 'water between the island and the far shore');
});

console.log(`\n${n} checks passed`);
{
  // The brake lights' flare (the 🚫 cue): a halo round each light, behind it, and a glow on the road behind the car
  const { brakeFlare } = await import('./scene3d.js');
  const { carMeshes } = await import('./car3d.js');
  const { brake } = carMeshes({ colour: Object.keys((await import('./livery.js')).COLOURS)[0], number: 7, name: '' });
  const f = brakeFlare(brake);
  let bx = Infinity; for (let i = 0; i < brake.p.length; i += 3) bx = Math.min(bx, brake.p[i]);
  let fx = Infinity, fxMax = -Infinity; for (let i = 0; i < f.p.length; i += 3) { fx = Math.min(fx, f.p[i]); fxMax = Math.max(fxMax, f.p[i]); }
  assert.ok(f.count >= 12, 'two halos and the road glow');
  assert.ok(fxMax <= bx + 1e-9, 'all of it at or behind the lights');
  assert.ok(fx < bx - 2, 'the road glow reaches 2 m behind');
  console.log('brake flare ok');
}
{
  // The headlights' beams (at night, the player's car only): a halo at each headlight, ahead of it, and a pool on the road ahead
  const { headFlare } = await import('./scene3d.js');
  const { carMeshes } = await import('./car3d.js');
  const { lights } = carMeshes({ colour: Object.keys((await import('./livery.js')).COLOURS)[0], number: 7, name: '' });
  const f = headFlare(lights);
  let hx = -Infinity; for (let i = 0; i < lights.p.length; i += 3) if (lights.p[i + 2] < 0.8) hx = Math.max(hx, lights.p[i]);
  let fx = Infinity, fxMax = -Infinity, fz = -Infinity; for (let i = 0; i < f.p.length; i += 3) { fx = Math.min(fx, f.p[i]); fxMax = Math.max(fxMax, f.p[i]); fz = Math.max(fz, f.p[i + 2]); }
  assert.ok(f.count >= 12, 'two halos and the beams');
  assert.ok(fx >= hx - 1e-9, 'all of it at or ahead of the headlights');
  assert.ok(fxMax > hx + 8, 'the beams reach 8 m ahead');
  assert.ok(fz < 0.9, 'round the nose lights, not the roof pod (0.92 m)');
  console.log('headlight beams ok');
}
{
  // A drift's cloud is see-through: 80 % of the opacity it had (the owner, 2026-12-08, from clips at 100, 60, 40 and 25 %)
  const { SMOKE_OPACITY } = await import('./scene3d.js');
  assert.equal(SMOKE_OPACITY, 0.8);
  console.log('drift cloud opacity ok');
}
{
  // Croc's frog stands on what is under it wherever it crosses, never at the car's height (the owner, 2026-12-09:
  // it floated over the dunes of Médanos del Alba): on the road its top, off it the ground's own mesh
  const { guestFloor } = await import('./scene3d.js');
  const { frogPlan, frogPose, FROG_HOP, FROG_REST } = await import('./flyby.js');
  let poses = 0;
  for (const [id, track, world] of worlds) for (let i = 0; i < track.pts.length; i += 23) {
    const plan = frogPlan(track.pts, i, 1000, 1, 30), at = track.pts.find(p => p.x === plan.x && p.y === plan.y);
    assert.equal(plan.ground, at.e || 0, `${id}: the frog's ground is the road's where it crosses`);
    for (let n = 0; n < 6; n++) {
      const bp = frogPose(plan, n * (FROG_HOP + FROG_REST) + FROG_HOP + 0.05), floor = guestFloor(world, plan, bp);
      const off = Math.hypot(bp.x - plan.x, bp.y - plan.y) >= (plan.w || 8) / 2 + TUNING.kerb;
      assert.ok(Math.abs(floor - (off ? world.groundZ(bp.x, bp.y) : plan.ground + ROAD_TOP)) < 1e-9, `${id}: the frog on the surface under it`);
      poses++;
    }
  }
  console.log(`frog on the ground on every track (${poses} poses)`);
}
