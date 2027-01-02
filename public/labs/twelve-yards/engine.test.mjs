// node public/labs/twelve-yards/engine.test.mjs — Twelve Yards' rules: the shootout, the ball and the goalkeeper, what the
// finger drew, the skeleton. Prints how often a kick scores by where and how hard, which is the game's balance.
import assert from 'node:assert/strict';
import * as E from './engine.js';
import * as F from './flight.js';
import { aimOf, markOf, swayOf, powerOf, shotOf, diveOf, offBeat, struck, otherSide, shuffleOf, AIM, POWER, BEAT } from './gesture.js';
import { readFileSync } from 'node:fs';
import { PART, PEOPLE, UNIT } from './players/body-data.js';
import { LOOKS, KITS } from './rules.js';
import { read } from './players.js';
import { skeleton, kickerPose, readyPose, divePose, weighed, joints, BONES, RUN } from './body.js';
import { move, lasts } from './moves.js';
import { MOVES } from './players/moves-data.js';
import { actOf, showOf } from './acting.js';
import { DANCES, danced } from './dances.js';
import { replayOf, ballSeen } from './replay.js';

// The ball goes where it was sent: inside a post, over, wide, off the wood; a curl changes the way, not the end
assert.equal(F.run({ x: 2.8, z: 0.3, v: 24, c: 0 }).verdict, 'goal');
assert.equal(F.run({ x: -2.7, z: 2.0, v: 24, c: 0 }).verdict, 'great', 'a top corner is a great goal');
assert.equal(F.run({ x: 1, z: 3.2, v: 24, c: 0 }).verdict, 'over'); assert.equal(F.run({ x: 4.2, z: 0.5, v: 24, c: 0 }).verdict, 'wide');
assert.equal(F.run({ x: F.GOAL.half + F.GOAL.post, z: 1, v: 24, c: 0 }).verdict, 'post', 'the middle of a post sends it back');
assert.equal(F.run({ x: 0, z: 1, v: 20, c: 0 }).verdict, 'save', 'straight at him, he stops it standing');
for (const c of [-1, -0.4, 0.6, 1]) for (const z of [0.11, 0.9, 2]) {
  const q = F.kick({ x: 2.6, z, v: 22, c }); while (q.p[1] < 0) F.step(q, 1 / 240);
  assert.ok(Math.abs(q.p[0] - 2.6) < 0.1 && Math.abs(q.p[2] - Math.max(z, F.BALL)) < 0.08, `a shot curled ${c} at ${z} m crosses the line where it was sent: ${q.p}`);
}
{ const q = F.kick({ x: 0, z: 1, v: 20, c: 1 }); while (q.t < q.T / 2) F.step(q, 1 / 240); assert.ok(q.p[0] > 0.9 * F.BOW && q.p[0] < 1.1 * F.BOW, 'a full curl bows to the right half way'); }
// The same whatever the phone's frames: 30, 60 or 120 a second
{ const end = hz => { const q = F.kick({ x: 2.2, z: 1.3, v: 23, c: 0.5 }, { guard: F.keeper() }); F.dive(q.k, { x: 2, z: 1.2 }); for (let i = 0; i < hz * 1.5; i++) F.step(q, 1 / hz); return q; }; const [a, b] = [end(30), end(120)]; assert.equal(a.verdict, b.verdict); assert.ok(Math.hypot(...a.p.map((v, i) => v - b.p[i])) < 0.35); }
// The net holds a hard one; nobody falls through the grass
{ const q = F.kick({ x: 2, z: 1.4, v: 28, c: 0 }); for (let i = 0; i < 300; i++) { F.step(q, 1 / 60); assert.ok(q.p[2] >= F.BALL - 1e-6); } assert.ok(q.p[1] < F.GOAL.deep + 0.3 && q.p[1] > 0, `it stays in the goal: ${q.p}`); }
// The goalkeeper: on time he saves it, late he does not; he goes once; his gloves only move half a metre from where he first went
assert.equal(F.run({ x: 2.2, z: 0.4, v: 17, c: 0 }, { guard: F.keeper({ speed: 9.4 }), at: 0.1, to: { x: 2.2, z: 0.4 } }).verdict, 'save');
assert.equal(F.run({ x: 2.2, z: 0.4, v: 17, c: 0 }, { guard: F.keeper({ speed: 9.4 }), at: 0.5, to: { x: 2.2, z: 0.4 } }).verdict, 'goal');
assert.equal(F.run({ x: 2.2, z: 0.4, v: 17, c: 0 }, { guard: F.keeper({ speed: 9.4 }), at: 0.1, to: { x: -2.2, z: 0.4 } }).verdict, 'goal');
{ const k = F.keeper(); assert.ok(F.dive(k, { x: 9, z: 9 }) && !F.dive(k, { x: -1, z: 1 })); assert.ok(k.goal.x <= F.KEEPER.reach && k.goal.z <= F.KEEPER.top); for (let i = 0; i < 100; i++) { F.stepKeeper(k, 1 / 60); F.steer(k, { x: -3, z: 0.2 }, k.since < 0.14 ? 0 : 1 / 60); } assert.ok(k.hands.every(Number.isFinite)); }

// The shootout: turns, points, when it ends
const play = (mode, kicks) => kicks.reduce((m, v) => E.settle(m, v), E.newMatch({ mode, names: ['a', 'b'] }));
let m = play('cpu', ['great', 'save', 'great', 'save', 'great', 'save', 'great', 'save', 'great', 'save']);
assert.equal(m.points, 100); assert.equal(m.winner, 0);
m = play('cpu', ['goal', 'goal', 'goal', 'goal', 'goal', 'goal', 'save', 'save', 'post', 'wide']);
assert.equal(m.points, 21 + 10, 'three goals and a save; what the phone sends wide gives nothing'); assert.equal(m.winner, null); assert.ok(E.sudden(m));
m = E.settle(m, 'great'); assert.equal(m.points, 31, 'sudden death gives no points'); assert.equal(m.winner, null, 'the other one still kicks'); assert.equal(E.settle(m, 'goal').winner, null); assert.equal(E.settle(m, 'save').winner, 0);
assert.equal(play('cpu', ['goal', 'save', 'goal', 'save', 'goal', 'save']).winner, null, 'against the phone the five are always played');
assert.equal(play('local', ['goal', 'save', 'goal', 'save', 'goal', 'save']).winner, 0, 'two people stop once it is decided'); assert.equal(play('local', ['goal', 'save', 'goal', 'save']).winner, null);
assert.equal(play('local', ['save', 'goal', 'save', 'goal', 'save', 'goal']).winner, 1); assert.equal(E.settle(play('local', ['save', 'goal', 'save', 'goal', 'save', 'goal']), 'goal').kicks.length, 6, 'nothing counts after the end');
assert.deepEqual(E.shoot(E.newMatch({ mode: 'local' }), { x: 1 }).shot, { x: 1 }); assert.equal(E.settle(E.shoot(E.newMatch({ mode: 'local' }), { x: 1 }), 'goal').shot, null);
{ const a = E.dice(5, 3), b = E.dice(5, 3), c = E.dice(5, 4); const x = [a(), a()]; assert.deepEqual(x, [b(), b()], 'a kick left halfway comes back with the same dice'); assert.notDeepEqual(x, [c(), c()]); }

// The mechanism: the mark goes where the finger drags it and never past its edges; the bar fills and empties; what both say is the kick, and the red sends it up
{
  const from = { x: 195, y: 500 }, to = (x, z) => ({ x: 195 + x * 54 / AIM.gain, y: 500 - (z - AIM.from[1]) * 54 / AIM.gain }), near = (a, b) => assert.ok(Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.z - b.z) < 1e-6, JSON.stringify(a));
  near(aimOf(from, from, 54), { x: 0, z: AIM.from[1] }); near(aimOf(from, to(2.5, 1.9), 54), { x: 2.5, z: 1.9 }); near(aimOf(from, to(-9, -3), 54), { x: -AIM.wide, z: F.BALL });
  assert.equal(powerOf(0), 0); assert.ok(Math.abs(powerOf(POWER.fill) - 1) < 1e-9 && Math.abs(powerOf(POWER.fill * 2)) < 1e-9 && Math.abs(powerOf(POWER.fill * 0.5) - powerOf(POWER.fill * 1.5)) < 1e-9);
  const wide = held => { let m = 0; for (let t = held; t < held + 3; t += 0.01) m = Math.max(m, Math.hypot(...Object.values(swayOf(t, 0.3)))); return m; }; assert.ok(wide(0) > 0.2 && wide(2) < 1.3);
  assert.ok(markOf({ x: 0, z: F.BALL }, 1, 0.5).z >= F.BALL, 'the mark never goes under the grass');
  const soft = shotOf({ x: 1, z: 1 }, 0.1), hard = shotOf({ x: 1, z: 1 }, 0.8), red = shotOf({ x: 1, z: 1 }, 1); assert.ok(soft.v < hard.v && hard.v < red.v && red.v <= POWER.max); assert.equal(hard.z, 1); assert.ok(red.z > 2, 'the red sends it up');
}
// (he faces the shooter: a swipe to his right is the goal's left)
assert.ok(diveOf({ x: 100, y: 100 }, { x: 200, y: 100 }, 390).x < -2.5); assert.ok(diveOf({ x: 100, y: 100 }, { x: 60, y: 30 }, 390).z > 1.8); assert.ok(diveOf({ x: 100, y: 100 }, { x: 60, y: 150 }, 390).z < 0.3); assert.equal(diveOf({ x: 100, y: 100 }, { x: 104, y: 103 }, 390), null);

// The footballers: the baked mesh is whole (its index inside it, four bones that add up to one, every part there), and poses with no holes in them, feet on the grass
{
  const f = readFileSync(new URL('./players/body.bin', import.meta.url)), points = f.readUInt32LE(4), many = f.readUInt32LE(8), stride = f.readUInt32LE(12), parts = new Set(); assert.equal(f.length, 16 + points * stride + many * 2); assert.ok(f.length < 1.3e6, 'the players stay light');
  for (let i = 0; i < points; i++) { const o = 16 + i * stride; parts.add(f.readInt16LE(o + 6)); let sum = 0; for (let k = 0; k < 4; k++) { assert.ok(f[o + 28 + k] < BONES); sum += f[o + 32 + k]; } assert.equal(sum, 255); }
  for (let i = 0; i < many; i++) assert.ok(f.readUInt16LE(16 + points * stride + i * 2) < points); assert.deepEqual([...parts].sort((a, b) => a - b), [...Object.values(PART), ...LOOKS.slice(1).map((_, i) => PART.hair + i + 1)].sort((a, b) => a - b)); assert.equal(PEOPLE.length, 2);
  // (each of the four has his own head of hair, gloves only in goal, and a body of the two)
  const mesh = read(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)); for (const look of LOOKS.keys()) for (const role of ['kicker', 'guard']) { const seen = new Set([...mesh.index(role, look)].map(n => f.readInt16LE(16 + n * stride + 6))); assert.deepEqual([...seen].filter(p => p >= PART.hair), [PART.hair + look]); assert.equal(seen.has(PART.glove), role === 'guard'); assert.ok(seen.has(PART.face)); assert.ok(LOOKS[look].who in PEOPLE); }
  assert.deepEqual(KITS.flatMap(k => [k.kicker.look, k.guard.look]).sort(), [0, 1, 2, 3], 'the four are all different');
}
const whole = q => { const o = skeleton(q); assert.equal(o.length, BONES * 16); assert.ok(o.every(Number.isFinite), JSON.stringify(q)); return o; };
for (let t = -RUN - 0.2; t < 2; t += 0.04) for (const which of [0, 1, 2]) for (const name of ['', 'slide', 'squat']) { const q = kickerPose(t, { which, act: name ? { pose: (s, at) => danced(name, s, at), turn: 1, since: Math.max(0, t - 0.5) } : null, now: t }); whole(q); assert.ok(q.z > 0.35 && q.z < 1.4, `hips at ${q.z} m, ${t} s`); }
// His boot is on the ball at the blow, whichever the kick and wherever it goes, and he never jumps from one place to another
for (const which of [0, 1, 2]) for (const aim of [-0.28, 0, 0.28]) {
  const at = t => kickerPose(t, { which, aim }), boot = joints(at(0)).insteps[1]; assert.ok(Math.hypot(boot[0], boot[1] + 11, boot[2] - F.BALL) < 0.2, `kick ${which}: the boot ${boot.map(v => v.toFixed(2))}`);
  // (and while he waits he leaves the goal in sight)
  assert.ok(at(-RUN - 0.2).x < -1, `he waits at ${at(-RUN - 0.2).x.toFixed(2)}`);
  for (let t = -RUN - 0.3; t < 1.4; t += 1 / 60) { const a = at(t), b = at(t + 1 / 60), v = Math.hypot(a.x - b.x, a.y - b.y) * 60; assert.ok(v < 7, `he goes at ${v} m/s at ${t}`); }
}
for (const to of [{ x: 2.9, z: 0.2 }, { x: -2.5, z: 2.1 }, { x: 0.2, z: 2.4 }, { x: 0.3, z: 0.2 }]) { const k = F.keeper(); F.dive(k, to); for (let i = 0; i < 60; i++) { F.stepKeeper(k, 1 / 60); whole(divePose(k, 1)); } }
whole(readyPose(0, { lean: 1 }));
// Nobody goes from still to moving at once (the owner, 2027-01-01: «no transicionan naturalmente desde estar parados a moverse»; the phone's kicker went 87 cm in a frame as he set off): from waiting to what he feels afterwards, whatever
// his run tells, the trunk never changes its speed faster than a body can; and so the goalkeeper, from standing easy to his guard, along his line and into the dive
{
  const trunk = q => { const j = joints(q); return [...j.hips[0].map((v, i) => (v + j.hips[1][i]) / 2), ...j.neck]; }, dt = 1 / 60;
  const hard = (poses, what, most) => { const P = poses.map(trunk); for (let i = 1; i < P.length - 1; i++) for (const o of [0, 3]) { const a = Math.hypot(...[0, 1, 2].map(n => P[i - 1][o + n] - 2 * P[i][o + n] + P[i + 1][o + n])) / dt / dt; assert.ok(a < most, `${what}, picture ${i}: ${o ? 'chest' : 'hips'} ${Math.round(a)} m/s²`); } };
  for (const which of [0, 1, 2]) for (const cue of [-1, 0, 1]) for (const name of ['floss', 'cross', 'plane', 'head', 'face', 'knees']) {
    const poses = []; let ready = 0; for (let t = -RUN - 1; t < 2.2; t += dt) { ready += ((t > -RUN - 0.5 ? 1 : 0) - ready) * (1 - Math.exp(-dt * 4)); poses.push(kickerPose(t, { which, cue, aim: cue * 0.22, ready, now: 3 + t, act: t > 0.5 ? { pose: (s, at) => danced(name, s, at), turn: 0.7, since: t - 0.5 } : null })); } hard(poses, `kick ${which}, cue ${cue}, ${name}`, 110);
  }
  for (const x of [-2.8, 0.8, 2.4]) { const k = F.keeper({ speed: 9.4 }), poses = []; let was = null; for (let t = -1.5; t < 2; t += dt) { if (t < 0) F.shuffle(k, 0.6, dt); else { k.eta = 0.55 - t; if (t > 0.1) F.dive(k, { x, z: 0.8 }); F.stepKeeper(k, dt); } const q = k.goal ? divePose(k, 3 + t) : readyPose(3 + t, { x0: k.x0, set: F.smooth((t + 0.35) / 0.33), easy: 1 - F.smooth((t + 1.5) / 0.8) }); was = weighed(was, q, dt); poses.push(was); } hard(poses, `a dive to ${x}`, 260); }
}
// Nobody sinks: in every dive, from the push to the knee he gets up on, and in every recorded move, no part of the body drawn is under the grass (the owner, 2027-01-01: «parece que se hundiera»; it was 72 cm)
{
  const f = readFileSync(new URL('./players/body.bin', import.meta.url)), n = f.readUInt32LE(4), S = f.readUInt32LE(12), P = []; for (let i = 0; i < n; i += 9) { const o = 16 + i * S; if (f.readInt16LE(o + 6) >= PART.hair) continue; P.push([[0, 2, 4].map(k => f.readInt16LE(o + k) / UNIT), [0, 1, 2, 3].map(k => f[o + 28 + k] * 16), [0, 1, 2, 3].map(k => f[o + 32 + k] / 255)]); }
  const low = q => { const m = skeleton(q); let z = 9; for (const [p, b, w] of P) { let h = 0; for (let k = 0; k < 4; k++) if (w[k]) h += w[k] * (m[b[k] + 2] * p[0] + m[b[k] + 6] * p[1] + m[b[k] + 10] * p[2] + m[b[k] + 14]); z = Math.min(z, h); } return z; };
  for (const x of [-2.9, -1.4, -0.6, 0.1, 0.9, 2, 2.9]) for (const z of [0.15, 0.9, 1.6, 2.3]) for (const held of [false, true]) {
    const k = F.keeper({ speed: 9 }); k.eta = 0.5; F.dive(k, { x, z }); let least = 9, lying = 9;
    for (let i = 0; i < 46; i++) { for (let j = 0; j < 4; j++) F.stepKeeper(k, 1 / 80); k.held = held && k.p >= 1; const h = low(divePose(k, i / 20, { ball: [k.hands[0], -0.5, k.hands[1]], beaten: !held })); least = Math.min(least, h); if (k.land > 0.4) lying = Math.min(lying, h); }
    assert.ok(least > -0.06, `a dive to ${x}, ${z} goes ${least.toFixed(3)} m under the grass`); assert.ok(lying < 0.08, `and lies ${lying.toFixed(3)} m over it`);
  }
  for (const name of Object.keys(DANCES)) { let least = 9; for (let t = 0; t < DANCES[name].lasts + 0.5; t += 0.05) { const q = danced(name, t, { x: 1, y: -9, yaw: 2 }); whole(q); least = Math.min(least, low(q)); } assert.ok(least > -0.06, `${name} goes ${least.toFixed(3)} m under the grass`); }
  for (const name of Object.keys(MOVES)) { const [a, b] = lasts(name); let least = 9; for (let t = a; t < b; t += 0.05) { const q = move(name, t); whole(q); least = Math.min(least, low(q)); } assert.ok(least > -0.05, `${name} goes ${least.toFixed(3)} m under the grass`); }
}
// He holds the ball with his hands: palm, fingers, tips and thumb of both of them on it, and not inside it, from a moment after he catches it until he is up on a knee (the owner, 2027-01-01: «las manos debiesen estar envolviendo la pelota»)
{
  const f = readFileSync(new URL('./players/body.bin', import.meta.url)), n = f.readUInt32LE(4), S = f.readUInt32LE(12), P = []; for (let i = 0; i < n; i++) { const o = 16 + i * S; if (f.readInt16LE(o + 6) !== PART.glove) continue; const b = [0, 1, 2, 3].map(k => f[o + 28 + k]), w = [0, 1, 2, 3].map(k => f[o + 32 + k] / 255), most = b[w.indexOf(Math.max(...w))]; if (most < 25 && most !== 13 && most !== 14) continue; P.push([[0, 2, 4].map(k => f.readInt16LE(o + k) / UNIT), b, w, (most % 2 ? 'left ' : 'right ') + (most < 25 ? 'palm' : most < 27 ? 'fingers' : most < 29 ? 'tips' : 'thumb')]); }
  for (const [x, z] of [[1.6, 1], [-2.4, 0.3], [2.2, 1.9], [0.3, 1.3]]) {
    const k = F.keeper({ speed: 9 }); k.eta = 0.5; F.dive(k, { x, z }); let held = 0;
    for (let i = 0; i < 130; i++) {
      F.stepKeeper(k, 1 / 60); if (k.p >= 1) k.held = true; if (!k.held || held++ % 12 !== 8) continue;
      const q = divePose(k, i / 60, { ball: [k.hands[0], F.KEEPER.y - 0.16, k.hands[1]] }), m = skeleton(q), near = {};
      for (const [p, b, w, part] of P) { const v = [0, 0, 0]; for (let c = 0; c < 4; c++) if (w[c]) for (let a = 0; a < 3; a++) v[a] += w[c] * (m[b[c] * 16 + a] * p[0] + m[b[c] * 16 + 4 + a] * p[1] + m[b[c] * 16 + 8 + a] * p[2] + m[b[c] * 16 + 12 + a]); near[part] = Math.min(near[part] ?? 9, Math.hypot(...v.map((u, a) => u - q.ball[a])) - F.BALL); }
      assert.equal(Object.keys(near).length, 8); for (const part in near) assert.ok(near[part] > -0.02 && near[part] < 0.03, `a ball caught at ${x}, ${z}, ${(held / 60).toFixed(2)} s on: the ${part} is ${Math.round(near[part] * 1000)} mm from it`);
    }
  }
}
// What each does with it: never the same twice running, what decides is lived big; every gesture is used
{
  const seen = new Set(), orders = new Set(); let last = null;
  for (let i = 0; i < 400; i++) { const r = E.dice(i, 500), a = actOf(i % 2 === 0, r, { who: i % 4 < 2 ? 'kicker' : 'guard', big: i % 5 === 0, last: last ? [last] : [] }); assert.notEqual(a.name, last); assert.ok(DANCES[a.name] && a.lasts > 1 && a.lasts < 2.5); seen.add(a.name); last = a.name; for (const v of ['goal', 'great', 'save', 'post', 'wide']) orders.add(showOf(v, r, { replay: v !== 'wide' }).map(s => s.kind).join()); }
  assert.equal(seen.size, Object.keys(DANCES).length, `${seen.size} gestures`); assert.ok(orders.size >= 4, [...orders].join(' · '));
}
// A replay always shows the ball: in the picture, near enough and with nobody in front, all through the moment that matters (the owner, 2027-01-01: one came with no ball in sight)
{
  const copy = (q, k, t) => ({ t, play: { ...q, p: [...q.p], v: [...q.v], k: null }, guard: { ...k, hands: [...k.hands], hips: [...k.hips], up: [...k.up], leg: [...k.leg] } }), used = new Set(); let all = 0, none = 0;
  for (const aspect of [0.48, 0.56, 1.5]) for (let i = 0; i < 160; i++) {
    const r = E.dice(i, i % 10), keep = i % 2, s = keep ? E.cpuShot(r, i % 5) : { x: (r() * 2 - 1) * 3.25, z: 0.11 + r() * 2.3, v: 14 + r() * 12, c: 0 }, g = F.keeper({ speed: 9.4, help: keep ? 0.14 : 0 }), q = F.kick(s, { guard: g }), tape = [], to = { x: s.x + (r() - 0.5) * 1.5, z: s.z + (r() - 0.5) }, at = 0.1 + r() * 0.25;
    for (let t = -0.65; t < 0; t += 1 / 60) tape.push(copy(q, g, t)); let end = null; for (let t = 0; t < 3 && (end === null || t < end + 0.5); t += keep ? 0.55 / 60 : 1 / 60) { if (t >= at) F.dive(g, to); F.step(q, keep ? 0.55 / 60 : 1 / 60); tape.push(copy(q, g, t)); if (q.verdict && end === null) end = t; }
    if (!['goal', 'great', 'save', 'post'].includes(q.verdict)) continue; all++; const again = replayOf(tape, { verdict: q.verdict, aspect, r }); if (!again) { none++; continue; }
    used.add(again.name); const { part, key } = ballSeen(tape, again, aspect, again.moment); assert.ok(part >= 0.9 && key); assert.ok(again.lasts > 0.8 && again.lasts < 2.3, `${again.lasts} s`); assert.ok(Math.abs(again.when(again.lasts) - again.until) < 0.02 && again.when(0) <= again.from + 0.01);
  }
  assert.ok(none / all < 0.06, `${none} of ${all} with nowhere to see the ball from`); assert.ok(used.size >= 3, [...used].join());
}

// The second beat: on it the ball goes to the mark and harder; off it, wide or high by as much, and the beat tightens; late is the same as never
{
  const plan = shotOf({ x: 2.4, z: 1.2 }, 0.8), at = (d, heat = 0) => offBeat(BEAT.at + d, heat), by = d => struck(plan, at(d));
  assert.equal(at(0).grade, 'perfect'); assert.equal(at(0.09).grade, 'good'); assert.equal(at(-0.09).grade, 'good'); assert.equal(at(-0.2).grade, 'early'); assert.equal(offBeat(null).grade, 'late');
  assert.equal(at(0.045, 0).grade, 'perfect'); assert.equal(at(0.045, 1).grade, 'good', 'the last kicks ask for more');
  assert.equal(by(0).x, 2.4); assert.equal(by(0).z, 1.2); assert.ok(by(0).v > plan.v && by(0.2).v < plan.v); assert.ok(by(-0.25).x > 3.2, 'early, it goes wide'); assert.ok(struck(plan, offBeat(null)).z > 2, 'never struck, it flies high');
  const o = otherSide(plan); assert.ok(o.x === -2.4 && o.z === plan.z && o.v < plan.v);
}
// Waiting in goal, he goes along his line with the finger, and no further; he dives from there, and no further than he can stretch
{
  assert.ok(shuffleOf({ x: 100, y: 0 }, { x: 400, y: 0 }, 390) === -1 && Math.abs(shuffleOf({ x: 100, y: 0 }, { x: 100, y: 50 }, 390)) === 0);
  const k = F.keeper(); for (let i = 0; i < 120; i++) F.shuffle(k, 5, 1 / 60); assert.ok(Math.abs(k.x0 - F.SHUFFLE.most) < 0.02, `${k.x0}`); whole(readyPose(0, { lean: 1, x0: k.x0 }));
  F.dive(k, { x: -3, z: 0.4 }); const was = k.x0; F.shuffle(k, -1, 1); assert.equal(k.x0, was, 'once he has dived the line is over'); assert.ok(k.goal.x >= k.x0 - F.KEEPER.reach - 1e-9, 'the side left open is further');
}
// What the kicker and the goalkeeper show is true more often than not, and not always; the shot goes more often to the side left open
{
  let told = 0, shown = 0, honest = 0, open = 0; const N = 3000;
  for (let i = 0; i < N; i++) { const s = E.cpuShot(E.dice(i, 1), 2), c = E.cpuKeeper(E.dice(i, 2), 2), o = E.cpuShot(E.dice(i, 3), 2, 0.7); told += s.cue * s.x > 0; open += o.x < 0; if (c.shows && c.guess) { shown++; honest += Math.sign(c.shows) === Math.sign(c.side); } }
  assert.ok(told / N > 0.7 && told / N < 0.9, `the hips tell the truth ${told / N}`); assert.ok(honest / shown > 0.65 && honest / shown < 0.88, `the lean tells the truth ${honest / shown}`); assert.ok(open / N > 0.6, `the open side draws ${open / N}`);
}

// The phone's goalkeeper never leaves before the ball does
for (let i = 0; i < 400; i++) { const c = E.cpuKeeper(E.dice(i, i % 10), i % 6); assert.ok(c.late > 0 && c.react > 0.03 && c.nerve === undefined && c.early === undefined); }

// The balance, with a hand that aims worse the harder it kicks; printed, and held loosely so that a change is noticed
const r0 = E.dice(99, 1), bell = () => { let s = 0; for (let i = 0; i < 6; i++) s += r0(); return (s - 3) / 0.7; };
function odds([x, z], v, n = 900) {
  let in_ = 0, kept = 0; const sd = 0.17 + 0.02 * (v - 12);
  for (let i = 0; i < n; i++) {
    const r = E.dice(i, i % 10), side = r0() < 0.5 ? -1 : 1, c = E.cpuKeeper(r, i % 5), s = { x: side * x + bell() * sd, z: Math.max(F.BALL, z + bell() * sd * 0.8), v, c: 0 }, guard = F.keeper({ speed: c.speed });
    const q = F.run(s, { guard, at: c.guess ? c.late : E.goAt(c, s, guard), to: c.guess ? E.guessOf(c) : E.readOf(c, s) });
    in_ += E.isGoal(q.verdict); kept += q.verdict === 'save';
  }
  return [in_ / n, kept / n];
}
const table = {};
for (const [name, at] of [['low corner', [2.7, 0.3]], ['top corner', [2.6, 1.95]], ['near him', [1.4, 0.7]], ['the middle', [0, 1.1]]]) table[name] = [15, 21, 27].map(v => { const [a, b] = odds(at, v); return `${Math.round(a * 100)} % in, ${Math.round(b * 100)} % saved`; }).join(' · ');
assert.ok(odds([2.7, 0.3], 21)[0] > odds([1.4, 0.7], 21)[0] + 0.1, 'near the post pays'); assert.ok(odds([2.7, 0.3], 27)[1] < odds([2.7, 0.3], 15)[1], 'hard pays'); assert.ok(odds([0, 1.1], 21)[1] > 0.3, 'the middle is a gamble');
let saved = 0; const N = 1200;
for (let i = 0; i < N; i++) { const s = E.cpuShot(E.dice(i, i % 10), i % 5); assert.ok(s.v > 12 && s.v < 24); saved += F.run(s, { guard: F.keeper({ speed: 9.4, help: 0.14 }), at: 0.34 * 0.55, to: { x: s.x + bell() * 0.4, z: s.z + bell() * 0.3 } }).verdict === 'save'; }
assert.ok(saved / N > 0.35 && saved / N < 0.7, `a person in goal saves ${saved / N}`);
console.log('At 15, 21 and 27 m/s:', table, `a person in goal, 0.34 s to read it: ${Math.round(saved / N * 100)} % saved`);
console.log('✓ twelve-yards: the ball, the goalkeeper, the shootout, the finger and the skeleton');
