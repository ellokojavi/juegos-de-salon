// Drift's board: a rival's run is downloaded once and kept on the phone while its time is the same (the review of 2026-12-07).
import assert from 'node:assert/strict';
import { ghostOf, RIVALS_KEY, KEEP } from './board.js';
import { boardKey } from './rivals.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
const track = { id: 'c07', length: 2138 };
const run = t => ({ t, g: JSON.stringify({ v: 6, time: t, s: [1, 2, 3, 4, 5] }) });
let gets = 0; const board = {};
const J = { almacen: { get: async path => { gets++; return board[path] ?? null; } } };
const at = jid => `driftGhosts/${boardKey(track)}/${jid}`;
const storage = mem();

board[at('aaaaaaaa')] = run(100000);
assert.equal((await ghostOf(J, track, 'aaaaaaaa', 100000, storage)).time, 100000);
assert.equal(gets, 1);
assert.equal((await ghostOf(J, track, 'aaaaaaaa', 100000, storage)).time, 100000, 'kept: the same run');
assert.equal(gets, 1, 'no second download for the same time');
// A better time on the board is another run: downloaded again, and kept in place of the old
board[at('aaaaaaaa')] = run(99000);
assert.equal((await ghostOf(J, track, 'aaaaaaaa', 99000, storage)).time, 99000);
assert.equal(gets, 2);
assert.equal(JSON.parse(storage.getItem(RIVALS_KEY)).length, 1, 'one per rival');
// Without the row's time it always asks the board
await ghostOf(J, track, 'aaaaaaaa', null, storage);
assert.equal(gets, 3);
// Only the last KEEP are kept
for (let i = 0; i < KEEP + 3; i++) { const jid = `b${i}bbbbbbb`.slice(0, 8); board[at(jid)] = run(90000 + i); await ghostOf(J, track, jid, 90000 + i, storage); }
assert.equal(JSON.parse(storage.getItem(RIVALS_KEY)).length, KEEP);
// Two read at once (the cover's rivals): both kept, neither overwrites the other
{
  const st = mem(); let n = 0;
  board[at('cccccccc')] = run(80000); board[at('dddddddd')] = run(81000);
  const slow = { almacen: { get: async path => { n++; await new Promise(r => setTimeout(r, path.endsWith('cccccccc') ? 20 : 5)); return board[path] ?? null; } } };
  await Promise.all([ghostOf(slow, track, 'cccccccc', 80000, st), ghostOf(slow, track, 'dddddddd', 81000, st)]);
  await Promise.all([ghostOf(slow, track, 'cccccccc', 80000, st), ghostOf(slow, track, 'dddddddd', 81000, st)]);
  assert.equal(n, 2, 'the second visit downloads neither');
}
// No run on the board, a broken store or a full one: the run as read, nothing thrown
assert.equal(await ghostOf(J, track, 'zzzzzzzz', 5, storage), null);
storage.setItem(RIVALS_KEY, '{oops');
assert.equal((await ghostOf(J, track, 'aaaaaaaa', 99000, storage)).time, 99000);
const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
assert.equal((await ghostOf(J, track, 'aaaaaaaa', 99000, full)).time, 99000);
console.log('✓ board.test.mjs');
