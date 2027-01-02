// Run: node public/labs/double-up/engine.test.mjs
import assert from 'node:assert/strict';
import { newGame, move, lines, canMove, maxTile, hash, card, movesLeft, endedBy, nextCheckpoint, checkpoints, SIZE, GOAL, START, GRANTS } from './engine.js';

/** A state from rows of values (0 = empty), with ids 1, 2… in reading order. */
function board(rows, extra = {}) {
  let id = 1;
  const cells = rows.flat().map(v => (v ? { id: id++, v } : null));
  return { seed: 't', cells, luck: 7, nextId: id, score: 0, moves: 0, top: 0, reached: false, over: false, ...extra };
}
const values = s => Array.from({ length: SIZE }, (_, r) => s.cells.slice(r * SIZE, (r + 1) * SIZE).map(t => (t ? t.v : 0)));

// A new game: two tiles, each a 2 or a 4, and the same seed gives the same board
const g = newGame('day:2026-12-18');
assert.equal(g.cells.filter(Boolean).length, 2);
assert.ok(g.cells.filter(Boolean).every(t => t.v === 2 || t.v === 4));
assert.deepEqual(newGame('day:2026-12-18'), g, 'the same seed, the same board: today is the same for everyone');
assert.notDeepEqual(values(newGame('day:2026-12-19')), values(g), 'another day, another board');
assert.equal(hash('a'), hash('a'));

// The lines tiles slide along
assert.deepEqual(lines('left')[0], [0, 1, 2, 3]);
assert.deepEqual(lines('right')[0], [3, 2, 1, 0]);
assert.deepEqual(lines('up')[0], [0, 4, 8, 12]);
assert.deepEqual(lines('down')[0], [12, 8, 4, 0]);

// Equal tiles that meet merge; different ones do not (the video at 1:30: an 8 and a 4 stay apart)
let r = move(board([[2, 2, 0, 0], [8, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left');
assert.equal(r.moved, true);
assert.equal(values(r.state)[0][0], 4, 'the 2 and 2 became a 4 at the left end');
assert.deepEqual(values(r.state)[1].slice(0, 2), [8, 4]);
assert.equal(r.gained, 4);
assert.equal(r.state.score, 4, 'the score adds the merged tile');
assert.equal(r.merges.length, 1);
assert.deepEqual(r.merges[0].from, [1, 2]);
assert.equal(r.state.cells.filter(Boolean).length, 4, 'three tiles left and a new one');
assert.ok(r.spawned && (r.spawned.v === 2 || r.spawned.v === 4));

// Each tile merges once per swipe: 2 2 2 2 → 4 4 (the video at 2:10), 4 4 8 → 8 8, never 16
r = move(board([[2, 2, 2, 2], [4, 4, 8, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left');
assert.deepEqual(values(r.state)[0].slice(0, 2), [4, 4]);
assert.deepEqual(values(r.state)[1].slice(0, 2), [8, 8]);
assert.equal(r.gained, 16);
// Sliding right: the pair nearest the wall merges first (2 2 2 → _ _ 2 4)
r = move(board([[2, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'right');
assert.deepEqual(values(r.state)[0].slice(2), [2, 4]);
// Up and down work by columns
r = move(board([[2, 0, 0, 0], [0, 0, 0, 0], [2, 0, 0, 0], [4, 0, 0, 0]]), 'down');
assert.equal(values(r.state)[3][0], 4);
assert.equal(values(r.state)[2][0], 4);

// A swipe that changes nothing adds no tile and is not a move
const still = board([[2, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
r = move(still, 'left');
assert.equal(r.moved, false);
assert.equal(r.state, still);
assert.equal(move(still, 'sideways').moved, false);

// The end: full and nothing equal side by side
const stuck = board([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
assert.equal(canMove(stuck), false);
assert.equal(canMove(board([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 4]])), true, 'two equal side by side');
// The last swipe that fills the board with no merge left ends the game
r = move(board([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [8, 16, 8, 0]], { luck: 0 }), 'right');
assert.equal(r.moved, true);
assert.equal(r.state.cells.every(Boolean), true);
assert.equal(r.state.over, !canMove(r.state), 'over exactly when no swipe is left');
assert.equal(move({ ...stuck, over: true }, 'left').moved, false, 'a finished game takes no swipe');

// Reaching 2048 is marked, and the game goes on
r = move(board([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left');
assert.equal(maxTile(r.state), GOAL);
assert.equal(r.state.reached, true);
assert.equal(r.state.over, false);

// A whole game played by a fixed order of swipes ends, and is the same every time (a resumed game draws the same)
function playOut(seed) {
  let s = newGame(seed, 0), n = 0;   // no limit: to a stuck board
  while (!s.over && n < 5000) {
    const d = ['left', 'down', 'right', 'up'].find(x => move(s, x).moved);
    s = move(s, d).state; n++;
  }
  return s;
}
const a = playOut('x'), b = playOut('x');
assert.equal(a.over, true);
assert.deepEqual(a, b);
assert.ok(a.score > 0 && a.moves > 10);
// A saved game resumed from JSON plays on the same
const mid = JSON.parse(JSON.stringify(move(newGame('y'), 'left').state));
assert.deepEqual(move(mid, 'up').state, move(move(newGame('y'), 'left').state, 'up').state);

assert.equal(card(stuck).split('\n').length, SIZE);

// Checkpoints: 60 moves to start; the first 64, 128, 256, 512 and 1024 of a game give more, once each
{
  assert.equal(movesLeft(newGame('x')), START);
  assert.equal(movesLeft(newGame('x', 0)), Infinity, 'limit 0: no limit');
  assert.deepEqual(newGame('x').cells, newGame('x', 0).cells, 'the limit does not change the deal');
  const pair = (v, extra) => board([[v, v, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], { top: v, limit: 60, moves: 10, ...extra });
  for (const [v, n] of Object.entries(GRANTS)) {
    const m = move(pair(v / 2), 'left');
    assert.equal(m.granted, n, `the first ${v} gives ${n}`);
    assert.equal(movesLeft(m.state), 49 + n, 'what was left is kept');
  }
  // Never out of reach, never to spare (the owner, 2026-12-22: whoever got to 1024 had moves without end). A swipe adds 2.2
  // on average, so a tile takes its value / 2.2 swipes at the very least; the moves given before it are measured against that
  let budget = START;
  for (const v of [64, 128, 256, 512, 1024, 2048]) {
    const ratio = budget / (v / 2.2);
    assert.ok(ratio > 1.05, `${v} can be reached with ${budget} moves`);
    if (v >= 1024) assert.ok(ratio < 1.2, `${v} is not given away: ${budget} moves`);
    budget += GRANTS[v] || 0;
  }
  assert.equal(move(pair(32, { top: 64 }), 'left').granted, 0, 'a second 64 gives nothing');
  assert.equal(move(pair(16), 'left').granted, 0);
  assert.equal(move(pair(1024), 'left').granted, 0, 'nothing after 1024');
  assert.equal(move(pair(32, { limit: 0 }), 'left').state.limit, 0, 'a game with no limit is given none');
  // On the very last move: the checkpoint keeps the game going; without it, it ends and says why
  assert.equal(move(pair(32, { moves: 59 }), 'left').state.over, false);
  const last = move(pair(16, { moves: 59 }), 'left').state;
  assert.equal(last.over, true);
  assert.equal(endedBy(last), 'limit');
  assert.equal(movesLeft(last), 0);
  assert.equal(nextCheckpoint(newGame('x')), 64);
  assert.equal(nextCheckpoint({ top: 256 }), 512);
  assert.equal(nextCheckpoint({ top: 1024 }), null);
  assert.equal(checkpoints({ top: 128 }), '64 ✅ 128 ✅ 256 ❌');
  assert.equal(checkpoints({ top: 32 }), '64 ❌');
  assert.equal(checkpoints({ top: 4096 }), '64 ✅ 128 ✅ 256 ✅ 512 ✅ 1024 ✅');
}

console.log('✓ double-up engine');
