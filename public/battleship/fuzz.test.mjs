// Battleship fuzzing (docs/REPLAY.md): random fleets and shots in the three ways a turn passes (one shot,
// another shot after a hit, Salvo), against a player or the phone. Usage: node public/battleship/fuzz.test.mjs
import assert from 'node:assert/strict';
import { fuzz } from '../../tools/fuzz/fuzz.mjs';
import { random } from '../assets/js/azar.js';
import { N, FLEET, COLS, Hunter, allSunk, cellName, isValidLayout, isValidPlacement, nextShooter, occupancy, randomLayout, rotateNear, salvoTurn, shoot, sunkShips, verifyPlayer, layoutKey, sha256 } from './engine.js';

const GAMES = 120;
const int = n => Math.floor(random() * n);
const pick = arr => arr[int(arr.length)];
const other = p => (p === 'A' ? 'B' : 'A');
const ALL = Array.from({ length: N * N }, (_, i) => cellName(Math.floor(i / N), i % N));
const repliesBy = (s, from) => s.shots.filter(x => x.from === from && x.result !== null);

/** Hunter draws from Math.random: with the game's seed instead, a failure can be played again. */
function seeded(fn) {
  const real = Math.random;
  Math.random = random;
  try { return fn(); } finally { Math.random = real; }
}

/** A fleet at random, then some ships turned round: a turned ship always stays on the board, over no other. */
function fleet() {
  let layout = randomLayout(N, random);
  for (let k = 0; k < 6; k++) {
    const id = pick(FLEET).id, at = rotateNear(layout, id);
    if (!at) continue;
    assert.ok(isValidPlacement(layout, id, at), `${id} turned into another ship`);
    layout = { ...layout, [id]: at };
  }
  return layout;
}

function start() {
  const mode = pick(['one', 'extra', 'salvo']);
  // The phone's hunter remembers what it learned, so each game starts one of its own (B's shots)
  return { mode, starter: pick(['A', 'B']), layouts: { A: fleet(), B: fleet() }, shots: [], hunter: random() < 0.5 ? new Hunter() : null };
}

/** Who fires, as game.js reads it: null while a shot waits for its answer (Salvo sends the whole volley first). */
function turn(s) {
  if (s.mode === 'salvo') return salvoTurn(s.shots, s.starter);
  let shooter = s.starter;
  for (const x of s.shots) { if (x.result === null) break; shooter = nextShooter(x.from, x.result, s.mode === 'extra'); }
  return { shooter, left: s.shots.some(x => x.result === null) ? 0 : 1 };
}
const over = s => ['A', 'B'].find(p => allSunk(repliesBy(s, p))) || null;
const freeFor = (s, from) => ALL.filter(c => !s.shots.some(x => x.from === from && x.cell === c));

function legal(s) {
  if (over(s)) return [];
  const { shooter, left } = turn(s);
  if (!left) return [{ t: 'reply' }];
  const free = freeFor(s, shooter);
  if (shooter === 'B' && s.hunter) {
    const cell = seeded(() => s.hunter.next());
    // As game.js does, so the next shot of a volley is another square
    s.hunter.shot.add(cell);
    if (!free.includes(cell)) throw new Error(`the phone fired twice at ${cell}`);
    return [{ t: 'shot', from: 'B', cell }];
  }
  // Someone who aims a little, so the games are not all a hundred shots long
  const ship = Object.keys(occupancy(s.layouts[other(shooter)])).filter(c => free.includes(c));
  return [{ t: 'shot', from: shooter, cell: random() < 0.3 && ship.length ? pick(ship) : pick(free) }];
}

function step(s, a) {
  if (a.t === 'reply') {
    const k = s.shots.findIndex(x => x.result === null), x = s.shots[k];
    const reply = shoot(s.layouts[other(x.from)], repliesBy(s, x.from).map(y => y.cell), x.cell);
    if (x.from === 'B') s.hunter?.learn(x.cell, reply);
    return { ...s, shots: s.shots.map((y, i) => (i === k ? { ...y, ...reply } : y)) };
  }
  const { shooter, left } = turn(s);
  if (over(s) || !left || a.from !== shooter || !freeFor(s, a.from).includes(a.cell)) return s;
  return { ...s, shots: [...s.shots, { from: a.from, cell: a.cell, result: null }] };
}

function invariant(s) {
  if (!isValidLayout(s.layouts.A) || !isValidLayout(s.layouts.B)) return 'a fleet that is not valid';
  for (const from of ['A', 'B']) {
    const layout = s.layouts[other(from)], where = occupancy(layout), hit = new Set(repliesBy(s, from).map(x => x.cell));
    if (Object.keys(where).length !== FLEET.reduce((n, f) => n + f.size, 0)) return 'ships on top of each other';
    for (const x of repliesBy(s, from)) {
      if ((x.result === 'agua') !== !where[x.cell]) return `${x.cell} answered ${x.result}`;
      if (x.ship && x.ship !== where[x.cell]) return `${x.cell} is not ${x.ship}`;
    }
    const down = FLEET.map(f => f.id).filter(id => Object.keys(where).every(c => where[c] !== id || hit.has(c)));
    if (sunkShips(repliesBy(s, from)).sort().join() !== down.sort().join()) return `sunk: ${sunkShips(repliesBy(s, from))}, really ${down}`;
    if (hit.size !== repliesBy(s, from).length) return `${from} fired twice at the same square`;
  }
  const t = turn(s);
  if (s.mode === 'salvo' && !over(s)) {
    const afloat = FLEET.length - sunkShips(s.shots.filter(x => x.from === other(t.shooter) && x.result !== null && !t.volley.includes(x))).length;
    if (t.size > afloat || t.size < 1 || t.volley.length > t.size) return `a volley of ${t.size} with ${afloat} ships`;
    if (t.volley.some(x => x.from !== t.shooter)) return 'a volley of both players';
  }
  return '';
}

const ended = [];
const t0 = Date.now();
const res = fuzz({
  games: GAMES, seed: 'battleship-fuzz', start, legal, step, invariant, maxSteps: 4 * N * N,
  illegal: s => {
    if (over(s)) return null;
    const { shooter } = turn(s), mine = s.shots.filter(x => x.from === shooter);
    return pick([{ t: 'shot', from: other(shooter), cell: pick(ALL) }, { t: 'shot', from: shooter, cell: `${COLS[0]}11` }, ...(mine.length ? [{ t: 'shot', from: shooter, cell: pick(mine).cell }] : [])]);
  },
  finalCheck: s => { ended.push(s); return over(s) ? '' : 'stuck'; },
});
assert.equal(res.games, GAMES);

// Every honest game passes the check of the reveal (C-10), and one false answer does not
for (const s of ended.slice(0, 20)) {
  const layout = s.layouts.B, salt = 'salt', commit = await sha256(layoutKey(layout) + salt), given = repliesBy(s, 'A');
  assert.ok((await verifyPlayer({ layout, salt, commit, repliesGiven: given })).ok, 'an honest player was called a cheat');
  const lie = given.map((x, i) => (i === given.length - 1 ? { ...x, result: 'agua', ship: undefined } : x));
  if (given.at(-1)?.result !== 'agua') assert.ok(!(await verifyPlayer({ layout, salt, commit, repliesGiven: lie })).ok, 'a false answer passed');
}
console.log(`✓ Battleship fuzz: ${GAMES} random games, ${res.actions} actions, every invariant holds (${Date.now() - t0} ms)`);
