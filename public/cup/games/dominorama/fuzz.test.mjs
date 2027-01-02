// Dominorama fuzzing (docs/REPLAY.md): random boards of the three levels, dominoes laid, moved and taken
// off, and the help. The hard boards take 60 ms each to build, so few are played.
// Usage: node public/cup/games/dominorama/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { random } from '../../../assets/js/azar.js';
import { ayudar, estadoZonas, generar, lleno, lugar, nuevaPartida, ocupacion, poner, resolver, resuelto, sacar, unida, valores } from './engine.js';

const GAMES = { facil: 40, medio: 25, dificil: 6 };
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];

const start = nivel => () => ({ p: nuevaPartida(generar(`F${int(1e9)}`, nivel)), n: 0, wander: int(40) });

function legal({ p, n, wander }) {
  if (resuelto(p)) return [];
  if (n >= wander) return [{ help: true }];
  const out = Array.from({ length: 8 }, () => ({ f: int(p.puestas.length), i: int(p.t.celdas.length), turn: int(4) }))
    .filter(a => fits(p, a));
  p.puestas.forEach((s, f) => { if (s) out.push({ off: f }); });
  if (random() < 0.05 || !out.length) out.push({ help: true });
  return out;
}

/** Would this domino change the board there? Worked out by hand: both cells exist and hold no other one. */
function fits(p, { f, i, turn }) {
  const at = lugar(p.t, i, turn), v = ocupacion(p), was = p.puestas[f];
  return !!at && [at.a, at.b].every(c => v[c] < 0 || v[c] === f) && !(was?.a === at.a && was?.b === at.b);
}

function step(s, a) {
  // The engine changes the game it is given, so each step plays on a copy
  const p = { ...s.p, puestas: [...s.p.puestas] }, next = { ...s, p, n: s.n + 1 };
  if (a.help) {
    const f = ayudar(p), right = p.t.solucion.find(x => x.f === f);
    assert.deepEqual(p.puestas[f], { a: right.a, b: right.b }, 'the help put a domino out of its place');
    assert.equal(p.ayudas, s.p.ayudas + 1);
    return next;
  }
  if ('off' in a) { sacar(p, a.off); return next; }
  const r = poner(p, a.f, lugar(p.t, a.i, a.turn));
  if (r.ok) return next;
  assert.deepEqual(p, s.p, 'a domino refused changed the board');
  return s;
}

function illegal({ p }) {
  const laid = [...p.puestas.keys()].filter(f => p.puestas[f]);
  const out = { f: int(p.puestas.length), i: p.t.celdas.findIndex(c => c.c === p.t.ancho - 1), turn: 0 };
  if (!laid.length || laid.length === p.puestas.length) return out;
  const on = p.puestas[pick(laid)], f = pick([...p.puestas.keys()].filter(k => !p.puestas[k]));
  return pick([out, ...[0, 1, 2, 3].map(turn => ({ f, i: on.a, turn }))]);
}

function invariant({ p }) {
  const { t } = p, v = valores(p), laid = p.puestas.filter(Boolean);
  if (v.filter(x => x !== null).length !== 2 * laid.length) return 'two dominoes on the same cell';
  if (laid.some(({ a, b }) => Math.abs(t.celdas[a].r - t.celdas[b].r) + Math.abs(t.celdas[a].c - t.celdas[b].c) !== 1)) return 'a domino broken in two';
  if (estadoZonas(p).some((x, k) => (x === null) !== t.zonas[k].celdas.some(i => v[i] === null))) return 'a zone judged before it is full';
  if (resuelto(p) && !lleno(p)) return 'solved with cells left';
  return '';
}

function finalCheck({ p }) {
  const { t } = p, sols = resolver(t, 2);
  if (sols.length !== 1) return `${sols.length} solutions`;
  if (valores(p).join() !== sols[0].join()) return 'solved with other pips than the only solution';
  if (t.zonas.flatMap(z => z.celdas).sort((a, b) => a - b).join() !== [...t.celdas.keys()].join()) return 'a cell in no zone or in two';
  if (t.zonas.some(z => !unida(t.celdas, z.celdas))) return 'a zone in two pieces';
  if (new Set(t.fichas.map(f => [...f].sort().join())).size !== t.fichas.length) return 'the same domino twice';
  return '';
}

const t0 = Date.now();
let actions = 0, games = 0;
for (const [nivel, n] of Object.entries(GAMES)) {
  const res = fuzz({ games: n, seed: `dominorama-fuzz-${nivel}`, start: start(nivel), legal, step, invariant, illegal, finalCheck, maxSteps: 60 });
  actions += res.actions; games += res.games;
}
console.log(`✓ Dominorama fuzz: ${games} random boards, ${actions} actions, every invariant holds (${Date.now() - t0} ms)`);
