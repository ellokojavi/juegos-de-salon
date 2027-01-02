// Drift's people of the pits (pit-people.js): everybody has their job and their things, hands reach what they hold, the
// flag stays on its pole and flies, the crowd's body does not grow, and nobody drawn glows like a lamp.
// Run: node public/drift/pit-people.test.mjs
import assert from 'node:assert/strict';
import { body, folk, AT, JOINT, MOST } from '../assets/js/stage3d/people.js';
import { GEAR, TYRE, FLAG, SWING, REACH, FLAG_REACH, gear, staff, work, see, place, flagMesh, lineMesh, teamOf, PLATFORM, PAINTS, SUIT } from './pit-people.js';
import { Mesh } from '../assets/js/stage3d/gl3d.js';
import { buildTrack } from './engine.js';
import { TRACKS } from './tracks.js';
import { settingOf } from './scenery.js';
import { buildWorld } from './scene3d.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓ ' + name); };
const track = buildTrack(TRACKS.c01), garage = [], world = buildWorld(track, settingOf(track), 1, true, [], garage), old = buildWorld(track, settingOf(track), 1, true, []);
const people = () => staff(world.pit, garage, { ...world.marshal, z: 0 }, '#2f7bff'), of = (all, job) => all.filter(q => q.p.job === job);
const run = (p, seen, s = 3, fps = 60, each = () => {}) => { for (let t = 5; t < 5 + s; t += 1 / fps) each(work(p, { t, ...seen }, 1 / fps), t); return p; };

ok('the gear is added to the pits\' bodies only: the crowd\'s are the ones they were, every new point on a bone, of a unit normal', () => {
  for (const level of [0, 1, 2]) {
    const plain = body(level), full = body(level, gear), f = new Float32Array(full.data), u = new Uint8Array(full.data), parts = new Set();
    assert.ok(full.count > plain.count && full.count / 3 < [6000, 2200, 1500][level], `${level}: ${full.count / 3}`);
    assert.deepEqual([...new Uint8Array(plain.data).subarray(0, 2800)], [...u.subarray(0, 2800)]);
    for (let i = 0; i < full.points; i++) { const [bone, , , part] = u.subarray(i * 28 + 24, i * 28 + 28); parts.add(part); assert.ok(bone < 11 && Math.abs(Math.hypot(...f.subarray(i * 7 + 3, i * 7 + 6)) - 1) < 1e-3); }
    for (const [k, part] of Object.entries(GEAR)) assert.ok(parts.has(part), `${level}: ${k}`);
  }
});

ok('fourteen people, each with a job: five crew in the car\'s colour with what they held before, two who cheer, six in the garage, the marshal on the platform', () => {
  const all = people();
  assert.deepEqual(all.map(q => q.p.job), ['board', 'gun', 'tyre', 'ready', 'gun', 'cheer', 'cheer', 'bench', 'bench', 'hoist', 'screens', 'screens', 'timing', 'marshal']);
  assert.deepEqual(all.slice(0, 5).map(q => q.p.hold), [GEAR.board, GEAR.gun, GEAR.tyre, 0, GEAR.gun]);
  assert.ok(all.slice(0, 5).every(q => q.p.head === GEAR.helmet && q.p.top.map(Math.round).join() === '47,123,255'));
  assert.ok(all.at(-1).z === 1.8 && all.every(q => [q.x, q.y, q.z, q.h].every(Number.isFinite) && q.p.tall > 0.9 && q.p.tall < 1.1));
});

ok('the garage\'s people are listed or built, never both, and stand on its floor', () => {
  assert.equal(garage.length, 6);
  const count = w => w.chunks.reduce((s, c) => s + c.mesh.count, 0);
  assert.ok(count(old) > count(world) + 500 && old.garage === null);
  for (const g of garage) assert.ok(Math.abs(g.z - world.pit.crew[0].z) < 1, `${g.z} ${world.pit.crew[0].z}`);
});

ok('both hands are on the tyre, at its sides, still and while they bounce', () => {
  // (the tyre goes with the trunk, and so do the arms: measured with the trunk upright)
  for (const glad of [false, true]) for (const s of [1, -1]) {
    const p = run(of(people(), 'tyre')[0].p, { d: 12, glad }); p.now[AT.twist] = p.now[AT.lean] = p.now[AT.hip] = p.now[AT.knee] = p.now[AT.up] = 0;
    const [x, y, z] = place(p, [0.013, JOINT.shoulder[1] * 1.05 * s, 0.85], s).map(v => v / p.tall), r = Math.hypot(y, z - TYRE.z);
    assert.ok(Math.abs(x - TYRE.x) < TYRE.half + 0.03 && Math.abs(r - TYRE.r) < 0.05, `hand ${s} at ${[x, y, z].map(v => v.toFixed(2))}, ${r.toFixed(2)} from the hub`);
  }
});

ok('the lollipop stands up and the gun points at the car', () => {
  const up = (job, a, b, s) => { const p = run(of(people(), job)[0].p, { d: 40 }), A = place(p, a, s), B = place(p, b, s), d = B.map((v, i) => v - A[i]), l = Math.hypot(...d); return d.map(v => v / l); };
  assert.ok(up('board', [0, 0.19, 0.835], [0.8, 0.19, 0.835], 1)[2] > 0.95);
  assert.ok(up('gun', [0.07, -0.19, 0.9], [0.07, -0.19, 0.6], -1)[0] > 0.95);
});

ok('they work while the car is out, and are glad once it is in; with reduced motion they hold still', () => {
  for (const q of people()) {
    let top = 0; run(q.p, { d: 60 }, 3, 30, N => { top = Math.max(top, N[AT.up]); }); assert.equal(top, 0, `${q.p.job} leaps with nobody in`);
    const a = run(q.p, { d: 12, glad: true, flag: true }); assert.ok(a.joy > 0.6, `${q.p.job}: ${a.joy}`);
    const still = run(people().find(k => k.p.job === q.p.job).p, { d: 12, still: true, glad: true, flag: true }), b = [...still.now].map(v => v.toFixed(3)); run(still, { d: 12, still: true, glad: true, flag: true }, 1.3); assert.deepEqual([...still.now].map(v => v.toFixed(3)), b, q.p.job);
  }
  const crew = people().slice(0, 5), high = crew.map(q => { let up = 0; run(q.p, { d: 8, glad: true }, 5, 60, N => { up = Math.max(up, N[AT.up]); }); return up; });
  assert.ok(high.filter(v => v > 0.04).length >= 3, high.join());
});

ok('the flag is held up at rest and swung over the head from side to side, on its pole, its cloth its own size', () => {
  const q = of(people(), 'marshal')[0], at = z => place(q.p, [0.013, -JOINT.shoulder[1] * 1.05, z], -1);
  run(q.p, { d: 60 }); assert.ok(at(FLAG.tip)[2] > 1.7, 'the pole points up');
  const xs = []; let fall = 0, wide = 0;
  run(q.p, { d: 60, flag: true }, SWING * 4, 60, (N, t) => {
    const tip = at(FLAG.tip), m = flagMesh(new Mesh(), q, t, 1 / 60); if (t > 5.6) xs.push(tip[1]);
    assert.ok(tip[2] > 1.9 && m.p.every(Number.isFinite), `${tip}`);
    const w = [...q.tip]; for (let i = 0; i < m.p.length; i += 3) wide = Math.max(wide, Math.hypot(m.p[i] - w[0], m.p[i + 1] - w[1], m.p[i + 2] - w[2]));
    fall = Math.max(fall, w[2]);
  });
  assert.ok(Math.max(...xs) - Math.min(...xs) > 1.2, 'it swings wide'); assert.ok(wide < 2.8 && wide > 1.5, `${wide}`);
  const still = of(people(), 'marshal')[0]; run(still.p, { d: 60, still: true }); for (let i = 0; i < 90; i++) flagMesh(new Mesh(), still, 0, 1 / 60); assert.ok(still.fly[2] < -0.55, 'at rest it hangs');
});

ok('the platform stands under the marshal\'s feet, and a world keeps its people until the car changes colour', () => {
  const m = lineMesh(of(people(), 'marshal').map(q => ({ ...q, p: work(q.p, { t: 1 }) && q.p })), 1, 1 / 60), mk = world.marshal, near = [];
  for (let i = 0; i < m.p.length; i += 3) if (Math.hypot(m.p[i] - mk.x, m.p[i + 1] - mk.y) < 1.01 && Math.abs(m.p[i + 2] - PLATFORM) < 1e-6) near.push(i);
  assert.ok(near.length >= 6 && lineMesh([], 1, 1 / 60) === null);
  const a = teamOf(world, '#2f7bff'); assert.ok(teamOf(world, '#2f7bff') === a && teamOf(world, '#ff2e88') !== a && a.length === 14);
});

ok('who is far or behind the camera is left out; the marshal shows from further', () => {
  const all = people(), P = world.pit, look = (d, dir) => see(all, { eye: [P.x - d, P.y, 2], ca: dir, sa: 0, x: P.x, y: P.y, t: 1, dt: 1 / 60, home: false, flag: false, still: false }).map(q => q.p.job);
  assert.ok(look(40, 1).length >= 13 && !look(40, -1).includes('gun') && !look(REACH + 30, 1).includes('gun') && FLAG_REACH > REACH);
});

ok('nobody glows: whatever was drawn before (a lamp), the people are blended as what gives no light; the crew comes after the crowd, with its own paints', () => {
  const calls = [], gl = new Proxy({ drawArraysInstanced() {}, getShaderParameter: () => true, getProgramParameter: (_, k) => (k === 'ACTIVE_ATTRIBUTES' || k === 'ACTIVE_UNIFORMS' ? 0 : true), getAttribLocation: () => 0, shaderSource: (_, s) => calls.push(['source', s]) }, {
    get: (o, k) => (k in o ? o[k] : /^[A-Z0-9_]+$/.test(String(k)) ? k : (...a) => { calls.push([k, ...a]); return {}; }) });
  const F = folk({ gl, tell() {}, forget() {} }, { gear, PAINTS, SUIT, CLOSE: 20 });
  assert.equal(calls.filter(c => c[0] === 'source' && c[1].includes('The helmet: lacquer')).length, 1);
  const crew = people().map(q => ({ ...q, d: 14 })), fans = Array.from({ length: MOST + 50 }, (_, i) => ({ ...people()[0], d: i }));
  F.set(fans, false, crew); assert.deepEqual([F.count.all, F.count.team], [MOST - 14, 14]);
  calls.length = 0; F.draw();
  const blend = calls.findIndex(c => c[0] === 'blendFuncSeparate'), first = calls.findIndex(c => c[0] === 'drawElementsInstanced');
  assert.ok(blend >= 0 && blend < first && calls[blend][3] === 'ZERO', 'the glow of the draw before is not theirs');
  // A phone that does not build the pits' program: the crowd all the same, and the old crew
  let bad = false; const weak = new Proxy(gl, { get: (o, k) => (k === 'shaderSource' ? (_, s) => { bad = s.includes('The helmet: lacquer'); } : k === 'getShaderParameter' ? () => !bad : k === 'isContextLost' ? () => false : o[k]) });
  const G = folk({ gl: weak, tell() {}, forget() {} }, { gear, PAINTS, SUIT, CLOSE: 20 }); assert.ok(F.pits && G && G.pits === false);
});

console.log(`\n${n} checks: the pits' people hold.`);
