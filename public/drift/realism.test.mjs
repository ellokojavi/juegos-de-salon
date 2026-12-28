// Drift's realistic light (realism.js): its quality steps down on a slow phone and never comes back up, the hour
// and the weather give it its light, and the asphalt's mark is told apart from everything else in the world.
// Run: node public/drift/realism.test.mjs
import assert from 'node:assert/strict';
import { TIERS, PACE, pacer, rushOf, lightOf, ROAD_MARK, realFs, KINDS, SKY_FS, dots, DOTS, SHADE, shadeFrom, shadeView, suspension, SPRING, fanMoves, LOOK_FAR, CLAP_FAR } from './realism.js';
import { Mesh } from './gl3d.js';
import { personMesh, addProp } from './props3d.js';
import { HOUR_IDS } from './daylight.js';
import { buildTrack } from './engine.js';
import { TRACKS } from './tracks.js';
import { settingOf, SETTINGS } from './scenery.js';
import { buildWorld } from './scene3d.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓ ' + name); };
const run = (p, ms, frames) => { for (let i = 0; i < frames; i++) p.frame(ms); return p.tier; };
const top = TIERS.length - 1, once = PACE.settle + PACE.window;

ok('a phone that keeps up stays at the best level; a slow one steps down one level at a time, to the plainest', () => {
  assert.equal(run(pacer(), 16.7, 5000), top);
  assert.equal(run(pacer(), 8.3, 5000), top);
  const p = pacer();
  assert.equal(run(p, 40, once), top - 1);
  assert.equal(run(p, 40, once - 1), top - 1, 'the new level gets its own time to settle');
  assert.equal(run(pacer(), 22, once), top - 1, '45 frames a second is a stutter (the owner on a phone, 2026-12-27)');
  const q = pacer(); for (let i = 0; i < once; i++) q.frame(i % 6 ? 14 : 34);
  assert.equal(q.tier, top - 1, 'one late frame in six, though the average is fine');
  assert.equal(run(p, 40, 5000), 0);
});

ok('it never goes back up, a pause is not a slow frame, and a fixed level holds', () => {
  const p = pacer(); run(p, 40, once);
  assert.equal(run(p, 8, 5000), top - 1);
  assert.equal(run(pacer(), PACE.hole + 1, 5000), top);
  assert.equal(run(pacer(1, { fixed: true }), 100, 5000), 1);
  const f = pacer(); run(f, 20, 300);
  assert.equal(f.fps, 50, 'the reading for a tester');
});

ok('only the best level runs the post pass', () => {
  TIERS.forEach((t, i) => assert.equal(t.bloom > 0 || t.blur > 0, i === top, `level ${i}`));
});

ok('the edges run only in a turbo down a straight: never in a drift, a bend, a slow car or with reduced motion', () => {
  const go = { boost: 1, speed: 52, drifting: false, ahead: 0.5 };
  assert.equal(rushOf(go), 1);
  for (const no of [{ boost: 0 }, { drifting: true }, { speed: 20 }, { still: true }, { ahead: 0.25 }, { ahead: 0.75 }, { ahead: 9 }, { ahead: -3 }]) assert.equal(rushOf({ ...go, ...no }), 0, JSON.stringify(no));
  assert.ok(rushOf({ ...go, ahead: 0.6 }) < 1 && rushOf({ ...go, ahead: 0.6 }) > 0, 'a gentle bend fades it');
});

ok('shadows fall away from the sun, never so long they cover the road, and their picture holds what stands round its middle', () => {
  for (const s of [[0.25, -0.3, 0.92], [-0.88, -0.18, 0.2], [0.85, -0.2, 0.02]]) {
    const d = shadeFrom(s), flat = Math.hypot(d[0], d[1]);
    assert.ok(Math.abs(Math.hypot(...d) - 1) < 1e-9 && d[2] / flat >= SHADE.low - 1e-9 && d[0] * s[0] >= 0, `${s}`);
    const c = [512.3, -88.7, 14], m = shadeView(c, d, SHADE.reach, SHADE.depth, SHADE.size), at = p => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
    assert.ok(at(c).every(v => Math.abs(v) < 2 / SHADE.size), 'its middle, to a dot');
    const up = at([c[0] + d[0] * 10, c[1] + d[1] * 10, c[2] + d[2] * 10]);
    assert.ok(Math.abs(up[0]) < 0.01 && Math.abs(up[1]) < 0.01 && up[2] < 0, 'nearer the sun: the same dot, in front');
  }
});

ok('without the realistic light a mesh is as it was; with it, rounded normals are unit, and only what sways is longer', () => {
  const S = { trees: [['#123456', '#234567', '#345678']] }, it = { kind: 'tree', x: 5, y: 6, r: 2, v: 0 }, shadow = () => {};
  const plain = new Mesh(), live = new Mesh();
  addProp(plain, it, { S, shadow }); addProp(live, it, { S, shadow, fine: true });
  assert.deepEqual(plain.p, live.p, 'the same shape'); assert.ok(!plain.n && !plain.w && live.n.size && live.w.size && !live.round && !live.sway);
  const long = m => { const f = new Float32Array(m.vertices().data), out = []; for (let v = 0; v < m.p.length / 3; v++) out.push([Math.hypot(f[v * 7 + 3], f[v * 7 + 4], f[v * 7 + 5]), f[v * 7 + 2]]); return out; };
  assert.ok(long(plain).every(([l]) => Math.abs(l - 1) < 1e-5));
  assert.ok(long(live).every(([l, z]) => l > 1 - 1e-5 && l < 2.001 && (z > 0.01 || l < 1.001)), 'nothing sways at its foot');
  const box = personMesh(new Mesh(), 3, false), round = new Mesh(); round.round = 1; personMesh(round, 3, false);
  assert.ok(round.count > box.count && round.count < 700 && !round.part && long(box).every(([l]) => Math.abs(l - 1) < 1e-5));
  // (each vertex of a rounded person says its part: the body, the head, an arm; its head and arms are over its waist)
  assert.deepEqual([...new Set(long(round).map(([l]) => Math.round((l - 1) * 4)))].sort(), [0, 1, 2, 3]);
  assert.ok(long(round).every(([l, z]) => l < 1.1 || z > 0.7));
  const w = new Mesh().box(0, 0, 0, 1, 1, 1, 0, [1, 1, 1]).weld(38);
  assert.deepEqual([...new Float32Array(w.vertices().data)].slice(3, 6).map(Math.abs), [0, 0, 1], 'a square edge stays an edge');
});

ok('the car has weight: it dives braking, squats pushed, leans out of a bend, settles with one small swing, and a slow frame gives the same', () => {
  const after = (o, s = 1.5, fps = 60) => { const p = suspension(); for (let i = 0; i < s * fps; i++) p.step(1 / fps, o); return p; };
  assert.ok(after({ along: -25 }).pitch > 0.05 && after({ along: 20 }).pitch < -0.04, 'the nose goes down braking, up when pushed');
  assert.ok(after({ across: 20 }).roll > 0.05 && after({ across: -20 }).roll < -0.05, 'out of the bend, either way');
  assert.ok(Math.abs(after({ across: 500 }).roll) <= SPRING.rollMost + 1e-3 && Math.abs(after({ along: -500 }).pitch) <= SPRING.pitchMost + 1e-3, 'never further than its springs');
  const p = suspension(); let least = 1, most = 0;
  for (let i = 0; i < 60; i++) p.step(1 / 60, { across: 20 });
  for (let i = 0; i < 120; i++) { p.step(1 / 60, {}); least = Math.min(least, p.roll); most = Math.max(most, Math.abs(p.roll)); }
  assert.ok(least < -0.005 && least > -0.05 && Math.abs(p.roll) < 1e-3, `one small swing back, then still: ${least}`);
  assert.ok(Math.abs(after({ across: 20 }, 1.5, 12).roll - after({ across: 20 }).roll) < 2e-3, '12 frames a second or 60');
  const j = suspension(); j.step(1 / 60, { land: 6 }); let low = 0; for (let i = 0; i < 60; i++) { j.step(1 / 60, {}); low = Math.min(low, j.heave); }
  assert.ok(low < -0.02 && low >= -SPRING.heaveMost && Math.abs(j.heave) < 5e-3, `it sinks as it lands and comes back: ${low}`);
  assert.equal(after({ kerb: true, run: 3.3, still: true }).heave, 0, 'no rattle with reduced motion');
});

ok('each fan looks at the car as it comes, claps, waves to their own beat, and with reduced motion only looks', () => {
  const at = o => fanMoves({ to: 1, d: 30, now: 1234, ph: 2, ...o }), look = o => { const m = at(o); return m.turn + m.fan[0]; };
  assert.ok(Math.abs(look({}) - 1) < 1e-9 && Math.abs(look({ to: -1.2 }) + 1.2) < 1e-9, 'the eyes on the car');
  assert.ok(Math.abs(at({ to: 3 }).fan[0]) <= 1.16 && Math.abs(at({ to: 3 }).turn) <= 0.6, 'no neck turns right round');
  assert.ok(at({ d: LOOK_FAR + 1 }).turn === 0 && CLAP_FAR < LOOK_FAR);
  assert.notDeepEqual(at({ state: 'cheer' }).fan, at({ state: 'cheer', ph: 3 }).fan, 'two fans, two beats');
  for (let n = 0; n < 4000; n += 16) { const c = at({ state: 'clap', now: n }).fan[3]; assert.ok(c > -0.03 && c < 0.6, 'hands meet, and do not cross'); }
  assert.deepEqual(at({ still: true, state: 'cheer' }).fan.slice(2), [0, 0]); assert.equal(at({ still: true }).lean, 0);
});

ok('each hour has its light: no clouds in the dark, the lights glow from sunset to dawn, the weather veils the sun', () => {
  const sky = { top: [0.3, 0.5, 0.9], low: [0.8, 0.9, 1] };
  for (const hour of HOUR_IDS) {
    const l = lightOf({ hour, ...sky });
    assert.equal(l.clouds === null, hour === 'night', hour);
    assert.equal(l.dusk, ['night', 'sunset', 'dawn'].includes(hour), hour);
    assert.ok([...l.sun, ...(l.clouds || []).flat()].every(v => v >= 0 && v <= 1.1), hour);
  }
  assert.ok(lightOf({ hour: 'midday', dark: true, ...sky }).night, 'a night venue is dark at any hour');
  assert.ok(lightOf({ hour: 'midday', hide: 0.9, ...sky }).sun[0] < 0.5);
});

ok('the mark of the asphalt is a byte nothing else in the world has, and a paved road carries it', () => {
  const byte = Math.round(ROAD_MARK * 255);
  const alphas = (id, mark) => { const track = buildTrack(TRACKS[id]), seen = new Map(); for (const c of buildWorld(track, settingOf(track), mark).chunks) for (const col of c.mesh.c) for (const q of Array.isArray(col[0]) ? col : [col]) { const a = Math.round((q[3] ?? 1) * 255); seen.set(a, (seen.get(a) || 0) + 1); } return seen; };
  for (const id of ['c01', 'v02', 'v03', 'mercer']) {
    const plain = alphas(id, 1), marked = alphas(id, ROAD_MARK), paved = SETTINGS[settingOf(buildTrack(TRACKS[id]))]?.surface !== 'dirt';
    for (const a of plain.keys()) assert.ok(Math.abs(a - byte) > 3, `${id}: ${a} is read as asphalt`);
    assert.equal(marked.has(byte), paved, id);
  }
});

ok('its noise is read from a picture of dots, never worked out for each pixel, and each material has its own program', () => {
  const d = dots();
  assert.equal(d.length, DOTS * DOTS);
  const mean = d.reduce((x, y) => x + y, 0) / d.length;
  assert.ok(Math.abs(mean - 127.5) < 2 && new Set(d).size === 256, `the dots are even: ${mean}`);
  assert.deepEqual(d, dots(), 'the same on every phone');
  for (const fs of [...KINDS.map(realFs), SKY_FS]) assert.ok(fs.includes('texture2D(uDots') && !/\bhash\(/.test(fs) && !/\bsin\(/.test(fs));
  for (const k of KINDS) assert.ok(realFs(k).startsWith(`#define ${k.toUpperCase()}\n`));
});

console.log(`\n${n} checks: the realistic light holds.`);
