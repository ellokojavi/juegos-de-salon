// Tango fuzzing (docs/REPLAY.md): random boards, taps, hints, undos and clears.
// Usage: node public/cup/games/tango/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { random } from '../../../assets/js/azar.js';
import { BORRAR, DESHACER, RENDIRSE, LUNA, SOL, VACIO, esDada, estado, generar, pista, puntaje, resolver, violaciones } from './engine.js';

const GAMES = 50;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];

function start() {
  const p = generar(`F${int(1e9)}`, 1 + int(7));
  // `wander`: how many careless plays before the player goes for the solution; `boards`, what Undo goes back to
  const s = { p, plays: [], boards: [], wander: int(60) };
  return { ...s, v: estado(p, []) };
}

function legal(s) {
  const { p, v, plays, wander } = s;
  if (v.fin) return [];
  const free = [...v.g.keys()].filter(i => !esDada(p, i) && !v.fijas.has(i));
  if (plays.length >= wander) return [pick(free.filter(i => v.g[i] !== p.sol[i]))];
  const out = Array.from({ length: 12 }, () => pick(free));
  out.push({ h: pista(p, v.g, v.fijas) }, BORRAR);
  if (v.deshacibles) out.push(DESHACER, DESHACER, DESHACER);
  if (random() < 0.02) out.push(RENDIRSE);
  return out;
}

function step(s, a) {
  const { p, v } = s;
  // The page switches these buttons off: a given, a hinted cell, nothing to undo, a finished board
  if (v.fin || (Number.isInteger(a) && (esDada(p, a) || v.fijas.has(a))) || (a === DESHACER && !v.deshacibles)) return s;
  const plays = [...s.plays, a], next = { ...s, plays, v: estado(p, plays) };
  if (a === DESHACER) {
    next.boards = s.boards.slice(0, -1);
    // Undo gives back the board before that tap, with what hints revealed since still in place
    const want = s.boards.at(-1).map((x, i) => (v.fijas.has(i) ? p.sol[i] : x));
    assert.deepEqual(next.v.g, want, 'undo did not give the board back');
  } else if (!a.h && a.h !== 0) next.boards = [...s.boards, v.g];
  return next;
}

function invariant({ p, v }) {
  if (v.g.length !== p.n ** 2 || v.g.some(x => ![VACIO, SOL, LUNA].includes(x))) return 'a cell that is no sun, moon or empty';
  if (Object.entries(p.dadas).some(([i, x]) => v.g[i] !== x)) return 'a given changed';
  if ([...v.fijas].some(i => v.g[i] !== p.sol[i])) return 'a hinted cell changed';
  if (v.fin !== v.g.every((x, i) => x === p.sol[i])) return 'finished with a board that is not the solution (or not finished with it)';
  const score = puntaje(v);
  if (v.fin && !v.rendido ? score < 10 || score > 100 : score !== 0) return `score ${score}`;
  if (v.fijas.size !== v.pistas && !v.rendido) return `${v.pistas} hints, ${v.fijas.size} cells`;
  if (!v.fin && pista(p, v.g, v.fijas) < 0) return 'no hint to give on an open board';
  return '';
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'tango-fuzz', start, legal, step, invariant, maxSteps: 400,
  illegal: ({ p, v }) => pick([...Object.keys(p.dadas).map(Number), ...v.fijas]) ?? null,
  finalCheck: ({ p, v }) => (!v.fin ? 'stuck' : resolver(p) !== 1 ? 'more than one solution' : violaciones(p, p.sol).size ? 'the solution breaks a rule' : ''),
});
assert.equal(res.games, GAMES);
console.log(`✓ Tango fuzz: ${GAMES} random boards, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
