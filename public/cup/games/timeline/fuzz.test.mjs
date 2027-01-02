// Línea Relámpago fuzzing (docs/REPLAY.md): the ten cards of random days, in every deck, language and
// audience, placed right and wrong. Usage: node public/cup/games/timeline/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { random } from '../../../assets/js/azar.js';
import { DECKS } from '../../../timeline/decks/index.js';
import { AUDIENCIAS } from '../audiencia.js';
import { CARTAS, correcto, estado, generar, huecoCorrecto, puntaje } from './engine.js';

const GAMES = 300;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];

function start() {
  const p = generar(`F${int(1e9)}`, 1 + int(7), { lang: pick(['es', 'en', 'pt']), aud: pick([null, ...AUDIENCIAS]), tema: random() < 0.5 ? pick(DECKS).id : undefined });
  return { p, plays: [], know: random(), v: estado(p, []) };
}
const legal = ({ v, know }) => v.mano.map(c => ({ c: c.id, at: random() < know ? huecoCorrecto(v.linea, c) : int(v.linea.length + 1) }));

function step(s, a) {
  const plays = [...s.plays, a], v = estado(s.p, plays), card = s.v.mano.find(c => c.id === a.c);
  if (!card) { assert.deepEqual(v, s.v); return s; }
  // Right only where it fits, and in one slot only: no two cards share a year
  assert.equal(v.marcas.at(-1), a.at === huecoCorrecto(s.v.linea, card));
  return { ...s, plays, v };
}

function invariant({ p, v }) {
  if (p.mano.length !== CARTAS - 1) return `${p.mano.length} cards to place`;
  if (v.linea.some((c, i) => i && v.linea[i - 1].year >= c.year)) return 'the line is out of order';
  if (v.linea.length + v.mano.length !== CARTAS) return 'a card lost';
  if (v.mano.some(c => v.linea.reduce((n, _, at) => n + correcto(v.linea, c, at), +correcto(v.linea, c, v.linea.length)) !== 1)) return 'a card with no slot, or two';
  if ([p.base, ...p.mano].some(c => !c.texto)) return 'a card with no text';
  const s = puntaje(v);
  return s < 0 || s > 100 || (v.fin && (s === 100) !== v.marcas.every(Boolean)) ? `score ${s}` : '';
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'cup-timeline-fuzz', start, legal, step, invariant, maxSteps: CARTAS,
  illegal: ({ v, p }) => ({ c: pick([p.base.id, 'none', ...v.historia.map(h => h.carta.id)]), at: 0 }),
  finalCheck: ({ v }) => (v.fin ? '' : 'stuck'),
});
assert.equal(res.games, GAMES);
console.log(`✓ Línea Relámpago fuzz: ${GAMES} random days, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
