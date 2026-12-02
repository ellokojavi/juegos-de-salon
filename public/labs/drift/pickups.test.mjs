/**
 * Drift: what lies on the road (pickups.js), the race clock it changes (engine.js `raceTime`), the
 * streak of turbos, and the ghost that keeps when it took its own clocks (ghost.js `bonusAt`).
 *   node public/labs/drift/pickups.test.mjs
 */
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { TRACKS, ROTATION, STAGES } from './tracks.js';
import { WORTH, ARCH_TIME, ARCH_HALF, ARCH_OFF, R } from './pickups.js';
import { recorder, bonusAt, gapAt } from './ghost.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const gap = (L, a, b) => { const d = Math.abs(b - a) % L; return Math.min(d, L - d); };

ok('every circuit has a clock of −1 s per 500 m (three or four), a gold one of −3 s and an arch, clear of the lines, the ramps and each other', () => {
  for (const id of ROTATION) {
    const t = E.buildTrack(TRACKS[id]), count = k => t.pickups.filter(p => p.kind === k).length;
    assert.equal(count('clock'), Math.round(t.length / 500), `${id}: ${count('clock')} clocks`);
    assert.ok(count('gold') === 1 && count('arch') === 1 && t.pickups.length === count('clock') + 2, id);
    for (const p of t.pickups) {
      assert.ok(t.gates.every(g => gap(t.length, g.s, p.s) >= 35), `${id}: a ${p.kind} by a line`);
      assert.ok(t.ramps.every(r => gap(t.length, r.s, p.s) >= 45), `${id}: a ${p.kind} by a ramp`);
      assert.ok(t.pickups.every(o => o === p || gap(t.length, o.s, p.s) >= 40), `${id}: two pieces too close`);
      assert.ok(Math.abs(p.side) <= t.pts[p.i].w / 2 - 1, `${id}: a ${p.kind} off the road`);
    }
    // The clocks one side then the other; the gold one by the kerb on the outside of its bend; the arch over
    // part of the road, on the inside of the bend that follows
    const clocks = t.pickups.filter(p => p.kind === 'clock');
    assert.ok(clocks.every(p => Math.abs(p.side) === 3.5) && new Set(clocks.map(p => Math.sign(p.side))).size === 2, id);
    const gold = t.pickups.find(p => p.kind === 'gold');
    assert.ok(Math.abs(gold.side) > 4.5, `${id}: the gold clock ${gold.side} m off the centre`);
    const arch = t.pickups.find(p => p.kind === 'arch');
    assert.equal(Math.abs(arch.side), ARCH_OFF, id);
    let j = arch.i; while (Math.abs(t.pts[j].k) < 1 / 400) j++;
    assert.equal(Math.sign(arch.side), Math.sign(t.pts[j].k), `${id}: the arch on the inside of the bend ahead`);
  }
  // Mercer Island, three times as long: more clocks; a stage that is not a circuit: nothing
  assert.ok(E.buildTrack(TRACKS.mercer).pickups.filter(p => p.kind === 'clock').length >= 6);
  assert.deepEqual(E.buildTrack(TRACKS.test).pickups, []);
});

ok('the same pieces for everyone: built twice, the same places', () => {
  for (const id of STAGES) assert.deepEqual(E.buildTrack(TRACKS[id]).pickups, E.buildTrack(TRACKS[id]).pickups);
});

/** A car put just short of a piece, on its line or `off` m beside it, rolling at 30 m/s through it. */
function through(kind, off = 0) {
  const t = E.buildTrack(TRACKS[ROTATION[0]]), k = t.pickups.findIndex(p => p.kind === kind), pk = t.pickups[k];
  const g = E.newGame({ track: t });
  g.mode = 'play'; g.t = 20000; g.idx = Math.max(0, pk.i - 3);
  const c = Math.cos(pk.h), s = Math.sin(pk.h), x = pk.x - c * 3 - s * off, y = pk.y - s * 3 + c * off;
  Object.assign(g.car, { x, y, px: x, py: y, th: pk.h, h: pk.h, v: 30, vx: c * 30, vy: s * 30 });
  const seen = [];
  for (let i = 0; i < 40; i++) { E.step(g, { steer: 0, go: true, brake: 0, drift: false }); seen.push(...g.events); g.events.length = 0; }
  return { g, seen, k };
}

ok('a clock driven through takes its seconds off the race clock, once a lap; one passed beside is left', () => {
  const { g, seen, k } = through('clock');
  assert.equal(g.bonus, WORTH.clock);
  assert.deepEqual(seen.filter(e => e.type === 'pickup'), [{ type: 'pickup', kind: 'clock', ms: 1000, k }]);
  assert.equal(E.raceTime(g), g.t - 1000);
  assert.equal(E.total(g), Math.round(g.t - 1000));
  assert.equal(g.taken[k], g.lap);
  const gold = through('gold');
  assert.equal(gold.g.bonus, WORTH.gold);
  assert.equal(through('clock', R + 0.4).g.bonus, 0, 'beside it, out of reach');
  assert.equal(through('clock', R - 0.3).g.bonus, 1000, 'just within reach');
});

ok('an arch fires a turbo: level 2’s push for ARCH_TIME s, and no time off; only for a car under it', () => {
  for (const off of [0, ARCH_HALF - 0.3, -(ARCH_HALF - 0.3)]) {
    const { g, seen } = through('arch', off);
    assert.equal(g.bonus, 0);
    assert.ok(seen.some(e => e.type === 'pickup' && e.kind === 'arch'), `${off} m off the middle`);
    assert.equal(g.boostLevel, 2);
    assert.ok(g.boost > ARCH_TIME - 0.4 && g.boost <= ARCH_TIME, `${g.boost}`);
  }
  // Beside it, on the rest of the road: nothing (the owner: «para que un usuario que no pase por él no tenga el beneficio»)
  for (const off of [ARCH_HALF + 0.4, -(ARCH_HALF + 0.4)]) {
    const { g, seen } = through('arch', off);
    assert.ok(!seen.some(e => e.type === 'pickup'), `${off} m off its middle`);
    assert.equal(g.boost, 0);
  }
  // (it leaves most of the road free: less than half of its 12 m)
  assert.ok(2 * ARCH_HALF < E.ROAD_WIDTH / 2);
});

ok('the autopilot’s race: the splits and the laps on the race clock, adding up to the time that counts', () => {
  const t = E.buildTrack(TRACKS[ROTATION[0]]), g = E.newGame({ track: t });
  while (g.mode !== 'done' && g.t < 200000) { E.step(g, E.autopilot(g)); g.events.length = 0; }
  assert.equal(g.lapTimes.reduce((a, b) => a + b, 0), E.total(g));
  assert.ok(g.splits.at(-1) === E.total(g));
});

ok('a streak: each turbo after another with no hit between burns longer, up to streakMax; a hit ends it', () => {
  const T = E.TUNING, t = E.buildTrack(TRACKS.test);
  const fire = (g, level = 3) => { g.car.drifting = 1; g.driftLevel = level; g.drift = 2; E.step(g, { steer: 0, go: true, brake: 0, drift: false }); for (let i = 0; i < 40 && g.car.drifting; i++) E.step(g, { steer: 0, go: true, brake: 0, drift: false }); const e = g.events.find(x => x.type === 'turbo'); g.events.length = 0; return e; };
  const g = E.newGame({ track: t }); g.mode = 'play'; g.car.v = 30; g.car.vy = 30;
  const burns = [];
  for (let i = 0; i < 6; i++) { const e = fire(g); burns.push(g.boost + 0.0); assert.equal(e.streak, i + 1); }
  const base = T.turboTime[2];
  assert.ok(Math.abs(burns[0] - base) < 0.05 && burns[1] > burns[0] && burns[3] > burns[2], JSON.stringify(burns));
  assert.ok(Math.abs(burns[5] - burns[4]) < 0.05 && Math.abs(burns[4] - base * (1 + T.streakStep * T.streakMax)) < 0.05, 'no longer past streakMax');
  // Into the barrier: the streak is gone, and said so
  const half = E.ROAD_WIDTH / 2 + T.kerb - E.CAR_WIDTH / 2;
  Object.assign(g.car, { x: -(half - 0.05), th: Math.PI / 2 + 0.4, v: 30 }); g.car.vx = Math.cos(g.car.th) * 30; g.car.vy = Math.sin(g.car.th) * 30;
  const seen = [];
  for (let i = 0; i < 30 && g.streak; i++) { E.step(g, { steer: 0, go: true, brake: 0, drift: false }); seen.push(...g.events); g.events.length = 0; }
  assert.equal(g.streak, 0);
  assert.ok(seen.some(e => e.type === 'streakLost' && e.streak === 6));
});

ok('the ghost keeps when it took its clocks, so the gap to it is on the race clock', () => {
  const t = E.buildTrack(TRACKS[ROTATION[0]]), g = E.newGame({ track: t }), rec = recorder();
  // (the autopilot, made to drive through every piece: a ghost with clocks to its name)
  while (g.mode !== 'done' && g.t < 200000) {
    const pk = t.pickups.find((p, k) => g.taken[k] !== g.lap && p.kind !== 'arch' && ((p.s - g.progress) % t.length + t.length) % t.length < 40);
    const a = E.autopilot(g);
    E.step(g, pk ? { ...a, steer: Math.max(-1, Math.min(1, (g.side - pk.side) * 0.25)) } : a); g.events.length = 0; rec.add(g);
  }
  const gh = rec.ghost(g);
  assert.ok(g.bonus >= 2000, `took ${g.bonus} ms`);
  assert.equal(gh.time, E.total(g));
  assert.equal(bonusAt(gh, gh.clock), g.bonus);
  assert.equal(bonusAt(gh, 0), 0);
  // At its own finish, on its own race clock, the gap to itself is nothing
  const end = gh.s[gh.s.length - 1];
  assert.ok(Math.abs(gapAt(gh, end - 1, E.raceTime(g)) ?? 9) < 0.3, `${gapAt(gh, end - 1, E.raceTime(g))}`);
  // An old ghost (no `b`) took nothing
  assert.equal(bonusAt({ s: [] }, 99999), 0);
});

console.log(`\n${n} tests, all green`);
