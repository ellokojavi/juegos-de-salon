// node public/assets/js/welcome-clips.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { clipsOf, cardsFor, ratioOf, EXTRA } from './welcome-clips.js';
import { ALL_GAMES } from './games.js';

const PUBLIC = fileURLToPath(new URL('../../', import.meta.url));

// A campaign's game item gives the game its clip; a teaser with no game gives none; a later campaign wins
const made = clipsOf({
  a: { items: [{ game: 'x', video: 'x1.mp4', img: 'x1.jpg' }, { video: 'teaser.mp4' }] },
  b: { items: [{ game: 'x', video: 'x2.mp4', img: 'x2.jpg', still: 'x2s.jpg', ratio: '8 / 5' }] },
  c: { look: 'launch', clips: ['l.mp4'] },
}, { y: { video: 'y.mp4', img: 'y.jpg' } });
assert.deepEqual(Object.keys(made), ['x', 'y']);
assert.deepEqual(made.x, { video: 'x2.mp4', img: 'x2.jpg', still: 'x2s.jpg', ratio: '8 / 5' });
assert.equal(ratioOf(made.x), 1.6);
assert.equal(ratioOf({}), 1);

// Cards: every game, those with a clip first, each group most played first; never a tournament, a hidden or a lab game
const g = (id, extra = {}) => ({ id, available: true, ...extra });
const cards = cardsFor([g('a'), g('b'), g('c'), g('cup', { torneo: true }), g('h', { oculto: true }), g('n'), g('m')],
  { a: {}, b: {}, c: {}, cup: {}, h: {} }, ['m', 'c', 'a']);
assert.deepEqual(cards.map(x => x.id), ['c', 'a', 'b', 'm', 'n']);

// The real ones: every clip names a game of the catalogue and files that exist, in every language it has
const clips = clipsOf();
const paths = v => (typeof v === 'string' ? [v] : Object.values(v || {}));
for (const [id, clip] of Object.entries(clips)) {
  assert.ok(ALL_GAMES.some(x => x.id === id), `${id}: a game of the catalogue`);
  for (const p of [...paths(clip.video), ...paths(clip.img), ...paths(clip.still)]) assert.ok(existsSync(PUBLIC + p), `${id}: ${p} exists`);
}
for (const id of Object.keys(EXTRA)) assert.ok(clips[id], `${id}: named by hand`);
assert.ok(Object.keys(clips).length >= 10, 'at least ten games have a clip');
// Every game a player can pick in the welcome plays a clip of itself, none its icon (the owner, 2026-12-11)
{
  // Every game that reaches the home page, the ones a flag launches too (here, with no flags, they read as hidden)
  const bare = ALL_GAMES.filter(x => x.available && !x.labs && !x.bodega && !x.torneo && !clips[x.id]).map(x => x.id);
  assert.deepEqual(bare, [], `games with no clip in the welcome: record one (marketing/splash/clips.md) and name it in EXTRA`);
}

console.log('✓ welcome clips');
