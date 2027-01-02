/**
 * Drift's cover ranking (cover-board.js), in node: real times and the stand-ins by time, the first three,
 * the player's row marked or after them with its place; the borrowed names fixed by circuit.
 *   node public/drift/cover-board.test.mjs
 */
import assert from 'node:assert/strict';
import { boardRows, standIns, standPick, STAND_INS, STAND_NAMES, STAND_PACE, TOP } from './cover-board.js';

let n = 0;
const ok = async (name, fn) => { await fn(); n++; console.log('✓', name); };
const virtual = [70000, 72000, 75000].map(t => ({ ghost: { time: t } }));
const names = [{ n: 'Jiri', co: 'US' }, { n: 'Chan', co: 'US' }, { n: 'Mica', co: 'CL' }];

await ok('with no real times, the stand-ins are the first three, fastest first', () => {
  const { top, mine } = boardRows({ virtual, names });
  assert.deepEqual(top.map(r => [r.place, r.n, r.t]), [[1, 'Jiri', 70000], [2, 'Chan', 72000], [3, 'Mica', 75000]]);
  assert.equal(mine, null);
});

await ok('a real time stands among them by time; a real name is not borrowed twice', () => {
  const real = [{ jid: 'aaaa0001', t: 71000, n: 'Chan', co: 'US' }];
  const { top } = boardRows({ real, virtual, names });
  assert.deepEqual(top.map(r => r.n), ['Jiri', 'Chan', 'Mica']);
  assert.equal(top[1].t, 71000, 'the real Chan');
  assert.equal(top.filter(r => r.n === 'Chan').length, 1);
});

await ok("the player's own car (board-car.js): its time's, else the one they have now", () => {
  const me = { jid: 'meme0001', t: 69000, c: 'green', p: 'pixel' };
  assert.deepEqual((({ c, p }) => [c, p])(boardRows({ real: [{ jid: 'meme0001', t: 69000, n: 'Eva' }], virtual, names, me }).top.find(r => r.yo)), ['green', 'pixel'], 'a time kept before its car: the car they have');
  assert.equal(boardRows({ real: [{ jid: 'meme0001', t: 69000, n: 'Eva', c: 'red' }], virtual, names, me }).top.find(r => r.yo).c, 'red', 'a time with its car: that one');
  assert.equal(boardRows({ real: [{ jid: 'aaaa0001', t: 69000, n: 'Ana' }], virtual, names, me: { ...me, t: null } }).top.find(r => r.n === 'Ana').c, undefined, "another player's: never the player's car");
});

await ok("the player's row: marked in the three, or under them with its place", () => {
  let r = boardRows({ real: [{ jid: 'meme0001', t: 69000, n: 'Eva', co: 'CL' }], virtual, names, me: { jid: 'meme0001', t: 69000 } });
  assert.equal(r.top[0].yo, true); assert.equal(r.mine, null);
  r = boardRows({ virtual, names, me: { jid: null, t: 80000 } });
  assert.equal(r.top[3].yo, true); assert.equal(r.top[3].n, ''); assert.equal(r.mine, null);
  const many = Array.from({ length: 12 }, (_, i) => ({ jid: `aaaa00${10 + i}`, t: 60000 + i * 1000, n: `P${i}`, co: '' }));
  r = boardRows({ real: many, me: { jid: 'meme0001', t: 90000, n: 'Eva' } });
  assert.equal(r.top.length, TOP); assert.equal(r.mine.place, 13); assert.equal(r.mine.n, 'Eva');
});

await ok('the made-up names: no real player, the same for a circuit, others for another', async () => {
  const J = { tabla: async () => { throw new Error('the ranking is not read any more'); } };
  // Since the launch none show (the owner, 2026-12-05): only real players on the boards
  assert.deepEqual(await standIns(J, 'S1'), []);
  const on = { on: true };
  const a = await standIns(J, 'S1', on), b = await standIns(J, 'S1', on);
  assert.equal(a.length, STAND_INS); assert.deepEqual(a, b);
  assert.ok(a.every(x => x.jid === null && STAND_NAMES.some(s => s.n === x.n)), 'made up: no jid, no sheet');
  assert.equal(new Set(STAND_NAMES.map(x => x.n.split(' ')[0])).size, STAND_NAMES.length, 'no two share a first name');
  const others = await Promise.all(['S2', 'S3', 'S4', 'S5'].map(s => standIns(J, s, on)));
  assert.ok(others.some(o => JSON.stringify(o) !== JSON.stringify(a)), 'another circuit, other names');
});

await ok('the stand-ins are spread: the fastest, one an eighth behind and one a third behind, never as a pack', () => {
  // A ladder like the real one: 22 drivers from 96 s down to 68 s, closer near the top
  const ladder = Array.from({ length: 22 }, (_, i) => ({ q: i, ghost: { time: Math.round(68000 + 28000 * ((21 - i) / 21) ** 1.6) } }));
  const picked = standPick(ladder).map(v => v.ghost.time);
  assert.equal(picked.length, STAND_INS);
  assert.equal(picked[0], 68000, 'the fastest');
  STAND_PACE.forEach((k, i) => assert.ok(Math.abs(picked[i] / 68000 - k) < 0.04, `${picked}`));
  assert.ok(picked[1] - picked[0] > 5000 && picked[2] - picked[1] > 9000, `apart: ${picked}`);
  assert.equal(new Set(picked).size, 3);
  assert.deepEqual(standPick([]), []);
  assert.equal(standPick(ladder.slice(0, 2)).length, 2);
});

console.log(`\n${n} checks: cover board all good`);
