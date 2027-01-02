// Queens fuzzing (docs/REPLAY.md): random boards, taps, long presses, drags of X, undos and clears.
// Usage: node public/cup/games/queens/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { random } from '../../../assets/js/azar.js';
import { pasos } from '../deshacer.js';
import { BORRAR, RENDIRSE, MARCA, REINA, VACIO, conflictos, estado, generar, puntaje, resolver, toque, toqueLargo } from './engine.js';

const GAMES = 60;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];

function start() {
  const p = generar(`F${int(1e9)}`, 1 + int(7));
  // An action is a gesture: one tap, or a drag that marks several cells, undone as one (deshacer.js)
  return { p, plays: [], undo: pasos(), boards: [], wander: int(60), v: estado(p, []) };
}

function legal({ p, plays, boards, wander, v }) {
  if (v.fin) return [];
  const cells = p.n ** 2, queen = r => r * p.n + p.sol[r];
  if (plays.length >= wander) {
    // To the solution: a wrong queen off, a right one on (a tap goes empty → queen → X → empty)
    const wrong = [...v.marcas.keys()].filter(i => (v.marcas[i] === REINA) !== (i === queen(Math.floor(i / p.n))));
    return [[toque(pick(wrong))]];
  }
  const out = [...Array.from({ length: 8 }, () => [toque(int(cells))]), [toqueLargo(int(cells))]];
  const row = int(p.n);
  out.push(Array.from({ length: p.n }, (_, c) => row * p.n + c).filter(i => v.marcas[i] === VACIO).map(toqueLargo));
  if (boards.length) out.push('undo', 'undo');
  if (random() < 0.1) out.push([BORRAR]);
  if (random() < 0.02) out.push([RENDIRSE]);
  return out.filter(a => a.length);
}

function step(s, a) {
  if (s.v.fin || (a === 'undo' && !s.boards.length)) return s;
  if (a === 'undo') {
    const plays = s.undo.deshacer(s.plays), v = estado(s.p, plays);
    assert.deepEqual(v.marcas, s.boards.at(-1), 'undo did not give the board back');
    return { ...s, plays, v, boards: s.boards.slice(0, -1) };
  }
  s.undo.abrir(s.plays.length);
  const plays = [...s.plays, ...a];
  return { ...s, plays, v: estado(s.p, plays), boards: [...s.boards, s.v.marcas] };
}

function invariant({ p, v }) {
  if (v.marcas.length !== p.n ** 2 || v.marcas.some(x => ![VACIO, MARCA, REINA].includes(x))) return 'a cell with something else';
  const queens = [...v.marcas.keys()].filter(i => v.marcas[i] === REINA);
  const solved = queens.length === p.n && queens.every((i, r) => i === r * p.n + p.sol[r]);
  if (v.fin !== solved) return solved ? 'the solution does not finish the board' : 'finished with something that is not the solution';
  if (puntaje({ ...v, ms: int(600000) }) < (v.fin && !v.rendido ? 10 : 0)) return 'score';
  if (!v.fin && puntaje({ ...v, ms: 1 }) !== 0) return 'points before the end';
  if (v.rendido) return '';
  // The queens in red are those with another in their row, column or zone, or next to them
  const at = i => [Math.floor(i / p.n), i % p.n];
  const red = queens.filter(i => queens.some(j => {
    const [r, c] = at(i), [r2, c2] = at(j);
    return i !== j && (r === r2 || c === c2 || p.zonas[i] === p.zonas[j] || Math.hypot(r - r2, c - c2) < 2);
  }));
  if (red.join() !== [...v.conflictos].sort((a, b) => a - b).join()) return `in red ${[...v.conflictos]}, should be ${red}`;
  return '';
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'queens-fuzz', start, legal, step, invariant, maxSteps: 400,
  illegal: s => (s.boards.length ? null : 'undo'),
  finalCheck: ({ p, v }) => {
    const sol = Array(p.n ** 2).fill(VACIO); p.sol.forEach((c, r) => { sol[r * p.n + c] = REINA; });
    return !v.fin ? 'stuck' : resolver(p) !== 1 ? 'more than one solution' : conflictos(p, sol).size ? 'the solution clashes' : new Set(p.zonas).size !== p.n ? 'zones' : '';
  },
});
assert.equal(res.games, GAMES);
console.log(`✓ Queens fuzz: ${GAMES} random boards, ${res.actions} gestures, every invariant holds (${Date.now() - t0} ms)`);
