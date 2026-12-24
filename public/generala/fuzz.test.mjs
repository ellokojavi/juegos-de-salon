// Generala fuzzing (docs/REPLAY.md): random games of 1 to 6 players, every roll and every box.
// Usage: node public/generala/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../tools/fuzz/fuzz.mjs';
import { random } from '../assets/js/azar.js';
import { CATEGORIAS, TIROS, VALOR, buildState, esGenerala, tirar, writeDice, writeKeep } from './engine.js';

const GAMES = 150;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];
const build = s => buildState({ players: s.players, config: s.config, plays: s.plays });

function start() {
  const s = { players: ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, 1 + int(6)), config: { servidaGana: random() < 0.5 }, plays: [] };
  return { ...s, v: build(s) };
}

/** A roll that keeps some dice: often the most repeated face, so full houses and generalas do come up. */
function rolled(v) {
  if (!v.tiro) return { t: 'roll', from: v.current, d: writeDice(random() < 0.05 ? Array(5).fill(1 + int(6)) : tirar(null, null, random)) };
  const face = pick(v.dados);
  const keep = v.dados.map(d => (random() < 0.7 ? d === face : random() < 0.4));
  if (keep.every(Boolean)) keep[int(5)] = false;
  return { t: 'roll', from: v.current, k: writeKeep(keep), d: writeDice(tirar(v.dados, keep, random)) };
}

function legal(s) {
  const v = s.v;
  if (v.done) return [];
  const out = [];
  if (v.tiro < TIROS) out.push(rolled(v));
  // As many copies of the roll as boxes, so a turn does not always stop at the first throw
  if (v.tiro) out.push(...out, ...out, { t: 'score', from: v.current, c: pick(Object.keys(v.opciones)) });
  return out;
}

function step(s, a) {
  const next = { ...s, plays: [...s.plays, a] };
  next.v = build(next);
  if (JSON.stringify(next.v) === JSON.stringify(s.v)) return s;
  if (a.t === 'score') {
    // What the card showed for that box is what it wrote
    assert.equal(next.v.last.pts, s.v.opciones[a.c], `${a.c} showed ${s.v.opciones[a.c]} and scored ${next.v.last.pts}`);
    assert.equal(next.v.st[a.from].total, s.v.st[a.from].total + next.v.last.pts);
  }
  return next;
}

function illegal(s) {
  const v = s.v, from = v.current;
  const used = Object.keys(v.st[from].tarjeta);
  const bad = [{ t: 'score', from: 'Z', c: '1' }, { t: 'roll', from, d: '12' }, { t: 'roll', from, d: '12347' }];
  if (s.players.length > 1) bad.push({ t: 'roll', from: s.players.find(p => p !== from), d: '12345' });
  if (used.length) bad.push({ t: 'score', from, c: pick(used) });
  if (!v.tiro) bad.push({ t: 'score', from, c: '1' });
  else {
    const other = v.dados.map(d => (d % 6) + 1);
    bad.push({ t: 'roll', from, k: '11111', d: writeDice(v.dados) }, { t: 'roll', from, k: '10000', d: writeDice(other) }, { t: 'score', from, c: 'yahtzee' });
  }
  if (v.tiro === TIROS) bad.push({ t: 'roll', from, k: '00000', d: '12345' });
  return pick(bad);
}

const fits = (c, pts) => (c in VALOR ? [0, VALOR[c].normal, VALOR[c].servida].includes(pts) : pts % Number(c) === 0 && pts >= 0 && pts <= 5 * Number(c));

function invariant({ v, players }) {
  const turns = players.map(p => v.st[p].turnos);
  if (Math.max(...turns) - Math.min(...turns) > 1) return `turns ${turns}`;
  for (const p of players) {
    const { tarjeta, total, turnos } = v.st[p];
    const boxes = Object.entries(tarjeta);
    if (boxes.length !== turnos) return `${p} filled ${boxes.length} boxes in ${turnos} turns`;
    if (total !== boxes.reduce((n, [, pts]) => n + pts, 0) || total > 360) return `${p} total ${total}`;
    const odd = boxes.find(([c, pts]) => !fits(c, pts));
    if (odd) return `${p} ${odd.join(' = ')}`;
    if (tarjeta.doble > 0 && !(tarjeta.generala > 0)) return `${p} a double generala without the first`;
  }
  if (v.tiro < 0 || v.tiro > TIROS || (v.tiro === 0) !== (v.dados === null)) return `throw ${v.tiro}`;
  if (!v.done) return v.winners.length ? 'a winner before the end' : '';
  if (v.servida) return players.length > 1 && esGenerala(v.servida.dados) && v.winners.join() === v.servida.by ? '' : 'the served generala';
  if (turns.some(n => n !== CATEGORIAS.length)) return 'over with boxes left';
  const best = Math.max(...players.map(p => v.st[p].total));
  return v.winners.join() === players.filter(p => v.st[p].total === best).join() ? '' : `winners ${v.winners}`;
}

const t0 = Date.now();
const res = fuzz({ games: GAMES, seed: 'generala-fuzz', start, legal, step, illegal, invariant, maxSteps: 6 * 11 * 4 + 1, finalCheck: s => (s.v.done ? '' : 'stuck') });
assert.equal(res.games, GAMES);
console.log(`✓ Generala fuzz: ${GAMES} random games, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
