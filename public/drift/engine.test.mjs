/**
 * Drift's engine, in node (C-2, C-12; docs/rally/v2/handling.md). No browser: the car, the track,
 * the barrier, the lines, the clock, memory, the controls' arithmetic and the autopilot.
 *   node public/drift/engine.test.mjs
 */
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { HUMP, HUMP_LEN, heightAt } from './relief.js';
import { TRACKS, STAGES, ROTATION, SPECIAL_IDS, WEEKS, weekOf, courseFor, daysToNextWeek, daysToNextCourse, msToNextCourse, dayOf, COURSES, randomCourse } from './tracks.js';
import { pacerGhost } from './pacer.js';
import { CIRCUITS } from './circuits.js';
import { steerOf, brakeOf, follow, BRAKE_FROM, BRAKE_FULL } from './input.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const T = E.TUNING, DEG = Math.PI / 180;
const test = () => E.buildTrack(TRACKS.test);
const first = () => E.buildTrack(TRACKS[STAGES[0]]);
// (every circuit: the week's, mercer and the day's, decision 20)
const all = () => [...STAGES.map(id => TRACKS[id])].map(E.buildTrack);
/** How far apart two distances are along a track (the short way round on a circuit). */
const apart = (t, a, b) => { const d = Math.abs(b - a); return t.loop ? Math.min(d, t.length - d) : d; };
const GO = { steer: 0, go: true, brake: 0, drift: false };
const steps = (g, input, k, seen = null) => { for (let i = 0; i < k; i++) { E.step(g, typeof input === 'function' ? input(g) : input); if (seen) seen.push(...g.events); g.events.length = 0; } return g; };
/** A flat road with no relief: one long straight, or a circle of radius `r` m to the left (a lap of it). */
const straight = (len = 3000) => E.buildTrack({ id: 'flat', gates: 1, relief: false, pieces: [['S', len]] });
const circle = r => E.buildTrack({ id: 'circle', loop: true, laps: 99, gates: 1, relief: false, pieces: [['L', r, 360]] });
/** A run already going at `v` m/s along the road, in play. */
const rolling = (track, v, more = {}) => { const g = E.newGame({ track }); g.mode = 'play'; Object.assign(g.car, { v, speed: v, vx: Math.cos(g.car.th) * v, vy: Math.sin(g.car.th) * v }, more); return g; };
const drive = (track, k = 120 * 300) => { const g = E.newGame({ track }); while (g.mode !== 'done' && k--) { E.step(g, E.autopilot(g)); g.events.length = 0; } return g; };
/** The radius of the path a car is on, from how far its travel turns over `k` steps at its speed. */
const radiusOver = (g, input, k) => { const th0 = g.car.th; let d = 0, turned = 0, last = th0; for (let i = 0; i < k; i++) { E.step(g, input); g.events.length = 0; let a = g.car.th - last; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; turned += a; last = g.car.th; d += g.car.v * E.STEP; } return d / Math.abs(turned); };

/* ---------------- The track ---------------- */

ok('the track: starts at the origin facing north, points every 2 m, 12 m wide, lines on the road, the last near the end', () => {
  for (const t of [test(), first()]) {
    assert.equal(t.pts[0].x, 0); assert.equal(t.pts[0].h, Math.PI / 2);
    for (let i = 1; i < t.pts.length; i++) assert.ok(Math.abs(t.pts[i].s - t.pts[i - 1].s - 2) < 0.5);
    // (12 m everywhere but on a bridge, a narrow stretch, where it eases to NARROW m)
    assert.equal(E.ROAD_WIDTH, 12);
    const onBridge = p => t.narrow.some(n => Math.min(Math.abs(p.s - n.s), t.length - Math.abs(p.s - n.s)) < n.len / 2 + E.NARROW_TAPER);
    assert.ok(t.pts.every(p => (onBridge(p) ? p.w >= E.NARROW && p.w <= E.ROAD_WIDTH : p.w === E.ROAD_WIDTH)));
    assert.ok(t.gates.length >= 3);
    assert.ok(t.length - t.gates.at(-1).s < 12);
    for (let i = 1; i < t.gates.length; i++) assert.ok(t.gates[i].s > t.gates[i - 1].s);
  }
});

ok('the barriers: two lines the scenes draw, a kerb outside the road\'s edge, one point per road point', () => {
  const t = first();
  assert.equal(t.walls.left.length, t.pts.length); assert.equal(t.walls.right.length, t.pts.length);
  t.pts.forEach((p, i) => {
    for (const [w, sd] of [[t.walls.left[i], 1], [t.walls.right[i], -1]]) {
      const side = -(w.x - p.x) * Math.sin(p.h) + (w.y - p.y) * Math.cos(p.h);
      assert.ok(Math.abs(side - sd * (p.w / 2 + T.kerb)) < 1e-6, `${p.s} m`);
      assert.equal(w.e, p.e);
    }
  });
});

ok('every circuit stays 45 m clear of itself; the weekly and daily ones have 4 or 5 lines a lap (mercer, raced once, 10)', () => {
  for (const t of all()) {
    for (let i = 0; i < t.pts.length; i += 2) for (let j = i + 2; j < t.pts.length; j += 2) {
      const a = t.pts[i], b = t.pts[j];
      if (apart(t, a.s, b.s) > 80) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 45, `${t.id} comes near itself at ${a.s} m`);
    }
  }
  assert.equal(TRACKS.test.gates, 3);
  for (const id of STAGES) assert.ok(id === 'mercer' ? TRACKS[id].gates === 10 : TRACKS[id].gates >= 4 && TRACKS[id].gates <= 5, id);
});

ok('the road eases from one piece into the next: its curvature never jumps, a bend still turns what its pieces turn', () => {
  // Laid piece to piece, a 36 m bend into its opposite would jump 2/36 in one step; eased, a thirteenth of it at most
  for (const t of [test(), ...all()]) {
    for (let i = 1; i < t.pts.length; i++) assert.ok(Math.abs(t.pts[i].k - t.pts[i - 1].k) <= 2 / 36 / (2 * E.EASE + 1) + 1e-9, `${t.id}: the curvature jumps at ${t.pts[i].s.toFixed(0)} m`);
  }
  // (anticlockwise, or clockwise: every other circuit of a pool is mirrored)
  for (const c of all()) assert.ok(Math.abs(Math.abs(c.pts.at(-1).h - c.pts[0].h) - 2 * Math.PI) < 1e-6, `${c.id} turns 360°`);
});

ok('a circuit is closed: it ends where it starts, on a straight, its finish the start line; laps of 1 450 to 1 750 m, bends of 36 m or more but the hairpin (26 m), a jump a lap', () => {
  assert.equal(CIRCUITS.length, 12);
  for (const t of all()) {
    assert.ok(t.loop, t.id);
    const a = t.pts[0], z = t.pts.at(-1);
    assert.ok(Math.hypot(a.x - z.x, a.y - z.y) < 0.05, `${t.id} closes within ${Math.hypot(a.x - z.x, a.y - z.y).toFixed(3)} m`);
    assert.ok(Math.abs(Math.cos(z.h - a.h) - 1) < 1e-9, `${t.id} ends facing the start`);
    assert.ok(Math.hypot(t.gates.at(-1).x - a.x, t.gates.at(-1).y - a.y) < 0.05, `${t.id}: the finish is the start line`);
    assert.equal(a.k, 0, `${t.id} starts on a straight`);
    assert.ok(t.pts.every(p => !p.k || 1 / Math.abs(p.k) >= 26 - 1e-6), `${t.id}: no bend under the hairpin's 26 m`);
    for (const f of t.ramps) assert.ok(t.gates.every(g => apart(t, g.s, f.s) >= 25), `${t.id}: a ramp 25 m from every line`);
    if (t.id === 'mercer') continue;
    assert.ok(t.gates.length >= 4 && t.gates.length <= 5 && t.laps === 2, `${t.id}: 4 or 5 lines a lap, two laps`);
    assert.ok(t.length >= 1500 && t.length <= 2150, `${t.id}: a lap of ${t.length.toFixed(0)} m`);
    assert.ok(t.ramps.length || t.relief.some(f => f.kind === 'crest' || f.kind === 'whoops'), `${t.id} has a jump`);
    // (its pieces give 110 m after the line and 60 m before it; the easing takes some 25 m of each)
    assert.ok(t.pts.slice(0, 40).every(p => Math.abs(p.k) < 1 / 800) && t.pts.slice(-16).every(p => Math.abs(p.k) < 1 / 800), `${t.id}: 80 m of straight after the line and 30 m before it`);
  }
});

ok('every ramp has a straight after it long enough to fly and land, so a jump never ends in a bend', () => {
  const runOf = v => 2 * (v * T.boostTop) ** 2 * T.rampLift / T.gravity + 40;
  for (const t of all()) {
    if (!t.ramps.length) continue;
    const g = E.newGame({ track: t }), v = t.ramps.map(() => 0);
    for (let k = 0; k < 120 * 150 && g.mode !== 'done'; k++) {
      E.step(g, E.autopilot(g)); g.events.length = 0;
      t.ramps.forEach((r, i) => { if (Math.abs(g.progress - r.s) < 3) v[i] = Math.max(v[i], g.car.speed); });
    }
    t.ramps.forEach((r, i) => {
      const RUN = Math.round(runOf(v[i])), run = t.pts.filter(q => q.s >= r.s && q.s < r.s + RUN - 0.5);
      assert.ok(v[i] > 5, `${t.id}: the autopilot takes the ramp at ${r.s}`);
      assert.ok(run.length && run[run.length - 1].s >= r.s + RUN - 2 * E.SAMPLE, `${t.id}: the road ends ${RUN} m after the ramp at ${r.s}`);
      assert.ok(run.every(q => Math.abs(q.k) <= 1 / 800), `${t.id}: a bend within ${RUN} m of the ramp at ${r.s.toFixed(0)} m (taken at ${v[i].toFixed(0)} m/s)`);
    });
  }
});

ok('the Mercer Island circuit is closed, offered in the panel and kept out of the weekly rotation', () => {
  const t = E.buildTrack(TRACKS.mercer), a = t.pts[0], b = t.pts.at(-1);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.5);
  assert.ok(STAGES.includes('mercer') && !ROTATION.includes('mercer'));
  assert.ok(TRACKS.mercer.par >= 60000 && TRACKS.mercer.par <= 100000);
});

ok('a one-off race (La Copa, Uno al día, Duels) gets any course at random, the same for everyone with the same seed (the owner, 2026-12-05)', () => {
  const sun = Date.UTC(2026, 10, 30, 2, 59), mon = Date.UTC(2026, 10, 30, 3, 1);
  assert.equal(dayOf(mon) - dayOf(sun), 1);
  assert.ok(COURSES.every(id => TRACKS[id]) && COURSES.length === new Set(COURSES).size);
  const seen = new Set();
  for (let i = 0; i < COURSES.length; i++) seen.add(randomCourse(() => (i + 0.5) / COURSES.length));
  assert.equal(seen.size, COURSES.length, 'every course can come up');
  assert.ok(COURSES.includes(randomCourse()));
});

ok('one course a week for everyone, a circuit or a special stage: weeks start on Sunday at midnight Pacific (Monday in Chile until 2026-12-06), the rotation in turn', () => {
  // Before: Sunday 23:59 and Monday 00:01 in Chile (UTC-3) were two weeks
  assert.equal(weekOf(Date.UTC(2026, 10, 30, 3, 1)) - weekOf(Date.UTC(2026, 10, 30, 2, 59)), 1);
  // From 2026-12-06: Saturday 23:59 and Sunday 00:01 Pacific (UTC-8) are two weeks, the numbering with no gap
  const sat = Date.UTC(2026, 11, 6, 7, 59), sun = Date.UTC(2026, 11, 6, 8, 1);
  assert.equal(weekOf(sun) - weekOf(sat), 1);
  assert.equal(weekOf(sun), weekOf(sun + 6 * 864e5 + 20 * 36e5));
  assert.equal(weekOf(sun + 7 * 864e5) - weekOf(sun), 1);
  assert.equal(daysToNextWeek(sat), 1);
  assert.equal(daysToNextWeek(sun), 7);
  // The cover counts to the next different course: on the launch's eve c07 stays a week more (8 days, then 7)
  assert.equal(courseFor(sat), courseFor(sun));
  assert.equal(daysToNextCourse(sat), 8);
  assert.equal(daysToNextCourse(sun), 7);
  // To the millisecond, so a whole hour is not counted as the next one up (the cover counts the last day in hours): the change is Sunday 00:00 Pacific
  const next = Date.UTC(2026, 11, 13, 8, 0);
  assert.ok(Math.abs(msToNextCourse(next - 5 * 36e5) - 5 * 36e5) <= 1, "five hours before the change");
  assert.ok(Math.abs(msToNextCourse(next - 30 * 6e4) - 30 * 6e4) <= 1, "half an hour before");
  assert.ok(Math.abs(msToNextCourse(next - 30 * 36e5) - 30 * 36e5) <= 1, "a day and six hours before (the cover says days)");
  assert.notEqual(courseFor(sun + 7 * 864e5), courseFor(sun));
  // Across a year's end the count goes on
  assert.equal(weekOf(Date.UTC(2027, 0, 3, 12)) - weekOf(Date.UTC(2026, 11, 27, 12)), 1);
  const seen = new Set();
  for (let w = 0; w < WEEKS.length; w++) seen.add(courseFor(sun + w * 7 * 864e5));
  assert.equal(seen.size, WEEKS.length, 'every course once in as many weeks');
  assert.deepEqual([...seen].sort(), [...ROTATION, ...SPECIAL_IDS].sort(), 'every circuit and every special stage');
  assert.equal(courseFor(sun), courseFor(sun + 3 * 864e5));
  // (the Monday week of 2026-11-30 raced c07, and the launch's week, Sunday 2026-12-06 to 12, races it again
  // whole, the owner 2026-12-05; then c08 and ss02, each from a Sunday at midnight)
  assert.equal(courseFor(sat), 'c07');
  assert.deepEqual([0, 1, 2].map(w => courseFor(sun + w * 7 * 864e5)), ['c07', 'c08', 'ss02']);
  assert.equal(courseFor(sun + 7 * 864e5 - 2 * 6e4), 'c07');
  // (a stage now and then, never two in a row)
  assert.ok(WEEKS.every((id, i) => !(SPECIAL_IDS.includes(id) && SPECIAL_IDS.includes(WEEKS[(i + 1) % WEEKS.length]))));
});

ok('every week alike: the simulated expert races each course of the rotation within 8 % of their median, so a week\'s times compare with another\'s', () => {
  // (the owner, 2026-12-02: «de dificultad y complejidad similar … de manera tal de que los puntajes sean comparables semana a semana»)
  const times = WEEKS.map(id => [id, pacerGhost(E.buildTrack(TRACKS[id]), { level: 'expert' })?.time]);
  assert.ok(times.every(([, t]) => t > 0), 'the expert finishes every one');
  const sorted = times.map(([, t]) => t).sort((a, b) => a - b), mid = sorted[Math.floor(sorted.length / 2)];
  for (const [id, t] of times) assert.ok(Math.abs(t / mid - 1) <= 0.08, `${id}: the expert's ${(t / 1000).toFixed(1)} s, the median ${(mid / 1000).toFixed(1)} s`);
});

/* ---------------- The car ---------------- */

ok('the clock waits for the first throttle, and counts in steps', () => {
  const g = E.newGame({ track: test() });
  steps(g, E.IDLE, 60);
  assert.equal(g.mode, 'ready'); assert.equal(g.t, 0); assert.equal(g.car.v, 0);
  const seen = []; steps(g, GO, 120, seen);
  assert.equal(g.mode, 'play'); assert.equal(seen[0].type, 'start');
  assert.ok(Math.abs(g.t - 1000) < 1e-6);
});

ok('a finger down is full throttle: from rest to 0.9 of the top speed in 4 to 6 s, to the top and no further; the brake stops it; lifted, it coasts', () => {
  const g = E.newGame({ track: straight() });
  let at = null;
  for (let i = 0; i < 120 * 30; i++) { E.step(g, GO); g.events.length = 0; if (at === null && g.car.v >= 0.9 * T.top) at = i / 120; }
  assert.ok(at >= 4 && at <= 6, `0.9 of the top in ${at} s`);
  assert.ok(g.car.v > T.top - 0.5 && g.car.v <= T.top + 1e-6, `top ${g.car.v}`);
  const v0 = g.car.v;
  steps(g, E.IDLE, 120);
  assert.ok(Math.abs(v0 - g.car.v - T.coast) < 0.5, `a second off the throttle takes ${(v0 - g.car.v).toFixed(1)} m/s`);
  steps(g, { ...E.IDLE, brake: 1 }, 120 * 3);
  assert.equal(g.car.v, 0, 'stopped, and it does not back up');
});

ok('the wheel gets what it asks: full lock at the top speed turns a circle of top² / lat; a drift, of top² / (lat × driftGrip)', () => {
  const g = rolling(straight(), T.top);
  // (before a drift can start by itself: over the first 0.2 s)
  steps(g, { steer: 1, go: true, brake: 0, drift: false }, 12);
  const v = g.car.v, r = radiusOver(g, { steer: 1, go: true, brake: 0, drift: false }, 12);
  assert.ok(Math.abs(r - v * v / T.lat) < 0.07 * v * v / T.lat, `a circle of ${r.toFixed(0)} m at ${v.toFixed(0)} m/s, not ${(v * v / T.lat).toFixed(0)}`);
  const d = rolling(straight(), T.top);
  steps(d, { steer: 1, go: true, brake: 0, drift: true }, 24);
  assert.equal(d.car.drifting, -1, 'drifting to the right');
  const vd = d.car.v, rd = radiusOver(d, { steer: 1, go: true, brake: 0, drift: false }, 12);
  assert.ok(Math.abs(rd - vd * vd / (T.lat * T.driftGrip)) < 0.07 * rd, `a drift's circle of ${rd.toFixed(0)} m at ${vd.toFixed(0)} m/s`);
  assert.ok(rd / (vd * vd) < r / (v * v), 'tighter than the grip alone could');
});

ok('the tyres take a moment to swap sides: an early counter-steer does not swing the car at once; the turn-in from straight is crisp', () => {
  const turnAfter = (g, input, k) => { const th = g.car.th; steps(g, input, k); return E.travelOf(g.car) - th; };
  // From straight, the turn-in comes at once (as before the tyres took their moment)
  const a = rolling(straight(), 30);
  const inAt = turnAfter(a, { ...GO, steer: 0.5 }, 24);
  // Turning left, then the wheel thrown right: over the next 0.2 s the car turns right less than half as much
  // (at once, as until 2026-12-02, it was 0.7 of it: a tester, «anticipo la curva… pero dobla inmediato»)
  const b = rolling(straight(), 30);
  steps(b, { ...GO, steer: -0.5 }, 36);
  const swap = turnAfter(b, { ...GO, steer: 0.5 }, 24);
  assert.ok(inAt < 0, `turned right at once: ${inAt.toFixed(3)} rad`);
  assert.ok(swap > inAt / 2, `the counter-steer swung the car at once: ${swap.toFixed(3)} rad against ${inAt.toFixed(3)}`);
  // …and the right turn is there by swapTime × 3 (most of it: by then the road pulls the car back a little)
  steps(b, { ...GO, steer: 0.5 }, Math.round(120 * T.swapTime * 3));
  assert.ok(b.car.turn < 0 && b.car.turn <= 0.6 * a.car.turn, `${b.car.turn.toFixed(3)} against ${a.car.turn.toFixed(3)} rad/s`);
});

ok('turning costs a little speed, and with the thumb centred the car turns back along the road', () => {
  const a = rolling(straight(), 40), b = rolling(straight(), 40);
  steps(a, GO, 60); steps(b, { ...GO, steer: 0.6 }, 60);
  assert.ok(b.car.v < a.car.v - 0.3, `${b.car.v.toFixed(1)} against ${a.car.v.toFixed(1)} m/s`);
  const c = rolling(straight(), 30, { th: Math.PI / 2 + 0.2 });
  steps(c, GO, 120 * 4);   // (2 s until the assist halved, 2026-12-01: the car steers itself less)
  assert.ok(Math.abs(c.car.th - Math.PI / 2) < 0.03, `back along the road: ${(c.car.th - Math.PI / 2).toFixed(3)} rad off`);
});

ok('the nose leans into a bend, and leads it in a drift: the heading is a look, the travel is the car', () => {
  const g = rolling(straight(), 40);
  steps(g, { ...GO, steer: 0.5 }, 60);
  assert.ok(g.car.h < g.car.th && g.car.th - g.car.h < (T.gripAngle + 0.5) * DEG, 'a few degrees into a right-hand bend');
  const d = rolling(circle(60), 40);
  steps(d, { steer: -1, go: true, brake: 0, drift: true }, 90);
  assert.equal(d.car.drifting, 1);
  assert.ok(d.car.h - d.car.th > 15 * DEG && d.car.h - d.car.th <= T.driftAngle * DEG + 1e-6, `the nose ${((d.car.h - d.car.th) / DEG).toFixed(0)}° ahead in a left drift`);
  assert.ok(Math.abs(Math.hypot(d.car.vx, d.car.vy) - d.car.v) < 1e-9 && Math.abs(Math.atan2(d.car.vy, d.car.vx) - d.car.th) < 1e-9);
  assert.ok(d.car.slip > 8, 'and it is heard and seen as a slide');
});

/* ---------------- The drift and its turbo ---------------- */

ok('the drift by itself: a thumb held past autoDrift starts one within 0.35 s; a centred thumb ends it within 0.3 s, with its turbo', () => {
  const g = rolling(circle(80), 40), seen = [];
  let at = null;
  for (let i = 0; i < 60 && at === null; i++) { steps(g, { steer: -1, go: true, brake: 0, drift: false }, 1, seen); if (g.car.drifting) at = (i + 1) / 120; }
  assert.ok(at !== null && at <= 0.35 + T.steerTime, `started after ${at} s`);
  assert.deepEqual(seen.filter(e => e.type === 'drift').map(e => [e.dir, e.auto]), [[1, true]]);
  // (held at the share of the lock that follows the circle: full lock in a drift turns tighter than it)
  steps(g, { steer: -0.65, go: true, brake: 0, drift: false }, 120, seen);
  assert.ok(g.driftLevel >= 1, 'it charges');
  let out = null;
  for (let i = 0; i < 60 && out === null; i++) { steps(g, GO, 1, seen); if (!g.car.drifting) out = (i + 1) / 120; }
  assert.ok(out !== null && out <= 0.3 + T.steerTime, `ended after ${out} s`);
  assert.ok(seen.some(e => e.type === 'turbo') && g.boost > 0 && g.boostLevel >= 1);
});

ok('by hand it starts at once and charges faster: three levels, the automatic one slower by autoRate', () => {
  const hand = rolling(circle(80), 40), auto = rolling(circle(80), 40), seenH = [], seenA = [];
  steps(hand, { steer: -0.6, go: true, brake: 0, drift: true }, 6, seenH);
  assert.equal(hand.car.drifting, 1, 'a second finger with the wheel turned starts it');
  assert.equal(seenH.find(e => e.type === 'drift').auto, false);
  steps(hand, { steer: -0.6, go: true, brake: 0, drift: false }, Math.round(120 * (T.driftLevels[2] + 0.1)), seenH);
  assert.deepEqual(seenH.filter(e => e.type === 'charge').map(e => e.level), [1, 2, 3]);
  steps(auto, { steer: -1, go: true, brake: 0, drift: false }, Math.round(120 * (T.autoHold + T.steerTime + 0.05)), seenA);
  steps(auto, { steer: -0.65, go: true, brake: 0, drift: false }, Math.round(120 * (T.driftLevels[2] + 0.1)), seenA);
  assert.ok(auto.car.drifting && auto.driftLevel < 3, `the automatic drift is at level ${auto.driftLevel} when one by hand has three`);
  // A second finger during it charges it as one started by hand, from then on
  const r0 = auto.rate; steps(auto, { steer: -0.65, go: true, brake: 0, drift: true }, 1);
  assert.ok(r0 === T.autoRate && auto.rate === 1);
  // A thumb barely turned, or a slow car, drifts neither by itself nor by hand
  const calm = rolling(straight(), 40); steps(calm, { steer: 0.2, go: true, brake: 0, drift: true }, 60);
  const slow = rolling(straight(), 10); steps(slow, { steer: 1, go: true, brake: 0, drift: true }, 60);
  assert.ok(!calm.car.drifting && !slow.car.drifting);
});

ok('the turbo: the level reached fires past the top speed for its time; braking ends it; off the throttle the charge is lost', () => {
  const g = rolling(straight(), T.top), seen = [];
  g.car.drifting = 1; g.drift = T.driftLevels[1] + 0.01; g.driftLevel = 2; g.letGo = 0;
  steps(g, GO, 40, seen);
  assert.deepEqual(seen.filter(e => e.type === 'turbo').map(e => e.level), [2]);
  let best = 0; for (let i = 0; i < 120; i++) { steps(g, GO, 1); best = Math.max(best, g.car.v); }
  assert.ok(best > T.top * 1.08 && best <= T.top * T.boostTop + 1e-6, `it reached ${best.toFixed(1)} m/s of ${T.top}`);
  steps(g, GO, 120 * 3);
  assert.ok(g.boost === 0 && g.car.v < T.top * 1.03, 'and back near the top speed');
  g.boost = 1; steps(g, { ...E.IDLE, brake: 1 }, 2);
  assert.equal(g.boost, 0, 'braking ends it');
  const lost = rolling(straight(), 40), seenL = [];
  lost.car.drifting = 1; lost.drift = 1.2; lost.driftLevel = 2;
  steps(lost, E.IDLE, 40, seenL);
  assert.ok(seenL.some(e => e.type === 'lost') && lost.boost === 0);
});

/* ---------------- The kerb and the barrier ---------------- */

ok('a wheel on the kerb drags; the road does not', () => {
  const on = rolling(straight(), 40), off = rolling(straight(), 40);
  off.car.x -= E.ROAD_WIDTH / 2 + 0.2;   // (north is up: its left is −x… the side does not matter)
  steps(on, GO, 60); steps(off, GO, 60);
  assert.equal(on.car.surface, 'road'); assert.equal(off.car.surface, 'kerb');
  assert.ok(off.car.v < on.car.v - 0.5);
});

ok('into the barrier at 30° and 40 m/s the car goes on along it at 5 to 12 m/s, with its event and its turbo gone', () => {
  const g = rolling(straight(), 40, { th: Math.PI / 2 + 30 * DEG }), seen = [];
  g.boost = 1; g.boostLevel = 1;
  for (let i = 0; i < 240 && !g.touches; i++) steps(g, { ...GO, steer: 0 }, 1, seen);
  assert.equal(g.touches, 1);
  const hit = seen.find(e => e.type === 'crash' || e.type === 'scrape');
  assert.equal(hit.type, 'crash', 'a hard hit: 20 m/s into it'); assert.equal(hit.side, 1);
  // (8 to 20 until a tester, 2026-12-01: «cuando uno choca… no sé si baja la velocidad lo suficiente»)
  assert.ok(g.car.v >= 5 && g.car.v <= 12, `${g.car.v.toFixed(1)} m/s after it`);
  assert.ok(Math.abs(g.car.th - (Math.PI / 2 - T.wallOut)) < 1e-9, 'leaving the barrier at wallOut');
  assert.ok(g.boost === 0 && g.car.stun > 0);
  assert.ok(Math.abs(g.side) <= E.ROAD_WIDTH / 2 + T.kerb - E.CAR_WIDTH / 2 + 1e-9, 'never past it');
});

ok('a graze costs little; a harder hit costs more; a drift into the barrier loses its charge', () => {
  // (a car a hand's width from the left-hand barrier, turned `deg` toward it)
  const half = E.ROAD_WIDTH / 2 + T.kerb - E.CAR_WIDTH / 2;
  const after = deg => { const g = rolling(straight(), 40, { x: -(half - 0.02), y: 100, th: Math.PI / 2 + deg * DEG }); g.idx = 50; steps(g, E.IDLE, 6); return g; };
  const graze = after(1), light = after(6), hard = after(25);
  assert.equal(graze.touches, 0, 'under wallFrom it is no hit: no event, no stun');
  assert.ok(graze.car.v > light.car.v && light.car.v > hard.car.v, `${graze.car.v.toFixed(1)} > ${light.car.v.toFixed(1)} > ${hard.car.v.toFixed(1)}`);
  const d = rolling(straight(), 40, { th: Math.PI / 2 + 12 * DEG }), seen = [];
  d.car.drifting = 1; d.drift = 1.2; d.driftLevel = 2;
  for (let i = 0; i < 300 && !d.touches; i++) steps(d, { steer: -0.5, go: true, brake: 0, drift: false }, 1, seen);
  assert.ok(d.touches === 1 && !d.car.drifting && d.driftLevel === 0 && seen.some(e => e.type === 'lost') && !seen.some(e => e.type === 'turbo'));
});

ok('held against the barrier the car keeps going: 10 s of full lock into it and it has made more than 100 m, with no rescue', () => {
  const g = rolling(straight(), 30);
  steps(g, { steer: 1, go: true, brake: 0, drift: false }, 120 * 10);
  // (150 m until a hit and the slide along the barrier cost more, 2026-12-01: slower, never stuck)
  assert.ok(g.progress > 100, `${g.progress.toFixed(0)} m`);
  assert.equal(g.rescues, 0);
  assert.equal(g.car.scraping, -1, 'sliding along the right-hand one');
});

ok('full lock held from the line never turns the car round: at most offMost off the road, it meets the barrier at a slant and goes on along it', () => {
  const g = E.newGame({ track: straight() });
  let worst = 0;
  for (let i = 0; i < 120 * 8; i++) { steps(g, { steer: 1, go: true, brake: 0, drift: false }, 1); worst = Math.max(worst, Math.abs(g.car.th - Math.PI / 2)); }
  assert.ok(worst <= T.offMost * DEG + 1e-9, `${(worst / DEG).toFixed(0)}° off the road`);
  // (100 m until a hit costs more, 2026-12-01: held into the barrier it crawls, and is never stuck)
  assert.ok(g.progress > 50 && g.rescues === 0, `${g.progress.toFixed(0)} m in 8 s, ${g.rescues} rescues`);
  // (and the first meeting with the barrier does not stop it: a scrape, not a hard hit)
  const first = E.newGame({ track: straight() }), seen = [];
  for (let i = 0; i < 120 * 4 && !first.touches; i++) steps(first, { steer: 1, go: true, brake: 0, drift: false }, 1, seen);
  assert.ok(first.touches === 1 && seen.some(e => e.type === 'scrape') && first.car.v > 4, `a ${seen.find(e => e.type === 'scrape' || e.type === 'crash')?.type}, ${first.car.v.toFixed(1)} m/s after it`);
});

ok('the rescue, a safety net: a car that cannot move with the throttle down for 2 s is put back on the centreline, rolling', () => {
  const g = rolling(straight(), 0, { x: 3, y: 200 }), seen = [], accel = T.accel;
  g.idx = 100;
  T.accel = 0;   // (nothing in the game holds a car so: an engine that does not pull stands for it)
  try {
    let k = 0; while (!g.rescues && k++ < 120 * 5) steps(g, GO, 1, seen);
    assert.ok(Math.abs(k / 120 - T.rescueAfter) < 0.05, `after ${(k / 120).toFixed(2)} s`);
    assert.deepEqual(seen.filter(e => e.type === 'rescue').length, 1);
    assert.ok(Math.abs(g.car.th - Math.PI / 2) < 1e-9 && g.car.v === T.rescueSpeed && g.side === 0 && Math.abs(g.car.x) < 1e-9);
  } finally { T.accel = accel; }
  // (a car that is only standing, with no finger down, is left alone)
  const still = rolling(straight(), 0); steps(still, E.IDLE, 120 * 5);
  assert.equal(still.rescues, 0);
});

/* ---------------- The air ---------------- */

ok('a ramp throws the car up; it steers a little in the air, lands where it lands, and a drift ends as it leaves the ground', () => {
  const track = straight();
  track.ramps = [{ x: 0, y: 200, h: Math.PI / 2, s: 200, half: E.ROAD_WIDTH / 2 + T.kerb, len: 5 }];
  const g = E.newGame({ track }), seen = [];
  let top = 0, th = null;
  for (let i = 0; i < 120 * 12; i++) { steps(g, g.car.air ? { ...GO, steer: 1 } : GO, 1, seen); top = Math.max(top, g.car.z); if (g.car.air) th = g.car.th; }
  assert.ok(seen.some(e => e.type === 'jump') && seen.some(e => e.type === 'land'));
  assert.ok(top > 1, `it flew ${top.toFixed(2)} m high`);
  assert.equal(g.car.z, 0);
  assert.ok(th < Math.PI / 2 - 0.02 && th > Math.PI / 2 - 0.5, `it turned ${(Math.PI / 2 - th).toFixed(2)} rad in the air: a little`);
});

/* ---------------- Lines, laps, memory ---------------- */

ok('laps: a circuit raced twice crosses its lines each lap, times each lap, and only the last finish ends it', () => {
  const def = TRACKS[ROTATION[0]], t = E.buildTrack(def), lines = t.gates.length;
  assert.equal(t.laps, 2);
  const g = E.newGame({ track: t }), seen = [];
  while (g.mode !== 'done' && g.t < 400000) steps(g, E.autopilot, 1, seen);
  assert.equal(g.mode, 'done');
  assert.deepEqual(seen.filter(e => e.type === 'lap').map(e => e.lap), [0, 1]);
  assert.equal(seen.filter(e => e.type === 'gate').length, 2 * lines, 'every line, every lap');
  assert.equal(seen.filter(e => e.type === 'finish').length, 1);
  assert.equal(g.splits.length, 2 * lines);
  assert.equal(g.lapTimes.reduce((a, b) => a + b, 0), Math.round(g.t), 'the laps add up to the clock');
  // A flying lap is quicker than the first, from a standing start
  assert.ok(g.lapTimes[1] < g.lapTimes[0]);
  assert.equal(E.bestLap(g), Math.min(...g.lapTimes));
  // A stage that is not a circuit is raced once
  assert.equal(E.buildTrack({ ...TRACKS.test, laps: 3 }).laps, 1);
});

ok('lines: a pass gives a split, from anywhere between the barriers; the finish stops the clock; none counts backwards', () => {
  const g = E.newGame({ track: test() }), seen = [];
  // Hard against the left-hand barrier the whole way: every line still counts
  while (g.mode !== 'done' && g.t < 120000) steps(g, x => ({ ...E.autopilot(x), steer: x.side < E.ROAD_WIDTH / 2 ? -0.3 : 0 }), 1, seen);
  assert.equal(seen.filter(e => e.type === 'gate').length, 3);
  assert.equal(seen.at(-1).type, 'finish');
  const t = g.t; steps(g, GO, 120);
  assert.equal(g.t, t); assert.equal(E.total(g), Math.round(t));
  const tr = test(), line = tr.gates[0], b = E.newGame({ track: tr });
  b.mode = 'play'; b.idx = line.i;
  Object.assign(b.car, { x: line.x + Math.cos(line.h) * 3, y: line.y + Math.sin(line.h) * 3, th: line.h + Math.PI, v: 10 });
  steps(b, E.IDLE, 60);
  assert.equal(b.gate, 0); assert.equal(b.splits.length, 0);
});

ok('the autopilot races the test stage, every weekly circuit in 68 to 84 s and mercer once, each at its par, with no rescue and no hard hit', () => {
  const g = drive(test());
  assert.equal(g.mode, 'done'); assert.equal(g.splits.length, 3);
  assert.ok(g.t > 6000 && g.t < 14000, `test ${g.t}`);
  for (const id of STAGES) {
    const t = E.buildTrack(TRACKS[id]), r = E.newGame({ track: t }), seen = [];
    while (r.mode !== 'done' && r.t < 400000) steps(r, E.autopilot, 1, seen);
    assert.equal(r.mode, 'done', id); assert.equal(r.rescues, 0, id); assert.ok(!seen.some(e => e.type === 'crash'), `${id}: a hard hit`);
    assert.equal(r.splits.length, TRACKS[id].gates * (TRACKS[id].laps || 1), id);
    if (id !== 'mercer') assert.ok(r.t >= 78000 && r.t <= 108000, `${id} ${r.t}`);
    assert.ok(Math.abs(r.t - TRACKS[id].par) < TRACKS[id].par * 0.02, `${id}: raced in ${r.t} against its par ${TRACKS[id].par}`);
  }
});

ok('determinism: the same stage and inputs give the same state', () => {
  assert.deepEqual(E.snapshot(drive(first())), E.snapshot(drive(first())));
});

ok('the caller: one 1-second frame (clamped to 0.1 s ten times) and 120 steps end alike', () => {
  const a = E.newGame({ track: test() }), b = E.newGame({ track: test() });
  let acc = 0;
  for (let i = 0; i < 10; i++) acc = E.run(a, E.autopilot, 0.1, acc);
  for (let i = 0; i < 120; i++) E.run(b, E.autopilot, E.STEP);
  assert.deepEqual(E.snapshot(a), E.snapshot(b));
  // A hiccup is clamped: one 5-second frame runs 0.1 s
  const c = E.newGame({ track: test() });
  E.run(c, GO, 5);
  assert.ok(Math.abs(c.t - 100) < 9);
});

ok('snapshot then restore continues to the same result as a run never stopped; a run an older engine saved is not restored', () => {
  const a = E.newGame({ track: first() });
  steps(a, E.autopilot, 120 * 20);
  const saved = JSON.stringify(E.snapshot(a));
  const b = E.restore(JSON.parse(saved), first());
  for (const g of [a, b]) while (g.mode !== 'done') steps(g, E.autopilot, 1);
  assert.deepEqual(E.snapshot(a), E.snapshot(b));
  assert.equal(E.restore({ ...JSON.parse(saved), v: 1 }, first()), null);
  assert.equal(E.restore({ t: 5000, car: {} }, first()), null);
});

ok('no input for a whole run never throws, and the run waits', () => {
  const g = E.newGame({ track: first() });
  steps(g, undefined, 120 * 30); steps(g, null, 120);
  assert.equal(g.mode, 'ready'); assert.equal(g.t, 0);
});

ok('the clock reads m:ss.mmm', () => {
  assert.equal(E.clock(0), '0:00.00');
  assert.equal(E.clock(73592), '1:13.59');
  assert.equal(E.clock(600000 + 5007), '10:05.01');
  assert.equal(E.clock(59996), '1:00.00');
});

ok('the engine never reads a clock, a random number or the page', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('./engine.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  for (const word of ['Math.random', 'performance', 'Date', 'document', 'window', 'canvas']) assert.ok(!src.includes(word), word);
});

/* ---------------- The controls' arithmetic (input.js) ---------------- */

ok('the thumb: sideways it steers through its curve, down it brakes from BRAKE_FROM to BRAKE_FULL, up it does nothing', () => {
  assert.equal(steerOf(0), 0); assert.equal(steerOf(1), 1); assert.equal(steerOf(-3), -1);
  assert.ok(Math.abs(steerOf(0.5) - 0.3125) < 1e-9, 'half its travel turns under a third');
  assert.equal(brakeOf(-1), 0); assert.equal(brakeOf(BRAKE_FROM), 0); assert.equal(brakeOf(BRAKE_FULL), 1); assert.equal(brakeOf(2), 1);
  assert.ok(Math.abs(brakeOf((BRAKE_FROM + BRAKE_FULL) / 2) - 0.5) < 1e-9);
});

ok('the centre follows a thumb gone past its travel, so the way back answers at once', () => {
  assert.equal(follow(100, 150, 70), 100, 'inside its travel the centre stays');
  assert.equal(follow(100, 200, 70), 130); assert.equal(follow(100, 0, 70), 70);
  // 30 px back from 100 px out is already less than full lock
  const x0 = follow(100, 200, 70);
  assert.ok(steerOf((170 - x0) / 70) < 1);
});

/* ---------------- The rally turn (2026-12-01): both ways round, hairpins, bridges, fords, special stages ---------------- */

ok('half the circuits of each pool run clockwise, and most laps have a hairpin every driver brakes for', () => {
  for (const pool of [CIRCUITS]) {
    const turn = c => c.pieces.reduce((t, [k, , d]) => t + (k === 'L' ? d : k === 'R' ? -d : 0), 0);
    assert.equal(pool.filter(c => turn(c) === -360).length, pool.length / 2);
    assert.equal(pool.filter(c => turn(c) === 360).length, pool.length / 2);
    assert.ok(pool.filter(c => c.pieces.some(p => p[1] === 26 && p[2] >= 165)).length >= pool.length * 0.6);
  }
  // Flat out into a 26 m hairpin the autopilot brakes: a drift holds about 26 m/s round it
  const t = E.buildTrack({ id: 'hair', gates: 1, relief: false, pieces: [['S', 300], ['L', 26, 180], ['S', 200]] });
  const g = rolling(t, 44), seen = [];
  let braked = false, slowest = 99;
  for (let i = 0; i < 120 * 14 && g.progress < 300 + 26 * Math.PI; i++) { const inp = E.autopilot(g); braked ||= inp.brake > 0; E.step(g, inp); seen.push(...g.events); g.events.length = 0; if (g.progress > 300) slowest = Math.min(slowest, g.car.v); }
  assert.ok(braked && slowest < 32 && slowest > 15, `${slowest}`);
  assert.ok(!seen.some(e => e.type === 'crash'), 'round it with no hard hit');
});

ok('a bridge: the road eases to 8 m and back, and the barrier stands where the narrow road ends', () => {
  const t = E.buildTrack({ id: 'bridge', gates: 1, relief: false, pieces: [['S', 600]], narrow: [{ s: 300, len: 40 }] });
  const at = s => t.pts.find(p => p.s >= s);
  assert.equal(at(100).w, 12); assert.equal(at(300).w, E.NARROW); assert.equal(at(500).w, 12);
  assert.ok(at(275).w > E.NARROW && at(275).w < 12 && at(325).w > E.NARROW, 'easing in and out');
  for (let i = 1; i < t.pts.length; i++) assert.ok(Math.abs(t.pts[i].w - t.pts[i - 1].w) < 0.8, 'no step in the width');
  // The barriers' lines follow it
  const i = t.pts.indexOf(at(300)), w = t.walls.left[i];
  assert.ok(Math.abs(Math.hypot(w.x - t.pts[i].x, w.y - t.pts[i].y) - (E.NARROW / 2 + T.kerb)) < 1e-6);
  // A car 5 m left of the centre fits the road before the bridge and meets the barrier on it
  const g = rolling(t, 30), seen = [];
  g.car.y = 200; g.car.x = -4.9; g.car.px = g.car.x; g.car.py = g.car.y; g.idx = 100;
  steps(g, GO, 120 * 5, seen);
  assert.ok(seen.some(e => e.type === 'scrape' || e.type === 'crash'), 'it meets the barrier as the road narrows');
  assert.ok(Math.abs(g.side) <= 12 / 2 + T.kerb && g.progress > 330, 'and goes on');
});

ok('a ford is a small humped bridge, dry (the owner, 2026-12-03): nothing slows or splashes, and at the top speed, even over a hill, the car keeps to the ground', () => {
  const t = E.buildTrack({ id: 'ford', gates: 1, pieces: [['S', 900]], fords: [{ s: 450 }] });
  assert.equal(t.fords.length, 1); assert.equal(t.fords[0].to - t.fords[0].from, E.FORD_LEN);
  assert.ok(E.inFord(t, 450) && !E.inFord(t, 430) && !E.inFord(t, 470));
  const hump = t.relief.find(f => f.kind === 'hump');
  assert.ok(hump && Math.abs(hump.from + hump.len / 2 - 450) < 0.2 && hump.a === HUMP && hump.len === HUMP_LEN, 'a hump centred on the ford');
  // (its top HUMP m over the road the hills make there)
  const rise = heightAt(t, 450) - heightAt({ ...t, relief: t.relief.filter(f => f.kind !== 'hump') }, 450);
  assert.ok(Math.abs(rise - HUMP) < 0.1, `the road rises ${rise.toFixed(2)} m over it`);
  // (its sharpest downward bend, a hill's under it, under what a car at the top speed leaves the ground over)
  assert.ok(HUMP * 2 * Math.PI ** 2 / HUMP_LEN ** 2 + 0.0014 < T.gravity / T.top ** 2, 'never a jump at the top speed');
  const seen = [], g = rolling(t, T.top);
  g.car.y = 400; g.car.py = 400; g.idx = 200;
  steps(g, GO, 120 * 2, seen);
  assert.ok(g.progress > 480, 'over it');
  assert.equal(seen.filter(e => e.type === 'splash' || e.type === 'jump').length, 0, 'no splash, no jump');
  assert.ok(g.car.v > T.top - 1.5, `not slowed: ${g.car.v.toFixed(1)} m/s`);
  assert.ok(!('fordDrag' in T) && !('wet' in g.car), 'no water left in the engine');
});

ok('nothing to pick up stands in a ford or on a bridge, and no jump lands in one', () => {
  for (const t of all()) {
    const near = (s, list, d) => list.some(([a, b]) => s > a - d && s < b + d);
    const wet = t.fords.map(f => [f.from, f.to]), tight = t.narrow.map(n => [n.s - n.len / 2, n.s + n.len / 2]);
    for (const pk of t.pickups) assert.ok(!near(pk.s, wet, 30) && !near(pk.s, tight, 30), `${t.id}: a ${pk.kind} at ${pk.s.toFixed(0)} m`);
    for (const f of t.relief.filter(f => f.kind === 'crest' || f.kind === 'whoops')) assert.ok(!near(f.from, wet, 0) && !near(f.from + f.len + 60, wet, 0) && !near(f.from + f.len + 60, tight, 0), `${t.id}: a ${f.kind} at ${f.from} m`);
    for (const r of t.ramps) assert.ok(!near(r.s + 60, wet, 0) && !near(r.s + 60, tight, 0), `${t.id}: its ramp`);
  }
});

ok('a special stage: a road from A to B raced once, with boost pads on its straights, its finish 100 m before its end, where the car stops', () => {
  assert.equal(SPECIAL_IDS.length, 3);
  for (const id of SPECIAL_IDS) {
    const t = E.buildTrack(TRACKS[id]);
    assert.ok(!t.loop && t.laps === 1 && t.length >= 4150 && t.length <= 4550, `${id}: ${t.length.toFixed(0)} m`);
    assert.ok(Math.abs(t.length - t.gates.at(-1).s - 100) < 4, `${id}: the finish 100 m before the end`);
    assert.ok(t.pickups.length >= 2, `${id}: its pads`);
    assert.ok(t.pickups.every(p => p.s >= 100 && p.s < t.gates.at(-1).s - 100), `${id}: a pad on the start, or pushing over the finish`);
    for (let i = 0; i < t.pts.length; i += 2) for (let j = i + 2; j < t.pts.length; j += 2) {
      if (t.pts[j].s - t.pts[i].s > 80) assert.ok(Math.hypot(t.pts[i].x - t.pts[j].x, t.pts[i].y - t.pts[j].y) >= 45, `${id} comes near itself`);
    }
    const g = E.newGame({ track: t }), seen = [];
    for (let i = 0; i < 120 * 120 && g.mode !== 'done'; i++) { E.step(g, E.autopilot(g)); seen.push(...g.events); g.events.length = 0; }
    assert.equal(g.mode, 'done', `${id}: the autopilot finishes`);
    assert.ok(!g.rescues && !seen.some(e => e.type === 'crash') && g.lapTimes.length === 1);
    steps(g, undefined, 120 * 8);
    assert.ok(g.car.v < 0.5 && g.progress < t.length - 4, `${id}: stopped on its road, ${(t.length - g.progress).toFixed(0)} m before its end`);
  }
  // The test's three lines stay bare: too short to drive for anything
  assert.equal(test().pickups.length, 0);
});

console.log(`\n${n} tests, all green`);
