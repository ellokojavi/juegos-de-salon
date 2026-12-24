// Agents fuzzing (docs/REPLAY.md): random boards in every language and audience, and random guesses.
// Usage: node public/cup/games/agents/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../../../tools/fuzz/fuzz.mjs';
import { random } from '../../../assets/js/azar.js';
import { AUDIENCIAS } from '../audiencia.js';
import { AGENTES, MAZOS, NEUTRALES, estado, generarDia, mazoPara, puntaje, tarjeta } from './engine.js';

const GAMES = 600;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];

function start() {
  const lang = pick(Object.keys(MAZOS)), aud = pick([null, ...AUDIENCIAS]), ensayo = random() < 0.15;
  const t = generarDia(`F${int(1e9)}`, 1 + int(7), { lang, aud, ensayo });
  return { t, lang, aud, ensayo, plays: [], know: random(), v: estado(t, []) };
}

function legal({ t, v, know }) {
  if (v.fin) return [];
  const left = [...t.cartas.keys()].filter(i => !v.tocadas.has(i)), mine = left.filter(i => t.cartas[i].p === v.actual);
  return [{ i: random() < know ? pick(mine) : pick(left) }, { i: pick(left) }, ...(random() < 0.3 ? [{ pasar: true }] : [])];
}

function step(s, a) {
  const plays = [...s.plays, a], v = estado(s.t, plays);
  if (v.actual === s.v.actual && v.tocadas.size === s.v.tocadas.size) return s;
  if (a.pasar) assert.equal(v.tocadas.size, s.v.tocadas.size);
  else if (s.t.cartas[a.i].tipo !== 'agente') assert.notEqual(v.actual, s.v.actual, 'a miss did not cut the clue');
  return { ...s, plays, v };
}

function invariant({ t, v }) {
  const touched = tipo => t.cartas.filter((c, i) => c.tipo === tipo && v.tocadas.has(i)).length;
  if (v.encontrados !== touched('agente') || v.neutrales !== touched('neutral') || v.asesino !== !!touched('asesino')) return 'the counts';
  const s = puntaje(v);
  if (!Number.isInteger(s) || s < 0 || s > 100 || (s === 100) !== (v.encontrados === v.total && !v.neutrales && !v.asesino)) return `score ${s}`;
  if (v.encontrados === v.total && !v.fin) return 'every agent found and it goes on';
  // There is always something to find for the clue on the table
  return v.fin ? '' : v.faltan > 0 && v.faltan <= t.pistas[v.actual].n ? '' : `${v.faltan} missing of clue ${v.actual}`;
}

function finalCheck({ t, v, lang, aud, ensayo }) {
  if (!v.fin) return 'stuck';
  const deck = mazoPara(lang, aud), clue = p => deck.find(x => x.pista === t.pistas[p].pista), words = t.cartas.map(c => c.w);
  if (new Set(words).size !== words.length || t.pistas.some(p => words.includes(p.pista))) return 'a word twice, or a clue on its own board';
  if (!ensayo && (v.total !== AGENTES || t.cartas.filter(c => c.tipo === 'neutral').length !== NEUTRALES)) return `${v.total} agents`;
  if (t.cartas.filter(c => c.tipo === 'asesino').length !== 1) return 'the assassin';
  for (const c of t.cartas) {
    const goes = t.pistas.map((_, p) => p).filter(p => clue(p).si.includes(c.w));
    if (goes.join() !== (c.tipo === 'agente' ? String(c.p) : '')) return `${c.w} (${c.tipo}) goes with the clues ${goes}`;
    if (c.tipo !== 'agente' && !clue(c.tienta).casi.includes(c.w)) return `${c.w} tempts nobody`;
  }
  return [...tarjeta(t, v).replace(/\n/g, '')].length === t.cartas.length ? '' : 'the share card';
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'agents-fuzz', start, legal, step, invariant, finalCheck, maxSteps: 30,
  illegal: ({ v, t }) => pick([{ i: t.cartas.length }, { i: -1 }, ...[...v.tocadas].map(i => ({ i }))]),
});
assert.equal(res.games, GAMES);
console.log(`✓ Agents fuzz: ${GAMES} random boards, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
