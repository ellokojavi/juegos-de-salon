/**
 * Drift's relief (relief.js) and what it does to the car, in node: the road's height, the slopes, the
 * crests that throw the car, the hills and valleys that never do.
 *   node public/labs/drift/relief.test.mjs
 */
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { heightAt, gradeAt } from './relief.js';
import { TRACKS, STAGES } from './tracks.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const tracks = () => [...new Set(['test', ...STAGES])].map(id => E.buildTrack(TRACKS[id]));
/** A straight road with one feature of relief on it, given by hand. */
const flatWith = feature => {
  const t = E.buildTrack({ id: 'flat', gates: 1, relief: false, pieces: [['S', 3000]] });
  t.relief = feature ? [feature] : [];
  return t;
};
/** Drives straight from `v` m/s for `seconds`, on the throttle (or holding its speed: `hold`); returns the flights' times. */
const drive = (track, v, seconds, hold = false) => {
  const g = E.newGame({ track });
  Object.assign(g.car, { v, vy: v, speed: v }); g.mode = 'play';
  const flights = [];
  for (let i = 0; i < 120 * seconds; i++) {
    E.step(g, { go: !hold || g.car.v < v, steer: 0, brake: 0, drift: false });
    for (const e of g.events) if (e.type === 'land') flights.push(e.t);
    g.events.length = 0;
  }
  return { g, flights };
};

ok('every stage rises and falls, back at its own height at the end (a circuit closes on itself, an open stage starts and ends at 0)', () => {
  for (const t of tracks()) {
    assert.ok(t.relief.length >= 1, `${t.id} has relief`);
    if (t.loop) assert.ok(Math.abs(heightAt(t, 0) - heightAt(t, t.length)) < 1e-9 && Math.abs(heightAt(t, 1e-6) - heightAt(t, t.length - 1e-6)) < 1e-3, t.id);
    else assert.ok(Math.abs(heightAt(t, 0)) < 1e-9 && Math.abs(heightAt(t, t.length)) < 1e-9, t.id);
    for (const p of t.pts) assert.ok(Number.isFinite(p.e) && Math.abs(p.e) < 17 && Math.abs(p.g) < 0.3, `${t.id} at ${p.s}`);
  }
  const kinds = new Set(tracks().flatMap(t => t.relief.map(f => f.kind)));
  for (const k of ['hill', 'valley', 'crest', 'whoops']) assert.ok(kinds.has(k), `some stage has a ${k}`);
});

ok('every circuit climbs and drops: 8 m or more from its lowest to its highest (the owner, 2026-11-30: «que haya subidas y bajadas, y no solamente pequeños bumps»)', () => {
  for (const t of tracks().filter(t => t.loop)) {
    const e = t.pts.map(p => p.e), range = Math.max(...e) - Math.min(...e);
    assert.ok(range >= 8, `${t.id}: ${range.toFixed(1)} m`);
    assert.ok(t.relief.some(f => f.kind === 'hill') && t.relief.some(f => f.kind === 'valley'), `${t.id}: a hill and a valley`);
  }
});

ok('the same relief for everyone: built twice, the same features', () => {
  for (const id of STAGES) assert.deepEqual(E.buildTrack(TRACKS[id]).relief, E.buildTrack(TRACKS[id]).relief);
});

ok('the grade is the height\'s slope', () => {
  for (const t of tracks()) for (let s = 1; s < t.length - 1; s += 7) {
    const d = (heightAt(t, s + 0.01) - heightAt(t, s - 0.01)) / 0.02;
    assert.ok(Math.abs(d - gradeAt(t, s)) < 1e-3, `${t.id} at ${s}`);
  }
});

ok('a jump only where the road runs nearly straight on after it, never on a fork, a ramp, a pad or a gate', () => {
  for (const t of tracks()) for (const f of t.relief.filter(f => f.kind === 'crest' || f.kind === 'whoops')) {
    for (const p of t.pts) if ([p.s, p.s + t.length].some(x => x >= f.from - 20 && x <= f.from + f.len + 90)) assert.ok(Math.abs(p.k) <= 1 / 90, `${t.id} ${f.kind} at ${f.from}`);
    for (const g of t.gates) assert.ok(g.s < f.from - 10 || g.s > f.from + f.len + 25, `${t.id} ${f.kind} at ${f.from}: a gate on it`);
    for (const r of t.ramps) assert.ok(f.from + f.len + 90 < r.s - 40 || f.from > r.s + 60, `${t.id} ramp`);
  }
});

ok('over a crest, fast, the car flies and lands unharmed; slow, it stays on the ground', () => {
  const crest = { kind: 'crest', from: 400, len: 40, a: 1.8 };
  const fast = drive(flatWith(crest), 42, 14);
  assert.ok(fast.flights.some(t => t > 0.3), `a flight: ${fast.flights}`);
  assert.equal(fast.g.touches, 0);
  assert.ok(!fast.g.car.air && fast.g.car.z === 0, 'back on the ground');
  const slow = drive(flatWith(crest), 10, 50, true);
  assert.ok(slow.g.progress > 450, `past it (${slow.g.progress.toFixed(0)} m)`);
  assert.deepEqual(slow.flights.filter(t => t > 0.05), [], 'no flight');
});

ok('a hill or a valley never throws the car, even boosted', () => {
  for (const t of tracks()) for (const f of t.relief.filter(f => f.kind === 'hill' || f.kind === 'valley')) {
    const one = flatWith({ ...f, from: 300 });
    const { flights } = drive(one, E.TUNING.top * E.TUNING.boostTop, 8);
    assert.deepEqual(flights.filter(x => x > 0.05), [], `${t.id} ${f.kind} at ${f.from}`);
  }
});

ok('uphill takes speed, downhill gives it', () => {
  const hill = { kind: 'hill', from: 50, len: 600, a: 12 };
  const speedAt = s => { const g = E.newGame({ track: flatWith(hill) }); Object.assign(g.car, { v: 30, vy: 30 }); g.mode = 'play';
    for (let i = 0; i < 120 * 60 && g.progress < s; i++) { E.step(g, { go: true }); g.events.length = 0; } return g.car.speed; };
  const flatAt = s => { const g = E.newGame({ track: flatWith(null) }); Object.assign(g.car, { v: 30, vy: 30 }); g.mode = 'play';
    for (let i = 0; i < 120 * 60 && g.progress < s; i++) { E.step(g, { go: true }); g.events.length = 0; } return g.car.speed; };
  // Against the same car on the flat: behind it on the way up, ahead of it on the way down (past its top speed a little)
  const up = speedAt(200) - flatAt(200), down = speedAt(500) - flatAt(500);
  assert.ok(up < -0.5, `slower going up (${up.toFixed(1)} m/s)`);
  assert.ok(down > 0.1, `faster going down (${down.toFixed(2)} m/s)`);
});

ok('relief.js never reads a clock, a random number or the page', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('./relief.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  for (const word of ['Math.random', 'performance', 'Date', 'document', 'window', 'canvas']) assert.ok(!src.includes(word), word);
});

console.log(`\n${n} tests, all green`);
