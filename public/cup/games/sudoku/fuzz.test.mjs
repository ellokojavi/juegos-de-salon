// Sudoku fuzzing (docs/REPLAY.md): random boards of both sizes, digits right and wrong, notes, erasing,
// undo and hints. Usage: node public/cup/games/sudoku/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { replay } from '../../../../tools/replay/replay.mjs';
import { random } from '../../../assets/js/azar.js';
import { conflicts, counts, erase, geom, giveUp, isGiven, isHinted, newGame, score, setDigit, solve, toggleNote, undo, useHint, wrong } from './engine.js';

const GAMES = { easy: 60, hard: 12 };
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];
const fixed = (g, i) => isGiven(g, i) || isHinted(g, i);

const start = level => () => {
  // `back`: the boards Undo goes back to, forgotten at a hint (it cannot be taken back)
  const g = newGame(level, `F${int(1e9)}`);
  return { g, n: 0, back: [], wander: int(100) };
};

function legal({ g, n, wander, back }) {
  if (g.done) return [];
  const N = geom(g).n, free = [...g.cells.keys()].filter(i => !fixed(g, i));
  const todo = free.filter(i => g.cells[i] !== g.solution[i]);
  if (n >= wander) { const i = pick(todo); return [{ t: 'digit', i, d: g.solution[i] }]; }
  const i = pick(free), empty = free.filter(k => !g.cells[k]);
  const out = [{ t: 'digit', i, d: 1 + int(N) }];
  if (empty.length) for (let k = 0; k < 3; k++) out.push({ t: 'note', i: pick(empty), d: 1 + int(N) });
  if (g.cells[i] || g.notes[i]) out.push({ t: 'erase', i });
  if (back.length) out.push({ t: 'undo' }, { t: 'undo' });
  if (random() < 0.1) out.push({ t: 'hint', i: random() < 0.5 ? pick(todo) : -1 });
  if (random() < 0.002) out.push({ t: 'giveUp' });
  return out;
}

const PLAY = {
  digit: (g, a) => setDigit(g, a.i, a.d), note: (g, a) => toggleNote(g, a.i, a.d), erase: (g, a) => erase(g, a.i),
  undo, hint: (g, a) => useHint(g, a.i), giveUp,
};

function step(s, a) {
  const g = PLAY[a.t](s.g, a);
  if (g === s.g) return s;
  if (a.t === 'undo') {
    const was = s.back.at(-1);
    if (was) assert.deepEqual({ cells: g.cells, notes: g.notes }, was, 'undo did not give the board back');
    assert.equal(g.mistakes, s.g.mistakes, 'undo gave a mistake back');
  } else if (score(g) > score(s.g)) throw new Error('the score went up');
  const back = a.t === 'undo' ? s.back.slice(0, -1) : a.t === 'hint' ? [] : [...s.back, { cells: s.g.cells, notes: s.g.notes }];
  return { ...s, g, back, n: s.n + 1 };
}

function illegal({ g }) {
  const N = geom(g).n, i = pick([...g.cells.keys()].filter(k => fixed(g, k))), full = g.cells.findIndex((d, k) => d && !fixed(g, k));
  return pick([{ t: 'digit', i, d: 1 }, { t: 'note', i, d: 1 }, { t: 'erase', i }, { t: 'digit', i: int(g.cells.length), d: N + 1 }, ...(full < 0 ? [] : [{ t: 'note', i: full, d: 1 }])]);
}

function invariant({ g }) {
  const G = geom(g);
  if (g.cells.some((d, i) => (isGiven(g, i) && d !== g.givens[i]) || (isHinted(g, i) && d !== g.solution[i]))) return 'a fixed cell changed';
  if (g.cells.some((d, i) => d && g.notes[i])) return 'notes under a digit';
  if (g.cells.some(d => d < 0 || d > G.n) || g.notes.some(m => m & ~G.all)) return 'a digit off the board';
  if (score(g) < 0 || score(g) > 100 || (g.gaveUp && score(g))) return `score ${score(g)}`;
  if (counts(g).reduce((a, b) => a + b, 0) !== g.cells.filter(Boolean).length) return 'the digit counts';
  const right = g.cells.every((d, i) => d === g.solution[i]);
  if (!g.gaveUp && g.done !== right) return g.done ? 'done with a board that is not the solution' : 'the solution does not end the game';
  if (right && (wrong(g).size || conflicts(g).size)) return 'the solution shows in red';
  return '';
}

const t0 = Date.now();
let actions = 0, games = 0;
for (const [level, n] of Object.entries(GAMES)) {
  const res = fuzz({
    games: n, seed: `sudoku-fuzz-${level}`, start: start(level), legal, step, invariant, illegal, maxSteps: 400,
    finalCheck: ({ g }) => { const { count, solution } = solve(g.givens); return !g.done ? 'stuck' : count !== 1 || solution.join() !== g.solution.join() ? 'not a single solution' : ''; },
  });
  actions += res.actions; games += res.games;
}
// Kept from the first run (rule 10): Undo left out the notes the digit had cleared around it (seed sudoku-fuzz-easy-1)
{
  const play = (g, ...as) => as.reduce((s, a) => PLAY[a.t](s, a), g);
  const s = replay({ seed: 'sudoku-fuzz-easy-1', actions: [{ t: 'note', i: 11, d: 3 }], start: () => start('easy')().g, step: play });
  const after = play(s, { t: 'digit', i: 17, d: 3 });
  assert.equal(after.notes[11], 0, 'the digit clears the note next to it');
  assert.deepEqual(undo(after).notes, s.notes, 'undo writes the note back');
  // …but not over a hint given since: its cell stays as the hint left it
  const hinted = undo(useHint(after, 11));
  assert.deepEqual([hinted.cells[17], hinted.cells[11], hinted.notes[11]], [0, s.solution[11], 0]);
}
console.log(`✓ Sudoku fuzz: ${games} random boards, ${actions} actions, every invariant holds (${Date.now() - t0} ms)`);
