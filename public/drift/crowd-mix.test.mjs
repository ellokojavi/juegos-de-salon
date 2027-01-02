// Drift's recorded crowds (crowd-mix.js): the fans gathered into groups, a stand heard the same all along it,
// Doppler up closing in and down leaving, louder near, muffled far, in the ear on its side.
// Run: node public/drift/crowd-mix.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fanGroups, nearestStand, nearestGroup, heard, groupSize, FAR, HALF, GROUP_CLIPS, HANDFUL_CLIPS, HANDFUL } from './crowd-mix.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓ ' + name); };

ok('fans within 10 m are one group, apart ones another; each sings a recording picked at random', () => {
  const picks = [0.1, 0.9, 0.6, 0.2];
  const g = fanGroups([{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 12, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }, { x: 300, y: 0 }], { rnd: () => picks.shift() });
  assert.equal(g.length, 4);
  assert.deepEqual(g.map(x => x.n), [3, 1, 1, 1]);
  assert.equal(g[0].x, 6);
  assert.deepEqual(g.map(x => x.clip), [0, 1, 1, 0]);
  assert.ok(fanGroups([{ x: 0, y: 0 }]).every(x => x.clip >= 0 && x.clip < GROUP_CLIPS));
});

ok('with the handfuls on, a small group draws one of the few voices, a big one one of the clapping', () => {
  const row = (n, x) => Array.from({ length: n }, (_, i) => ({ x: x + i, y: 0 }));
  const fans = [...row(4, 0), ...row(HANDFUL - 1, 100), ...row(HANDFUL, 200), ...row(30, 300)];
  const clips = r => fanGroups(fans, { handfuls: true, rnd: () => r }).map(g => g.clip);
  assert.deepEqual(clips(0), [GROUP_CLIPS, GROUP_CLIPS, 0, 0]);
  assert.deepEqual(clips(0.99), [GROUP_CLIPS + HANDFUL_CLIPS - 1, GROUP_CLIPS + HANDFUL_CLIPS - 1, GROUP_CLIPS - 1, GROUP_CLIPS - 1]);
  assert.ok(fanGroups(fans, { rnd: () => 0.99 }).every(g => g.clip < GROUP_CLIPS), 'off: as before');
});

ok('every recording a group can draw is in sounds/', () => {
  for (const [name, n] of [['group', GROUP_CLIPS], ['handful', HANDFUL_CLIPS]]) for (let i = 1; i <= n; i++) assert.ok(existsSync(new URL(`sounds/${name}-${i}.mp3`, import.meta.url)), `${name}-${i}`);
});

ok('a stand is as near all along it, and nearer than its middle past its end', () => {
  const st = [{ x: 0, y: 10, h: 0, len: 22 }];
  assert.equal(nearestStand(st, -8, 0).d, 10);
  assert.equal(nearestStand(st, 8, 0).d, 10);
  assert.equal(Math.round(nearestStand(st, 21, 0).d * 100) / 100, Math.round(Math.hypot(10, 10) * 100) / 100);
  assert.equal(nearestStand([], 0, 0), null);
});

ok('the nearest group of a recording only', () => {
  const gs = [{ x: 0, y: 0, n: 3, clip: 0 }, { x: 5, y: 0, n: 9, clip: 1 }];
  assert.equal(nearestGroup(gs, 1, 0, 0).n, 9);
  assert.equal(nearestGroup(gs, 2, 0, 0), null);
});

ok('Doppler: higher closing in, lower leaving, as it is alongside', () => {
  const near = { d: 30, px: 30, py: 0 };
  const closing = heard(near, { x: 0, y: 0, h: 0, vx: 30, vy: 0 }, HALF.stand);
  const leaving = heard({ d: 30, px: -30, py: 0 }, { x: 0, y: 0, h: 0, vx: 30, vy: 0 }, HALF.stand);
  const beside = heard({ d: 10, px: 0, py: 10 }, { x: 0, y: 0, h: 0, vx: 30, vy: 0 }, HALF.stand);
  assert.ok(closing.rate > 1.05 && leaving.rate < 0.95, `${closing.rate} ${leaving.rate}`);
  assert.equal(beside.rate, 1);
});

ok('louder and brighter near, silent past FAR', () => {
  const car = { x: 0, y: 0, h: 0, vx: 0, vy: 0 };
  const a = heard({ d: 8, px: 0, py: 8 }, car, HALF.group), b = heard({ d: 60, px: 0, py: 60 }, car, HALF.group);
  assert.ok(a.gain > 0.9 && b.gain < 0.2 && a.cutoff > b.cutoff);
  assert.equal(heard({ d: FAR + 1, px: 0, py: FAR + 1 }, car, HALF.group).gain, 0);
});

ok('in the ear on its side: on the left of a car heading +x is the left ear', () => {
  const car = { x: 0, y: 0, h: 0, vx: 0, vy: 0 };
  assert.ok(heard({ d: 10, px: 0, py: 10 }, car, HALF.stand).pan < -0.5);
  assert.ok(heard({ d: 10, px: 0, py: -10 }, car, HALF.stand).pan > 0.5);
});

ok('a handful is still heard, a crowd of 14 or more at full level', () => {
  assert.ok(groupSize(3) > 0.6 && groupSize(14) === 1 && groupSize(40) === 1);
});

console.log(`\n${n} checks passed`);
