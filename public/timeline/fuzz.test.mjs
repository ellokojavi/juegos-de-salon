// Timeline fuzzing (docs/REPLAY.md): random games of 2 to 6 players in the three ways to deal (a hand
// each, a common row that refills, all on the table), every deck. Usage: node public/timeline/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../tools/fuzz/fuzz.mjs';
import { random } from '../assets/js/azar.js';
import { DECKS } from './decks/index.js';
import { HAND_SIZES, SPREAD_FACTOR, VISIBLE } from './rules.js';
import { buildState, correctSlot } from './engine.js';

const GAMES = 200;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];
const build = s => buildState({ ...s.config, moves: s.moves });

function start() {
  const handSize = pick(HAND_SIZES), way = pick(['hands', 'row', 'all']);
  const config = {
    cards: pick(DECKS).cards, seed: int(2 ** 32), players: ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, 2 + int(5)), handSize,
    shared: way !== 'hands', refill: way === 'row', visible: way === 'all' ? SPREAD_FACTOR * handSize : VISIBLE,
  };
  const s = { config, moves: [], know: random() };
  return { ...s, v: build(s) };
}

function legal({ v, know }) {
  if (v.done) return [];
  const from = v.current;
  return v.hands[from].map(card => ({ from, card, at: random() < know ? correctSlot(v.line, card, v.byId) : int(v.line.length + 1), ms: int(400000) }));
}

/** The page lets a play in as its `apply` does: in turn, with a card in hand, in a slot of the line. */
function step(s, a) {
  const { v } = s;
  if (v.done || v.current !== a.from || !v.hands[a.from]?.includes(a.card) || !(a.at >= 0 && a.at <= v.line.length)) return s;
  const next = { ...s, moves: [...s.moves, a] };
  next.v = build(next);
  return next;
}

function invariant({ v, config, moves }) {
  const { players, cards, shared, handSize } = config;
  if (v.line.some((c, i) => i && v.byId[v.line[i - 1]].year > v.byId[c].year)) return 'the line is out of order';
  const held = shared ? v.table : players.flatMap(p => v.hands[p]), discarded = v.history.filter(h => !h.ok).map(h => h.card);
  const seen = [...v.line, ...held, ...discarded];
  if (new Set(seen).size !== seen.length || seen.length + v.poolLeft !== cards.length) return `${seen.length} cards seen and ${v.poolLeft} left, of ${cards.length}`;
  if (v.history.length !== moves.length) return 'a play lost';
  for (const p of players) {
    if (v.scores[p] !== v.history.filter(h => h.from === p && h.ok).length) return `${p} score`;
    if (!shared && v.poolLeft && v.hands[p].length + v.scores[p] !== handSize) return `${p} holds ${v.hands[p].length} cards with ${v.scores[p]} placed`;
    if (!v.done && !v.hands[p].length && p === v.current) return `${p} has to play and holds nothing`;
  }
  // A wrong card always went somewhere it does fit
  if (v.history.some(h => h.correctBetween.some((c, k) => c && (k ? v.byId[c].year < h.year : v.byId[c].year > h.year)))) return 'the slot shown as right is not';
  if (!v.done) return v.current === players[moves.length % players.length] ? '' : `turn of ${v.current}`;
  const best = Math.max(...players.map(p => v.scores[p]));
  if (!v.winner.length || (shared && v.winner.some(p => v.scores[p] !== best && v.scores[p] < handSize))) return `winner ${v.winner}`;
  // The round is played out: everyone had as many turns, unless the table ran out
  return moves.length % players.length === 0 || (shared && !v.table.length) ? '' : 'over in the middle of a round';
}

const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'timeline-fuzz', start, legal, step, invariant, maxSteps: 400,
  illegal: ({ v, config }) => {
    const from = v.current, card = v.hands[from][0];
    return pick([{ from: config.players.find(p => p !== from), card, at: 0 }, { from, card: v.line[0], at: 0 }, { from, card, at: v.line.length + 1 }, { from, card, at: -1 }]);
  },
  finalCheck: ({ v }) => (v.done ? '' : 'stuck'),
});
assert.equal(res.games, GAMES);
console.log(`✓ Timeline fuzz: ${GAMES} random games, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
