// Memorice fuzzing (docs/REPLAY.md): random games of good and bad memory, up to the hardest boards.
// Usage: node public/cup/games/memory/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { random } from '../../../assets/js/azar.js';
import { LIFE_EVERY, LIVES, LIVES_TRIAL, MAX_SIZE, POINTS_PER_ROUND, currentRound, dayScore, endRound, newGame, newPlay, score, tap } from './engine.js';

const GAMES = 250;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];

function start() {
  const g = { ...newGame(`F${int(1e9)}`), lives: random() < 0.2 ? LIVES_TRIAL : LIVES };
  return { g, play: newPlay(currentRound(g)), miss: pick([0.01, 0.05, 0.3]), over: false, log: [] };
}

function legal({ g, play, miss, over }) {
  if (over) return [];
  const { board, ask } = play.round, left = ask.cells.filter(c => !play.found.includes(c));
  // After 80 rounds even the best memory gives out, so every game ends
  if (random() > miss && g.tries < 80) return [{ i: pick(left) }];
  return [{ i: pick([...board.keys()].filter(i => !ask.cells.includes(i))) }, { timeout: true }];
}

function step(s, a) {
  const play = { ...s.play, found: [...s.play.found] };
  const r = a.timeout ? 'miss' : tap(play, a.i);
  if (r === 'again') { assert.deepEqual(play, s.play); return s; }
  if (r === 'hit') return { ...s, play };
  const g = { ...s.g }, { over, life } = endRound(g, r === 'clear');
  assert.equal(g.lives, s.g.lives + (life ? 1 : 0) - (r === 'miss' ? 1 : 0));
  assert.ok(score(g) - score(s.g) === (r === 'clear' ? POINTS_PER_ROUND : 0));
  return { ...s, g, over, log: [...s.log, r === 'clear'], play: over ? play : newPlay(currentRound(g)) };
}

function invariant({ g, play, over, log }) {
  if (g.lives < 0 || g.lives > LIVES || over !== (g.lives === 0)) return `${g.lives} lives`;
  if (g.score !== log.filter(Boolean).length || g.misses !== log.length - g.score || g.tries !== log.length) return 'the counts';
  if (g.level !== g.score + 1) return `level ${g.level} after ${g.score} rounds`;
  if (g.streak !== log.length - 1 - log.lastIndexOf(false)) return `streak ${g.streak} (a life every ${LIFE_EVERY})`;
  if (dayScore(score(g)) < 0 || dayScore(score(g)) > 100) return 'the day score';
  // The board can always be played: every copy of the picture asked for is on it, and something else is too or it is empty
  const { board, ask, groups, size, showMs, tapMs } = play.round;
  if (size > MAX_SIZE || board.length !== size ** 2) return `a board of ${board.length} tiles`;
  if (!ask.cells.length || ask.cells.some(i => board[i] !== ask.sprite) || board.filter(x => x === ask.sprite).length !== ask.cells.length) return 'the copies asked for';
  if (groups.some(x => board.filter(y => y === x.sprite).length !== x.count) || new Set(groups.map(x => x.sprite)).size !== groups.length) return 'the groups';
  if (board.filter(Boolean).length !== play.round.tiles) return 'the tiles with a picture';
  return showMs < 800 || tapMs < 2500 ? `${showMs} ms to look, ${tapMs} to tap` : '';
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'memory-fuzz', start, legal, step, invariant, maxSteps: 400,
  illegal: ({ play }) => (play.found.length ? { i: pick(play.found) } : null),
  finalCheck: ({ over, g }) => (!over ? 'stuck' : JSON.stringify(currentRound(g)) !== JSON.stringify(currentRound({ ...g })) ? 'the same seed, another board' : ''),
});
assert.equal(res.games, GAMES);
console.log(`✓ Memorice fuzz: ${GAMES} random games, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
