/**
 * Drift's cover ranking (cover-board.js), in node: real times and the stand-ins by time, the first three,
 * the player's row marked or after them with its place; the borrowed names fixed by circuit.
 *   node public/labs/drift/cover-board.test.mjs
 */
import assert from 'node:assert/strict';
import { boardRows, standIns, STAND_INS, TOP } from './cover-board.js';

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

await ok("the player's row: marked in the three, or under them with its place", () => {
  let r = boardRows({ real: [{ jid: 'meme0001', t: 69000, n: 'Eva', co: 'CL' }], virtual, names, me: { jid: 'meme0001', t: 69000 } });
  assert.equal(r.top[0].yo, true); assert.equal(r.mine, null);
  r = boardRows({ virtual, names, me: { jid: null, t: 80000 } });
  assert.equal(r.top[3].yo, true); assert.equal(r.top[3].n, ''); assert.equal(r.mine, null);
  const many = Array.from({ length: 12 }, (_, i) => ({ jid: `aaaa00${10 + i}`, t: 60000 + i * 1000, n: `P${i}`, co: '' }));
  r = boardRows({ real: many, me: { jid: 'meme0001', t: 90000, n: 'Eva' } });
  assert.equal(r.top.length, TOP); assert.equal(r.mine.place, 13); assert.equal(r.mine.n, 'Eva');
});

await ok('the borrowed names: the all-round ranking, the same for a circuit, others for another', async () => {
  const top = ['Jiri', 'Chan', 'Mica', 'Sofía', 'Pedro', 'Ana', 'Luis'].map((x, i) => ({ jid: `j${i}`, n: x, co: 'CL' }));
  const J = { tabla: async () => ({ top }) };
  const a = await standIns(J, 'S1'), b = await standIns(J, 'S1');
  assert.equal(a.length, STAND_INS); assert.deepEqual(a, b);
  assert.ok(a.every(x => /^j\d$/.test(x.jid)), 'each with its jid, for its sheet');
  const others = await Promise.all(['S2', 'S3', 'S4', 'S5'].map(s => standIns(J, s)));
  assert.ok(others.some(o => JSON.stringify(o) !== JSON.stringify(a)), 'another circuit, other names');
});

console.log(`\n${n} checks: cover board all good`);
