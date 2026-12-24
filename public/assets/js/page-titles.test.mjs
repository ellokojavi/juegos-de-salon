// The title of each page (page-titles.js, D-655): the game's name first, short enough to show whole in a search result, one
// per page and in every language; and each page's HTML carries the Spanish one, since a robot reads it before any script
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { SEEK, HOME, MAX, homeTitle, pageTitle } from './page-titles.js';
import { ALL_GAMES } from './games.js';
import { IDIOMAS } from './i18n.js';

const games = ALL_GAMES.filter(g => g.available && !g.bodega && !g.labs);
for (const id of Object.keys(SEEK)) assert.ok(ALL_GAMES.some(g => g.id === id), `${id}: a title for no game`);
for (const l of IDIOMAS) {
  const seen = new Map();
  for (const g of games) {
    const t = pageTitle(g, l);
    assert.ok(SEEK[g.id]?.[l], `${g.id}: say in ${l} what it is, in the words someone would search (SEEK in page-titles.js)`);
    assert.ok(t.startsWith(g.name[l] || g.name.es), `${t}: the name goes first`);
    assert.ok([...t].length <= MAX, `${t}: ${[...t].length} characters, over ${MAX}`);
    assert.ok(!seen.has(t), `${t}: two pages with one title`);
    seen.set(t, g.id);
  }
  assert.ok(HOME[l] && [...homeTitle(l)].length <= MAX);
}
assert.equal(pageTitle({ id: 'unknown', name: 'Nuevo', emoji: '🎯' }, 'es'), 'Nuevo 🎯 · Juegos de Salón');
for (const g of games) {
  const f = new URL(`../../${g.path}index.html`, import.meta.url);
  if (existsSync(f)) assert.ok(readFileSync(f, 'utf8').includes(`<title>${pageTitle(g, 'es')}</title>`), `${g.path}: its HTML has another title: node tools/release/og.mjs cards`);
}
console.log(`✓ page-titles: ${games.length} games`);
