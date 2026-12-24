// Zip fuzzing (docs/REPLAY.md): random boards of both modes, the line growing, crossing itself and cut
// back. The biggest boards take over 100 ms each to build, so they are left to their unit test.
// Usage: node public/cup/games/zip/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { random } from '../../../assets/js/azar.js';
import { adyacentes, bloqueos, estado, generar, puedeIr, resolver, ultimoNumero } from './engine.js';

const GAMES = 90;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];

function start() {
  const [n, muros] = pick([[4, 0], [4, 0], [5, 0], [5, 0], [6, 9], [6, 13]]);
  const p = generar(`F${int(1e9)}`, 1 + int(7), { n, muros });
  return { p, line: [p.sol[0]], moves: 0, wander: int(80), v: estado(p, [p.sol[0]]) };
}

function legal({ p, line, moves, wander, v }) {
  if (v.fin) return [];
  const on = [...Array(p.n ** 2).keys()].filter(i => puedeIr(p, line, i));
  if (moves < wander) return [...on, ...on, ...(line.length > 1 ? [{ cut: 1 + int(line.length - 1) }] : [])];
  const good = line.findIndex((c, k) => c !== p.sol[k]);
  return good < 0 ? [p.sol[line.length]] : [{ cut: good }];
}

function step(s, a) {
  const line = typeof a === 'number' ? [...s.line, a] : s.line.slice(0, a.cut), v = estado(s.p, line);
  if (!v.trazo.length) return s;   // the engine refuses the whole line, so the page keeps the one it had
  return { ...s, line, v, moves: s.moves + 1 };
}

function illegal({ p, line }) {
  const all = [...Array(p.n ** 2).keys()], near = all.filter(i => adyacentes(p.n, line.at(-1), i));
  const next = 1 + line.filter(i => p.numeros[i] !== undefined).length;
  return pick([line.at(-1), p.n ** 2, ...line.slice(0, -1), ...all.filter(i => !near.includes(i)),
    ...near.filter(i => !adyacentes(p.n, line.at(-1), i, p.muros)), ...near.filter(i => p.numeros[i] !== undefined && p.numeros[i] !== next)]);
}

function invariant({ p, line, v }) {
  if (v.trazo.join() !== line.join()) return 'a good line was dropped';
  if (new Set(line).size !== line.length) return 'the line crosses itself';
  const walls = bloqueos(p.muros);
  if (line.some((c, k) => k && (!adyacentes(p.n, line[k - 1], c) || walls.has(`${Math.min(c, line[k - 1])}-${Math.max(c, line[k - 1])}`)))) return 'the line jumps or crosses a wall';
  const seen = line.map(c => p.numeros[c]).filter(Boolean);
  if (seen.some((x, k) => x !== k + 1)) return `numbers in the order ${seen}`;
  if (v.fin !== (line.join() === p.sol.join())) return v.fin ? 'finished with a line that is not the solution' : 'the solution does not finish the board';
  const last = seen.at(-1) === ultimoNumero(p) && !v.fin;
  return v.faltan === (last ? p.n ** 2 - line.length : 0) ? '' : `${v.faltan} left`;
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'zip-fuzz', start, legal, step, invariant, illegal, maxSteps: 200,
  finalCheck: ({ p, v }) => (!v.fin ? 'stuck' : resolver(p) !== 1 ? 'more than one solution' : ''),
});
assert.equal(res.games, GAMES);
console.log(`✓ Zip fuzz: ${GAMES} random boards, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
