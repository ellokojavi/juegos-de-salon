// node public/labs/welcome/pick.test.mjs
import assert from 'node:assert/strict';
import { poolFor, typesFor, ofType, suggest, TOP } from './pick.js';
import { ALL_GAMES, TIPOS, POPULARIDAD } from '../../assets/js/games.js';

const g = (id, players, tipos, extra = {}) => ({ id, players, tipos, available: true, ...extra });
const games = [
  g('cup', '2–10', ['words'], { torneo: true }),
  g('solo-logic', '1', ['logic']),
  g('solo-skill', '1', ['skill']),
  g('both-words', '1–6', ['words']),
  g('duo-logic', '2', ['logic']),
  g('hidden', '1', ['logic'], { oculto: true }),
  g('lab', '1', ['logic'], { labs: true }),
  g('soon', '1', ['logic'], { available: false }),
];

// Who plays decides the pool; a tournament, a hidden, a lab or an unopened game never comes out
assert.deepEqual(poolFor(games, 'solo').map(x => x.id), ['solo-logic', 'solo-skill', 'both-words']);
assert.deepEqual(poolFor(games, 'group').map(x => x.id), ['both-words', 'duo-logic']);

// Only the kinds with a game are offered, in the order of the list of kinds
const types = { words: {}, logic: {}, trivia: {}, skill: {} };
assert.deepEqual(typesFor(poolFor(games, 'solo'), types), ['words', 'logic', 'skill']);
assert.deepEqual(typesFor(poolFor(games, 'group'), types), ['words', 'logic']);
assert.deepEqual(ofType(poolFor(games, 'solo'), 'logic').map(x => x.id), ['solo-logic']);
assert.equal(ofType(poolFor(games, 'solo'), null).length, 3);

// The roll draws from the most played not shown yet, and walks down the order on each new roll
const pool = ['a', 'b', 'c', 'd', 'e'].map(id => g(id, '1', ['logic']));
const popularity = ['e', 'd', 'c', 'b', 'a'];
assert.equal(suggest(pool, { popularity, random: () => 0 }).id, 'e');
assert.equal(suggest(pool, { popularity, random: () => 0.999 }).id, 'c');
assert.equal(suggest(pool, { popularity, shown: ['e'], random: () => 0 }).id, 'd');
assert.equal(suggest(pool, { popularity, shown: ['e', 'd', 'c', 'b'], random: () => 0.999 }).id, 'a');
// Every game shown: it starts over, never repeating the one on screen
assert.equal(suggest(pool, { popularity, shown: ['d', 'c', 'b', 'a', 'e'], random: () => 0 }).id, 'd');
assert.equal(suggest([pool[0]], { popularity, shown: ['a'] }).id, 'a');
assert.equal(suggest([], {}), null);
assert.equal(TOP, 3);

// With the real catalogue: both answers have games, and every kind offered leads to at least one
for (const who of ['solo', 'group']) {
  const real = poolFor(ALL_GAMES, who);
  assert.ok(real.length >= 3, `${who}: at least three games`);
  assert.ok(!real.some(x => x.torneo), `${who}: no tournament`);
  for (const t of typesFor(real, TIPOS)) assert.ok(suggest(ofType(real, t), { popularity: POPULARIDAD }), `${who}/${t}`);
}

console.log('✓ welcome pick');
