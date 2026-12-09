// The race's guests (flyby.js): Aletazo's bird and Croc's frog, once at most, at random, never vanishing in sight
import assert from 'node:assert/strict';
import { planGuests, guestSpots, flybyPose, frogPose, flybyPlan, frogPlan, FLY_S, FROG_S } from './flyby.js';
let n = 0; const ok = (name, f) => { f(); n++; console.log('✓', name); };

// A road: 1 km straight, a hairpin, 1 km straight (points every 5 m)
const pts = []; let x = 0, y = 0, h = 0;
for (let s = 0; s <= 2400; s += 5) { pts.push({ x, y, h, s }); if (s > 1000 && s < 1400) h += Math.PI / 80; x += Math.cos(h) * 5; y += Math.sin(h) * 5; }
const seeded = k => { let a = k; return () => ((a = (a * 16807) % 2147483647) / 2147483647); };

ok('spots only where the road ahead is open, inside the race', () => {
  const sp = guestSpots(pts);
  assert.ok(sp.length > 10);
  for (const s of sp) assert.ok(s >= 2400 * 0.12 && s <= 2400 * 0.85 && !(s > 960 && s < 1340), `open at ${s}`);
});
ok('each guest once at most; at least one always; both can show; never close together; places vary', () => {
  const where = { bird: new Set(), frog: new Set() }; let both = 0, none = 0;
  for (let k = 1; k < 400; k++) {
    const g = planGuests(pts, seeded(k));
    assert.ok(g.filter(x => x.kind === 'bird').length <= 1 && g.filter(x => x.kind === 'frog').length <= 1);
    if (g.length === 2) { both++; assert.ok(Math.abs(g[0].s - g[1].s) >= 2400 * 0.25); }
    if (!g.length) none++;
    for (const x of g) where[x.kind].add(x.s);
  }
  assert.equal(none, 0, 'never a race without a guest');
  assert.ok(both > 100 && both < 300, `both ${both}`);
  assert.ok(where.bird.size > 10 && where.frog.size > 10, 'at many places');
});
ok('across, the bird flies on and the frog sits: never gone while in sight', () => {
  const plan = { x: 0, y: 0, h: 0, ground: 0, side: 1 };
  assert.ok(flybyPose(plan, FLY_S + 5));
  const a = frogPose(plan, FROG_S + 1), b = frogPose(plan, FROG_S + 9);
  assert.deepEqual([a.x, a.y, a.air], [b.x, b.y, 0]);
});
// The frog and the bird stand on the road's height where they cross, not the car's (the owner, 2026-12-09: the frog floated over Médanos del Alba)
{
  const pts = Array.from({ length: 200 }, (_, i) => ({ x: i * 2, y: 0, h: 0, e: i * 0.1 }));
  const f = frogPlan(pts, 0, 0, 1, 20), b = flybyPlan(pts, 0, 0, 1, 20);
  const fi = pts.findIndex(p => p.x === f.x), bi = pts.findIndex(p => p.x === b.x);
  assert.ok(fi > 0 && f.ground === pts[fi].e && frogPose(f, FROG_S / 2).z >= pts[fi].e, `the frog on the ground where it crosses (${f.ground} at ${fi})`);
  assert.ok(bi > 0 && b.ground === pts[bi].e, 'the bird over the ground where it crosses');
}
console.log(`\n${n} tests, all green`);
