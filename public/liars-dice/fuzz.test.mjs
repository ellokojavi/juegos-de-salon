// Dudo fuzzing (docs/REPLAY.md): random games of 2 to 6 players with every table rule, with the dice in the
// clear (one phone) or sealed until the reveal (a room). Usage: node public/liars-dice/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../tools/fuzz/fuzz.mjs';
import { random } from '../assets/js/azar.js';
import { PINTAS, buildState, botMove, minBid, pasaOk, writeDice } from './engine.js';

const GAMES = 100;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];
const roll = n => writeDice(Array.from({ length: n }, () => 1 + int(6)));
const build = s => buildState({ players: s.players, config: s.config, plays: s.plays });

function start() {
  const players = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, 2 + int(5));
  const traditional = random() < 0.5;
  const config = { dice: pick([5, 5, 3, 1]), calzar: random() < 0.8, turnSecs: random() < 0.2 ? 30 : 0, traditional, pasar: traditional && random() < 0.5, siciliana: traditional && random() < 0.5 };
  // `secret`: every player's dice, round by round, as only their own phone knows them in a room
  const s = { players, config, sealed: random() < 0.5, plays: [], secret: {} };
  return { ...s, v: build(s) };
}

const secretOf = (s, p) => s.secret[s.v.round][p];

function legal(s) {
  const v = s.v;
  if (v.done) return [];
  if (v.phase === 'roll') return v.waiting.map(p => ({ t: 'roll', from: p, d: roll(v.st[p].dice) }));
  if (v.phase === 'open') return v.waiting.map(p => ({ t: 'open', from: p, d: secretOf(s, p) }));
  const from = v.current;
  const out = PINTAS.map(p => ({ p, n: minBid(v.bid, p, v.rules) })).filter(b => b.n <= v.totalDice)
    .map(b => ({ t: 'bid', from, p: b.p, n: Math.min(v.totalDice, b.n + pick([0, 0, 0, 1, 2])) }));
  // The phone's own play, half of the time: whatever it chooses, the table has to accept it
  if (random() < 0.5) {
    return [{ from, ...botMove({
      myDice: secretOf(s, from).split(',').map(Number), bid: v.bid, totalDice: v.totalDice, canCalzar: v.canCalzar, rules: v.rules,
      rivales: v.alive.filter(p => p !== from).map(p => v.st[p].dice), canPass: v.canPass, passStanding: v.passStanding, rand: random,
    }) }];
  }
  if (v.bid) out.push({ t: 'dudo', from });
  if (v.canCalzar) out.push({ t: 'calza', from });
  if (v.canPass) out.push({ t: 'paso', from });
  if (s.config.turnSecs) out.push({ t: 'timeout', from, r: v.round });
  return out;
}

/** The engine drops what does not belong without a word (C-7): the derived state is the same one. */
function step(s, a) {
  const sent = a.t === 'roll' && s.sealed ? { t: 'roll', from: a.from, h: `sealed:${a.d}` } : a;
  const next = { ...s, plays: [...s.plays, sent] };
  next.v = build(next);
  if (JSON.stringify(next.v) === JSON.stringify(s.v)) return s;
  if (a.t === 'roll') next.secret = { ...s.secret, [s.v.round]: { ...s.secret[s.v.round], [a.from]: a.d } };
  return next;
}

function illegal(s) {
  const v = s.v;
  const other = pick(s.players.filter(p => p !== v.current));
  const bad = [{ t: 'bid', from: 'Z', n: 1, p: 6 }, { t: 'bid', from: other, n: v.totalDice, p: 6 }, { t: 'dudo', from: other }, { t: 'calza', from: other }];
  const out = s.players.find(p => v.st[p].out);
  if (out) bad.push({ t: 'roll', from: out, d: '1' }, { t: 'dudo', from: out });
  // (sealed, only the hash travels, so the count is checked at the reveal)
  if (v.phase === 'roll' && !s.sealed) bad.push({ t: 'roll', from: v.waiting[0], d: roll(v.st[v.waiting[0]].dice + 1) });
  if (v.phase === 'bid') {
    const from = v.current, p = pick(PINTAS);
    bad.push({ t: 'bid', from, p, n: v.totalDice + 1 }, { t: 'bid', from, p, n: 0 }, { t: 'bid', from, p: 7, n: 1 }, { t: 'bid', from, p, n: 1.5 });
    if (v.bid) bad.push({ t: 'bid', from, ...{ p: v.bid.p, n: v.bid.n } });
    else bad.push({ t: 'dudo', from }, { t: 'calza', from }, { t: 'paso', from });
    if (!v.canCalzar) bad.push({ t: 'calza', from });
    if (!v.canPass) bad.push({ t: 'paso', from });
    bad.push({ t: 'timeout', from, r: v.round + 1 });
  }
  return pick(bad);
}

/** A raise as the rules tell it: more dice, or as many of a higher face; half as many into aces, double and one more out. */
function raises(prev, b, obligada) {
  if (obligada) return b.n > prev.n;
  if (b.p === 1 && prev.p !== 1) return b.n * 2 >= prev.n;
  if (prev.p === 1 && b.p !== 1) return b.n > prev.n * 2;
  return b.n > prev.n || (b.n === prev.n && b.p > prev.p);
}

function invariant(s) {
  const v = s.v, per = s.config.dice;
  for (const p of s.players) {
    const { dice, out } = v.st[p];
    if (dice < 0 || dice > per || !Number.isInteger(dice)) return `${p} has ${dice} dice`;
    if (out !== (dice === 0)) return `${p} out=${out} with ${dice} dice`;
  }
  if (v.totalDice !== s.players.reduce((n, p) => n + v.st[p].dice, 0)) return 'the table count';
  if (v.done !== (v.alive.length === 1) || (v.done && v.winner !== v.alive[0])) return 'the end';
  if (!v.done && !v.alive.includes(v.opener)) return `${v.opener} opens and is out`;
  if (v.phase === 'bid' && !v.alive.includes(v.current)) return `turn of ${v.current}`;
  if ((v.phase === 'roll' || v.phase === 'open') && !v.waiting.length) return 'waiting for nobody';
  if (v.bids.some((b, i) => i && !raises(v.bids[i - 1], b, v.obligada))) return 'a bid that does not raise';
  if (s.config.traditional && !v.obligada && v.bids[0]?.p === 1) return 'opened in aces with the classic rules';
  if (v.bid && v.bid.n > v.totalDice) return 'a bid over the table';
  if (v.history.length !== v.round && !v.done) return 'the round number';
  return lastRound(s);
}

/** The last round, judged again from the dice everyone really had. */
function lastRound(s) {
  const e = s.v.last;
  if (!e || e.type === 'timeout') return '';
  const dice = Object.fromEntries(Object.entries(s.secret[e.n]).map(([p, d]) => [p, d.split(',').map(Number)]));
  if (JSON.stringify(Object.entries(e.dice).sort()) !== JSON.stringify(Object.entries(dice).sort())) return 'the revealed dice';
  const count = Object.values(dice).flat().filter(d => d === e.bid.p || (d === 1 && !e.obligada)).length;
  if (e.count !== count) return `counted ${e.count} of ${count}`;
  const wrong = e.type === 'dudoPaso' ? (pasaOk(dice[e.of]) ? e.by : e.of)
    : e.type === 'dudo' ? (count >= e.bid.n ? e.by : e.bid.by)
    : count === e.bid.n ? null : e.by;
  if (e.loser !== wrong) return `${e.type}: ${e.loser} lost instead of ${wrong}`;
  if (e.gainer !== (e.type === 'calza' && !wrong ? e.by : null)) return `gainer ${e.gainer}`;
  return '';
}

const t0 = Date.now();
const res = fuzz({ games: GAMES, seed: 'dudo-fuzz', start, legal, step, illegal, invariant, maxSteps: 4000, finalCheck: s => (s.v.done ? '' : 'stuck') });
assert.equal(res.games, GAMES);
console.log(`✓ Dudo fuzz: ${GAMES} random games, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
