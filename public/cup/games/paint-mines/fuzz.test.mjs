// Paint Mines fuzzing (docs/REPLAY.md): random boards of both variants, right and wrong paint, hints,
// giving up. Usage: node public/cup/games/paint-mines/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { random } from '../../../assets/js/azar.js';
import { VARIANTES, ayuda, estado, generarDia, puntaje, resolver } from './engine.js';

const GAMES = 120;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];

function start() {
  const t = generarDia(`F${int(1e9)}`, 1 + int(7), { variante: pick(VARIANTES), ensayo: random() < 0.2 });
  return { t, plays: [], miss: random() * 0.5, v: estado(t, []) };
}
const open = ({ t, v }) => [...t.sol.keys()].filter(i => !v.conocidas.has(i));

function legal(s) {
  const { t, v, miss } = s;
  if (v.terminado) return [];
  const i = pick(open(s)), others = [...Array(t.colores + 1).keys()].filter(c => c !== t.sol[i]);
  if (random() < 0.05) return [{ ayuda: true, c: ayuda(t.sol, v.conocidas).celda }];
  if (random() < 0.005) return [{ rendido: true }];
  return [{ i, color: random() < miss ? pick(others) : t.sol[i] }];
}

function step(s, a) {
  const plays = [...s.plays, a], v = estado(s.t, plays);
  if (JSON.stringify([...v.conocidas, ...v.errores, v.ayudas, v.pagada, v.terminado]) === JSON.stringify([...s.v.conocidas, ...s.v.errores, s.v.ayudas, s.v.pagada, s.v.terminado])) return s;
  const [was, is] = [puntaje(s.v), puntaje(v)];
  if (!a.rendido) assert.ok(is <= was, `the score went up, ${was} → ${is}`);
  return { ...s, plays, v };
}

function invariant(s) {
  const { t, v } = s;
  if (t.dadas.some(i => !v.conocidas.has(i))) return 'a given is hidden';
  if (v.fin !== (open(s).length === 0)) return 'the end';
  if (v.avance < 0 || v.avance > 1) return `progress ${v.avance}`;
  const score = puntaje(v);
  if (!Number.isInteger(score) || score < 0 || score > 100) return `score ${score}`;
  if ([...v.errores].some(i => !v.conocidas.has(i))) return 'a mistake on a hidden cell';
  if (v.terminado) return '';
  // The board never needs a guess: there is always a hint, of an open cell and explained by known ones
  const h = ayuda(t.sol, v.conocidas);
  if (!h || v.conocidas.has(h.celda) || h.por.some(i => !v.conocidas.has(i)) || !h.por.length) return `hint ${JSON.stringify(h)}`;
  return '';
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'paint-mines-fuzz', start, legal, step, invariant, maxSteps: 200,
  illegal: ({ v }) => pick([{ i: pick([...v.conocidas]), color: int(3) }, { i: -1, color: 1 }, { i: 49, color: 1 }]),
  finalCheck: ({ t, v }) => {
    const known = resolver(t.sol, t.dadas);
    return !v.terminado ? 'stuck' : known.size !== t.sol.length || [...known].some(([i, c]) => t.sol[i] !== c) ? 'not solved by logic' : '';
  },
});
assert.equal(res.games, GAMES);
console.log(`✓ Paint Mines fuzz: ${GAMES} random boards, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
