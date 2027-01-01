// Drift's people in the realistic light (people.js): the body holds together at every level, nobody leaps in step with
// anybody, limbs stay within what a body does, and the same fan is the same person on every phone.
// Run: node public/drift/people.test.mjs
import assert from 'node:assert/strict';
import { body, dress, act, leap, roll, AT, PART, JOINT, TEMPER, NEAR, FAR, REACH, STAND_REACH, MOST } from '../assets/js/stage3d/people.js';
import { SETTINGS, fanPose, PHOTO, settingOf } from './scenery.js';
import { buildTrack } from './engine.js';
import { TRACKS } from './tracks.js';
import { buildWorld } from './scene3d.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓ ' + name); };
const style = SETTINGS.lakes.crowd;
const run = (p, seen, from = 0, s = 4, fps = 60, each = () => {}) => { for (let t = from; t < from + s; t += 1 / fps) each(act(p, { t, ...seen }, 1 / fps), t); return p; };

ok('three bodies, each lighter, of unit normals, on their feet, every point on a bone and its number in the index', () => {
  const B = [0, 1, 2].map(body);
  assert.ok(B[0].count > 3 * B[1].count && B[1].count > B[2].count && B[2].count / 3 < 600, B.map(b => b.count / 3).join());
  assert.ok(B[0].points * 3 < B[0].count, 'a point is worked out once, not once a triangle');
  for (const b of B) {
    const f = new Float32Array(b.data), u = new Uint8Array(b.data);
    let low = 9, top = 0;
    for (let i = 0; i < b.points; i++) {
      const [, , z, nx, ny, nz] = f.subarray(i * 7, i * 7 + 6), [bone, , , part] = u.subarray(i * 28 + 24, i * 28 + 28);
      assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-3 && bone < 11 && part <= PART.phone);
      if (!part) { low = Math.min(low, z); top = Math.max(top, z); }
    }
    assert.ok(Math.abs(low) < 1e-6 && top > 1.75 && top < 1.79, `${low} ${top}`);
    assert.ok(b.index.every(i => i < b.points));
  }
  assert.ok(NEAR < FAR && FAR < REACH && REACH < STAND_REACH);
});

ok('the same fan is the same person, and a crowd is many: clothes, builds, tempers, some children, never one with a flag', () => {
  assert.deepEqual(dress(5, 1.2, style), dress(5, 1.2, style));
  const all = Array.from({ length: 400 }, (_, i) => dress(i % 32, i * 0.731, style)), of = f => new Set(all.map(f)).size;
  assert.ok(of(p => p.top.join()) >= 12 && of(p => p.skin.join()) === 6 && of(p => p.print) === 6 && of(p => p.temper) === TEMPER.length && of(p => p.head) >= 4);
  const kids = all.filter(p => p.tall < 0.85); assert.ok(kids.length > 8 && kids.length < 60 && kids.every(p => !p.hold));
  for (let v = 0; v < 32; v++) assert.equal(dress(v, 1, style).hold > 0, fanPose(v) === PHOTO || fanPose(v) === 2, 'the photographers and the flags are who the flashes and cheer.js say');
});

ok('nobody leaps in step (the owner, 2026-12-28: «saltan al mismo tiempo»): of forty side by side, few are ever in the air together, and no two keep time', () => {
  const crowd = Array.from({ length: 40 }, (_, i) => dress((i * 7) % 32, i * 1.37, style, { stand: true })), air = crowd.map(() => []);
  for (let t = 0; t < 12; t += 1 / 30) crowd.forEach((p, i) => air[i].push(act(p, { t, d: 12 }, 1 / 30)[AT.up] > 0.02));
  const together = air[0].map((_, k) => air.filter(a => a[k]).length);
  assert.ok(Math.max(...together) <= 20 && together.slice(30).some(x => x > 0), `at most ${Math.max(...together)} of 40`);
  const jumpers = air.filter(a => a.filter(Boolean).length > 15); assert.ok(jumpers.length > 8);
  for (let i = 0; i < jumpers.length; i++) for (let j = i + 1; j < jumpers.length; j++) assert.ok(jumpers[i].some((x, k) => x !== jumpers[j][k]));
});

ok('a leap is a leap: a crouch first, a fall as fast as falls are, knees that give on landing, and its own height', () => {
  const p = dress(8, 2, style), air = Math.sqrt(8 * p.leap / 9.8);
  let top = 0, up = 0; for (let t = 0; t < 0.37 + air + p.rest; t += 0.002) { const j = leap(p, t); top = Math.max(top, j.up); if (j.up > 0) up += 0.002; }
  assert.ok(Math.abs(top - p.leap) < 0.005 && Math.abs(up - air) < 0.01);
  assert.ok(leap(p, 0.15).hip > 0.4 && leap(p, 0.15).up === 0 && leap(p, 0.17 + air + 0.1).hip > 0.2);
});

ok('limbs stay within a body, in every temper and state, at 10 frames a second or 60', () => {
  const most = { [AT.lf]: [-0.5, 3], [AT.rf]: [-0.5, 3], [AT.lo]: [-0.9, 0.9], [AT.ro]: [-0.9, 0.9], [AT.le]: [0, 2.2], [AT.re]: [0, 2.2], [AT.hip]: [-0.06, 1.6], [AT.knee]: [-0.1, 2], [AT.turn]: [-1.2, 1.2], [AT.up]: [0, 0.5] };
  for (let i = 0; i < 64; i++) for (const stand of [false, true]) for (const seen of [{ d: 200 }, { d: 70, to: 1 }, { d: 10, to: -2.5, hype: 1 }, { d: 10, duck: true }]) for (const fps of [10, 60])
    run(dress(i % 32, i * 0.9, style, { stand }), seen, i, 1.5, fps, N => { for (const [k, [a, b]] of Object.entries(most)) assert.ok(N[k] >= a && N[k] <= b, `${k}: ${N[k]}`); });
});

ok('they watch the car, enjoy it near, duck at a hit, sit in the grandstand until it comes, and with reduced motion only look', () => {
  const at = (seen, o) => run(dress(8, 1, style, o), seen).now, eyes = N => N[AT.turn] + N[AT.twist];
  assert.ok(Math.abs(eyes(at({ d: 40, to: 1 })) - 1) < 0.15 && Math.abs(eyes(at({ d: 40, to: -1 })) + 1) < 0.15);
  assert.ok(run(dress(8, 1, style), { d: 8 }).joy > 0.6 && run(dress(8, 1, style), { d: 300 }).joy < 0.05);
  assert.ok(at({ d: 9, duck: true })[AT.hip] > 0.9);
  assert.ok(at({ d: 200 }, { stand: true })[AT.hip] > 1.4 && at({ d: 5 }, { stand: true })[AT.hip] < 0.8);
  const p = run(dress(8, 1, style), { d: 10, to: 0.5, still: true }), a = [...p.now]; run(p, { d: 10, to: 0.5, still: true }, 9); assert.deepEqual([...p.now].map(x => +x.toFixed(3)), a.map(x => +x.toFixed(3)));
});

ok('the grandstands list their people only for this crowd, one a place, and a course never has more near than are drawn', () => {
  const track = buildTrack(TRACKS.mercer), seats = [], w = buildWorld(track, settingOf(track), 1, true, seats), plain = buildWorld(track, settingOf(track));
  assert.ok(seats.length > 200 && w.rows.length === 0 && plain.rows.length > 0 && plain.seats.length === 0);
  for (const p of track.pts.filter((_, i) => i % 12 === 0)) { const near = w.fans.filter(f => Math.hypot(f.x - p.x, f.y - p.y) < REACH).length + seats.filter(f => Math.hypot(f.x - p.x, f.y - p.y) < STAND_REACH).length; assert.ok(near <= MOST, `${near}`); }
  assert.ok(roll(0.3, 1) !== roll(0.3, 2) && roll(0.3, 1) === roll(0.3, 1) && JOINT.elbow < JOINT.shoulder[2]);
});

console.log(`\n${n} checks: the people hold.`);
