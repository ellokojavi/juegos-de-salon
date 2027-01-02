// «Otro juego» under a result (next-game.js, lab flag next-game-card): who gets it, which game, and that every game has its clip
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { nextGame, isNew, clipName, TEXT, KNOWN } from './next-game.js';
import { TAKES } from '../../../marketing/splash/next-clips.mjs';
import { ALL_GAMES, PLAYABLE_GAMES, rangoJugadores } from './games.js';
import { shelves } from './shelves.js';
import { IDIOMAS } from './i18n.js';

// Who: until three different games are finished on this phone, the one just finished among them
assert.equal(KNOWN, 3);
assert.ok(isNew([], 'reinas') && isNew(['reinas'], 'reinas') && isNew(['reinas'], 'tango'));
assert.ok(!isNew(['reinas', 'tango'], 'zip') && !isNew(['a', 'b', 'c'], 'a'));

// Which: the finished game's own row first, in the page's order; never itself, one finished here or one for two or more
const g = (id, players = '1') => ({ id, path: `./${id}/`, players });
const rows = [{ id: 'friends', games: [g('duo', '2–4'), g('party', '1–6')] }, { id: 'logic', games: [g('a'), g('b'), g('c')] }, { id: 'dexterity', games: [g('x')] }];
const pick = o => nextGame(rows, o)?.id;
assert.equal(pick({ from: 'b' }), 'a');
assert.equal(pick({ from: 'b', offered: ['a'] }), 'c', 'the next one of the row the next time');
assert.equal(pick({ from: 'b', done: ['a'] }), 'c');
assert.equal(pick({ from: 'b', offered: ['a', 'c'] }), 'party', 'then the other rows, never a game that needs two');
assert.equal(pick({ from: 'b', offered: ['a', 'c', 'party', 'x'] }), 'a', 'all offered: it starts over');
assert.equal(pick({ from: 'x' }), 'party', 'alone in its row');
assert.equal(pick({ from: 'unknown' }), 'party', 'a game in no row still gets one');
assert.equal(nextGame([], { from: 'a' }), null);

// Every game that can be offered has its clip and its still, light enough for a phone on a weak signal
// (a game parked in La Bodega, as Conexiones, is not on the home page and is never offered)
for (const x of shelves(PLAYABLE_GAMES, { top: new Set() }).flatMap(r => r.games).filter(x => !x.bodega && rangoJugadores(x.players)[0] <= 1)) assert.ok(TAKES[x.id], `${x.id}: no clip for the card; add its row to marketing/splash/next-clips.mjs and run it`);
for (const id of Object.keys(TAKES)) {
  const x = ALL_GAMES.find(y => y.id === id);
  assert.ok(x, `${id}: a clip of no game`);
  for (const [ext, max] of [['mp4', 200], ['jpg', 40]]) {
    const f = new URL(`../splash/next/${clipName(x)}.${ext}`, import.meta.url);
    assert.ok(existsSync(f), `${id}: ${clipName(x)}.${ext} is missing: node marketing/splash/next-clips.mjs ${id}`);
    assert.ok(statSync(f).size <= max * 1024, `${id}: ${clipName(x)}.${ext} weighs over ${max} KB`);
  }
}
assert.equal(clipName({ path: './queens/' }), 'queens');
for (const l of IDIOMAS) assert.deepEqual(Object.keys(TEXT[l]).sort(), Object.keys(TEXT.es).sort(), `every text in ${l}`);
console.log('✓ next-game.test.mjs');
