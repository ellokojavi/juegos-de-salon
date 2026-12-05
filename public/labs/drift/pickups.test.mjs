/**
 * Drift: the boost pads on the road (pickups.js): where they lie (never pushing into a bend), the turbo
 * they fire, the race clock untouched (engine.js `raceTime`), their look, and the streak of turbos.
 *   node public/labs/drift/pickups.test.mjs
 */
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { TRACKS, ROTATION, STAGES, SPECIAL_IDS, VENUE_IDS } from './tracks.js';
import { BOOST, PAD, PAD_HALF, offOn, ARCH_HALF, ARCH_OFF, R, need, straightAhead, bendAfter, padLook, PAD_COLOURS, SLIDE_MS, needAt, roomAhead, exits, exitPace, EXIT_BOOST, EXIT_REACH } from './pickups.js';
import { driver, LEVELS } from './pacer.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const gap = (L, a, b) => { const d = Math.abs(b - a) % L; return Math.min(d, L - d); };
const COURSES = [...ROTATION, ...SPECIAL_IDS, 'mercer', ...VENUE_IDS];

ok('every course has pads, each where the road ahead stays nearly straight for its push and a margin to brake, clear of the lines, the ramps and each other', () => {
  for (const id of COURSES) {
    const t = E.buildTrack(TRACKS[id]), ahead = straightAhead(t);
    assert.ok(t.pickups.length >= 1, `${id}: no pad`);
    assert.ok(t.pickups.filter(p => p.kind === 'arch').length <= 1 && t.pickups.filter(p => p.kind === 'long').length <= 1, id);
    for (const p of t.pickups) {
      // (the owner: «un empujón que da hacia una curva y que genera un choque no sirve de nada»)
      // (an exit pad: the room to the next bend the pushed car cannot take flat, from the exit's speed; more before a hairpin)
      const room = p.exit ? roomAhead(t, p.i) : ahead[p.i], want = needAt(t, p.i, p.kind, p.exit);
      assert.ok(room >= want && want >= need(p.kind, p.exit ? exitPace(p.exit) : 56, p.exit ? EXIT_BOOST : BOOST[p.kind]), `${id}: a ${p.kind} pad with ${room.toFixed(0)} m of room, it needs ${want}`);
      assert.ok(t.gates.every(g => gap(t.length, g.s, p.s) >= 15), `${id}: a ${p.kind} on a line`);
      assert.ok(t.ramps.every(r => gap(t.length, r.s, p.s) >= 45 && !((((p.s - r.s) % t.length) + t.length) % t.length < 120)), `${id}: a ${p.kind} by a ramp, or where the car flies off it`);
      assert.ok(t.pickups.every(o => o === p || gap(t.length, o.s, p.s) >= 40), `${id}: two pads too close`);
      assert.ok(Math.abs(p.side) + (p.kind === 'arch' ? ARCH_HALF : 1.6) <= t.pts[p.i].w / 2, `${id}: a ${p.kind} off the road`);
      assert.equal(p.len, PAD[p.kind]);
    }
    // The short pads 3.5 m off the centre; the arch over part of the road, on the inside of the bend that follows
    // (less where the road is narrower: the island's and the woods')
    assert.ok(t.pickups.filter(p => p.kind === 'short').every(p => Math.abs(p.side) === offOn(t.pts[p.i].w, 3.5, PAD_HALF)), id);
    // An exit pad on the outside of the bend it follows; a short pad on a straight on the outside of the bend ahead
    for (const p of t.pickups.filter(p => p.kind === 'short')) {
      if (p.exit) { const e = exits(t).filter(e => t.pts[p.i].s - t.pts[e.i].s >= 0 && t.pts[p.i].s - t.pts[e.i].s < EXIT_REACH).sort((a, b) => t.pts[b.i].s - t.pts[a.i].s)[0]; assert.ok(e && Math.sign(p.side) === -e.turn, `${id}: an exit pad on the outside`); }
      else assert.equal(Math.sign(p.side), -(Math.sign(t.pts[bendAfter(t, p.i)].k) || Math.sign(p.side)), `${id}: a short pad on the outside of the bend ahead`);
    }
    const arch = t.pickups.find(p => p.kind === 'arch');
    if (arch) {
      assert.equal(Math.abs(arch.side), offOn(t.pts[arch.i].w, ARCH_OFF, ARCH_HALF), id);
      assert.equal(Math.sign(arch.side), Math.sign(t.pts[bendAfter(t, arch.i)].k) || 1, `${id}: the arch on the inside of the bend ahead`);
    }
  }
  assert.deepEqual(E.buildTrack(TRACKS.test).pickups, []);
  // (a long push needs more road than a short one)
  assert.ok(need('long') > need('short') && BOOST.long > BOOST.short);
});

ok('the expert, who takes every pad, never meets the barrier in the push and the margin after one', () => {
  for (const id of COURSES) {
    const t = E.buildTrack(TRACKS[id]), drive = driver(LEVELS.expert, { seed: 'h' }), g = E.newGame({ track: t });
    let from = null, took = 0;
    for (let i = 0; i < 120 * 300 && g.mode !== 'done'; i++) {
      const before = g.touches;
      E.step(g, drive(g));
      const at = g.progress + (g.lap || 0) * t.length;
      for (const e of g.events) if (e.type === 'pickup') { took++; from = { at, kind: e.kind }; }
      g.events.length = 0;
      if (g.touches > before && from) assert.ok(at - from.at > need(from.kind), `${id}: the barrier ${(at - from.at).toFixed(0)} m after a ${from.kind} pad`);
    }
    assert.equal(g.mode, 'done', id);
    assert.ok(took >= t.pickups.length, `${id}: the expert took ${took} of ${t.pickups.length} a lap`);
  }
});

ok('the same pads for everyone: built twice, the same places', () => {
  for (const id of STAGES) assert.deepEqual(E.buildTrack(TRACKS[id]).pickups, E.buildTrack(TRACKS[id]).pickups);
});

/** A car put just short of a pad, on its line or `off` m beside it, rolling at 30 m/s over it. */
function through(kind, off = 0) {
  const id = COURSES.find(c => E.buildTrack(TRACKS[c]).pickups.some(p => p.kind === kind));
  const t = E.buildTrack(TRACKS[id]), k = t.pickups.findIndex(p => p.kind === kind), pk = t.pickups[k];
  const g = E.newGame({ track: t });
  g.mode = 'play'; g.t = 20000; g.idx = Math.max(0, pk.i - 3);
  const c = Math.cos(pk.h), s = Math.sin(pk.h), x = pk.x - c * 3 - s * off, y = pk.y - s * 3 + c * off;
  Object.assign(g.car, { x, y, px: x, py: y, th: pk.h, h: pk.h, v: 30, vx: c * 30, vy: s * 30 });
  const seen = [];
  for (let i = 0; i < 40; i++) { E.step(g, { steer: 0, go: true, brake: 0, drift: false }); seen.push(...g.events); g.events.length = 0; }
  return { g, seen, k };
}

ok('a pad driven over fires the turbo for its seconds, once a lap, and takes nothing off the race clock; one passed beside is left', () => {
  for (const kind of ['short', 'long', 'arch']) {
    const { g, seen, k } = through(kind);
    assert.deepEqual(seen.filter(e => e.type === 'pickup'), [{ type: 'pickup', kind, k }], kind);
    const sec = g.track.pickups[k].exit ? EXIT_BOOST : BOOST[kind];
    assert.ok(g.boost > sec - 0.4 && g.boost <= sec, `${kind}: ${g.boost}`);
    assert.equal(g.streak, 1, `${kind}: a link of the streak`);
    assert.equal(g.boostLevel, kind === 'short' ? 1 : 3);
    assert.equal(E.raceTime(g), g.t, 'the race clock is the clock');
    assert.equal(g.taken[k], g.lap);
  }
  assert.equal(through('short', R + 0.4).g.boost, 0, 'beside it, out of reach');
  assert.ok(through('short', R - 0.3).g.boost > 0, 'just within reach');
  // The arch: only for a car under it (the owner: «para que un usuario que no pase por él no tenga el beneficio»)
  for (const off of [ARCH_HALF + 0.4, -(ARCH_HALF + 0.4)]) assert.equal(through('arch', off).g.boost, 0, `${off} m off its middle`);
  assert.ok(2 * ARCH_HALF < E.ROAD_WIDTH / 2);
});

ok('a pad’s look: dark with a coloured edge, its chevrons sliding up the road, cyan to magenta on a long one, none in a bend’s colours', () => {
  const s0 = padLook('short', 0), l0 = padLook('long', 0), l1 = padLook('long', SLIDE_MS / 6);
  assert.equal(s0.chevrons.length, 1);
  assert.equal(l0.chevrons.length, 3);
  // (they move forward, +x, with the clock, and stay on the pad)
  assert.ok(l1.chevrons.every((c, i) => c.x > l0.chevrons[i].x || c.x < l0.chevrons[i].x - 2), 'forward, or round to the back');
  for (const L of [s0, l0, l1, padLook('arch', 300)]) for (const c of L.chevrons) assert.ok(c.x >= L.x0 && c.x + 1.4 <= L.x0 + L.len + 0.01);
  // A still pad (less motion) is drawn the same every time
  assert.deepEqual(padLook('long', 0), padLook('long', 0));
  assert.ok(!PAD_COLOURS.glow.some(c => ['#b8f000', '#ffd23f', '#ff8a1f', '#ff3b30'].includes(c.toLowerCase())));
  // The arch's pad lies before it and ends under it
  const a = padLook('arch', 0);
  assert.ok(Math.abs(a.x0 + a.len) < 1e-9);
});

ok('the autopilot’s race: the splits and the laps on the race clock, adding up to the time that counts', () => {
  const t = E.buildTrack(TRACKS[ROTATION[0]]), g = E.newGame({ track: t });
  while (g.mode !== 'done' && g.t < 200000) { E.step(g, E.autopilot(g)); g.events.length = 0; }
  assert.equal(g.lapTimes.reduce((a, b) => a + b, 0), E.total(g));
  assert.ok(g.splits.at(-1) === E.total(g));
});

ok('a pad tops up the turbo that burns (up to PAD_CAP) and links the streak: a pad on a drift\u2019s turbo pays', () => {
  const { g } = through('long');
  assert.ok(g.boost > 0);
  const { g: h, k } = (() => { const id = COURSES.find(c => E.buildTrack(TRACKS[c]).pickups.some(p => p.kind === 'long'));
    const t = E.buildTrack(TRACKS[id]); return { g: E.newGame({ track: t }), k: 0 }; })();
  void k;
  h.boost = 1.2; h.streak = 2; h.boostLevel = 3;
  // (fire a pad by hand, as collect does)
  const before = h.boost;
  E.padTurbo(h, BOOST.short);
  assert.ok(h.boost > before + BOOST.short - 1e-9 && h.boost <= E.PAD_CAP, `added: ${h.boost}`);
  assert.equal(h.streak, 3);
  h.boost = 2.8; E.padTurbo(h, BOOST.long);
  assert.equal(h.boost, E.PAD_CAP, 'capped');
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

console.log(`\n${n} tests, all green`);
