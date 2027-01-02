/**
 * Drift's finish (the owner, 2026-11-28: «que el auto pare junto a un grupo de gente técnica, como un
 * hangar de pits»; «una persona moviendo una bandera»): every circuit has its pits past the line and a
 * flag marshal before it, clear of the road; the barrier opens along the pits (the owner, 2026-12-01:
 * «las pits no debiesen tener barrera»); after the autopilot's lap the pits' driver takes the car through
 * the opening onto the apron and stops it in its box in front of the crew, unharmed, within a few
 * seconds; the run's result is unchanged.
 */
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { TRACKS, STAGES, VENUE_IDS } from './tracks.js';
import { scenery } from './scenery.js';
import { park, parked } from './finale.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const circuits = [...STAGES, ...VENUE_IDS].map(id => { const t = E.buildTrack(TRACKS[id]), land = scenery(t, t.setting); return { t, land }; });

ok('every circuit has its pits past the line and a flag marshal before it, off the road', () => {
  for (const { t, land: { pit, marshal } } of circuits) {
    assert.ok(pit && marshal, t.id);
    assert.ok(pit.s > 80 && pit.s < 200, `${t.id}: the pits ${pit.s} m past the line`);
    const fromRoad = q => Math.min(...t.pts.map(p => Math.hypot(p.x - q.x, p.y - q.y) - p.w / 2));
    assert.ok(fromRoad(pit) > pit.dep / 2 + 3, `${t.id}: the hangar on the road`);
    assert.ok(pit.crew.every(c => fromRoad(c) > 1), `${t.id}: the crew on the road`);
    // The stop: off the road, past the kerb, on the apron; the barrier open in front of the hangar and
    // shut again 40 m either side of it; the crew beyond where the car can reach
    assert.ok(fromRoad(pit.stop) > E.TUNING.kerb + 0.5 && fromRoad(pit.stop) < pit.apron, `${t.id}: the stop ${fromRoad(pit.stop).toFixed(1)} m off the road, not on the apron`);
    assert.ok(E.opening(t, pit.s, pit.side) > 3 && E.opening(t, pit.s, -pit.side) === 0, `${t.id}: the barrier not open at the pits`);
    assert.ok(E.opening(t, pit.s + 40, pit.side) === 0 && E.opening(t, pit.s - 40, pit.side) === 0, `${t.id}: the barrier open away from the pits`);
    const reach = t.pts[0].w / 2 + E.TUNING.kerb + E.opening(t, pit.s, pit.side);
    assert.ok(pit.crew.every(c => fromRoad(c) + t.pts[0].w / 2 > reach + 0.3), `${t.id}: the crew where a car can reach`);
    assert.ok(fromRoad(marshal) > 1.5, `${t.id}: the marshal on the road`);
  }
});

ok('after the finish the car drives onto the apron and stops in the pits\' box within 8 s, clear of the barrier, and the result stands', () => {
  for (const { t, land: { pit } } of circuits) {
    const g = E.newGame({ track: t });
    while (g.mode !== 'done') { E.step(g, E.autopilot(g)); g.events.length = 0; }
    const total = E.total(g), touches = g.touches;
    let k = 0;
    for (; k < 120 * 8 && !parked(g, pit); k++) { E.step(g, park(g, pit)); g.events.length = 0; }
    assert.ok(parked(g, pit), `${t.id}: still rolling after 8 s`);
    assert.ok(Math.hypot(g.car.x - pit.stop.x, g.car.y - pit.stop.y) < 2, `${t.id}: ${Math.hypot(g.car.x - pit.stop.x, g.car.y - pit.stop.y).toFixed(1)} m from the box`);
    assert.equal(g.touches, touches, `${t.id}: it touched the barrier on the way in`);
    assert.equal(E.total(g), total, `${t.id}: the time changed`);
  }
});

ok('without the pits\' driver the car brakes to a stop as before', () => {
  const { t } = circuits[0], g = E.newGame({ track: t });
  while (g.mode !== 'done') { E.step(g, E.autopilot(g)); g.events.length = 0; }
  for (let k = 0; k < 120 * 10; k++) { E.step(g, { go: true, steer: 1 }); g.events.length = 0; }
  assert.ok(g.car.speed < 0.5);
});

console.log(`\n${n} tests, all green`);
