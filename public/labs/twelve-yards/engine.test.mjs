// node public/labs/twelve-yards/engine.test.mjs — Twelve Yards' rules: the shootout, the ball and the goalkeeper, what the
// finger drew, the skeleton. Prints how often a kick scores by where and how hard, which is the game's balance.
import assert from 'node:assert/strict';
import * as E from './engine.js';
import * as F from './flight.js';
import { aimOf, markOf, swayOf, powerOf, shotOf, diveOf, offBeat, struck, otherSide, shuffleOf, AIM, POWER, BEAT } from './gesture.js';
import { readFileSync } from 'node:fs';
import { PART, PEOPLE } from './players/body-data.js';
import { skeleton, kickerPose, readyPose, divePose, BONES, RUN } from './body.js';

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
  for (let i = 0; i < many; i++) assert.ok(f.readUInt16LE(16 + points * stride + i * 2) < points); assert.deepEqual([...parts].sort((a, b) => a - b), Object.values(PART).sort((a, b) => a - b)); assert.equal(PEOPLE.length, 2);
}
const whole = q => { const o = skeleton(q); assert.equal(o.length, BONES * 16); assert.ok(o.every(Number.isFinite), JSON.stringify(q)); return o; };
for (let t = -RUN - 0.2; t < 2; t += 0.04) for (const mood of ['', 'joy', 'grief']) { const q = kickerPose(t, { mood, since: Math.max(0, t), now: t }); whole(q); assert.ok(q.z > 0.5 && q.z < 1.4, `hips at ${q.z} m, ${t} s`); }
for (const to of [{ x: 2.9, z: 0.2 }, { x: -2.5, z: 2.1 }, { x: 0.2, z: 2.4 }, { x: 0.3, z: 0.2 }]) { const k = F.keeper(); F.dive(k, to); for (let i = 0; i < 60; i++) { F.stepKeeper(k, 1 / 60); whole(divePose(k, 1)); } }
whole(readyPose(0, { lean: 1 }));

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
  const k = F.keeper(); for (let i = 0; i < 120; i++) F.shuffle(k, 5, 1 / 60); assert.ok(Math.abs(k.x0 - F.SHUFFLE.most) < 1e-9); whole(readyPose(0, { lean: 1, x0: k.x0 }));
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
