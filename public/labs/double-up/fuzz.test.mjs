// Double Up fuzzing (docs/REPLAY.md): random games, careless and careful, with and without a limit of moves.
// Usage: node public/labs/double-up/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../tools/fuzz/fuzz.mjs';
import { random } from '../../assets/js/azar.js';
import { DIRS, GRANTS, SIZE, START, endedBy, lines, maxTile, move, movesLeft, newGame } from './engine.js';

const GAMES = 150;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];
const board = g => g.cells.map(t => t?.v || 0);

function start() {
  const g = newGame(`F${int(1e9)}`, random() < 0.8 ? START : 0);
  // `fours`: the 4s that came by themselves, which nobody scored
  return { g, fours: board(g).filter(v => v === 4).length, careful: random() < 0.6, dirs: [] };
}

/** The swipes that change the board, worked out from its lines: a gap a tile can slide into, or two equal tiles together. */
const open = g => DIRS.filter(d => lines(d).some(l => {
  const v = l.map(i => g.cells[i]?.v || 0), last = v.findLastIndex(Boolean);
  return v.slice(0, last + 1).includes(0) || v.filter(Boolean).some((x, i, a) => x === a[i + 1]);
}));

function legal({ g, careful }) {
  if (g.over) return [];
  const all = open(g);
  // Careful: into a corner while it can, which takes a game to the checkpoints
  return careful ? all.slice().sort((a, b) => 'left down right up'.indexOf(a) - 'left down right up'.indexOf(b)).slice(0, random() < 0.5 ? 1 : 2) : all;
}

function step(s, dir) {
  const r = move(s.g, dir);
  if (!r.moved) { assert.equal(r.state, s.g); return s; }
  const g = r.state;
  assert.equal(g.score, s.g.score + r.gained);
  assert.equal(r.gained, r.merges.reduce((n, m) => n + m.v, 0));
  assert.equal(movesLeft(g), g.limit ? movesLeft(s.g) - 1 + r.granted : Infinity);
  // The board adds up to the same, plus the tile that came
  const sum = x => board(x).reduce((a, b) => a + b, 0);
  assert.equal(sum(g), sum(s.g) + r.spawned.v, 'tiles were lost or made up');
  return { ...s, g, dirs: [...s.dirs, dir], fours: s.fours + (r.spawned.v === 4) };
}

function invariant({ g, fours }) {
  const v = board(g).filter(Boolean);
  if (v.some(x => x < 2 || !Number.isInteger(Math.log2(x)))) return `tiles ${v}`;
  if (new Set(g.cells.filter(Boolean).map(t => t.id)).size !== v.length) return 'two tiles with the same id';
  if (g.top !== maxTile(g)) return `top ${g.top}`;
  // A tile of 2^k is worth (k − 1) × 2^k, less the 4s nobody made
  const worth = v.reduce((n, x) => n + (Math.log2(x) - 1) * x, 0) - 4 * fours;
  if (g.score !== worth) return `score ${g.score}, the board is worth ${worth}`;
  if (g.limit) {
    const given = Object.entries(GRANTS).reduce((n, [tile, moves]) => n + (Number(tile) <= g.top ? moves : 0), START);
    if (g.limit !== given) return `${g.limit} moves, should be ${given}`;
  }
  const stuck = !open(g).length, out = g.limit > 0 && g.moves >= g.limit;
  if (g.over !== (stuck || out)) return g.over ? 'over with moves left' : 'going on with no move left';
  return g.over && endedBy(g) !== (out ? 'limit' : 'stuck') ? 'why it ended' : '';
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'double-up-fuzz', start, legal, step, invariant, maxSteps: 4000,
  illegal: ({ g }) => pick([...DIRS.filter(d => !open(g).includes(d)), 'sideways']),
  finalCheck: ({ g, dirs }) => {
    if (!g.over) return 'stuck';
    const again = dirs.reduce((x, d) => move(x, d).state, newGame(g.seed, g.limit ? START : 0));
    return JSON.stringify(again) === JSON.stringify(g) && board(g).length === SIZE ** 2 ? '' : 'the same seed and swipes gave another game';
  },
});
assert.equal(res.games, GAMES);
console.log(`✓ Double Up fuzz: ${GAMES} random games, ${res.actions} swipes, every invariant holds (${Date.now() - t0} ms)`);
