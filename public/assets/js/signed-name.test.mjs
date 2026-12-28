// A game that asks for a player's name knows the one signed in on the phone (signed-name.js).
// Run: node public/assets/js/signed-name.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const files = ['', 'labs/'].flatMap(base => readdirSync(new URL(base || '.', root), { withFileTypes: true })
  .filter(d => d.isDirectory()).map(d => `${base}${d.name}/game.js`)).filter(f => existsSync(new URL(f, root)));
const asks = files.filter(f => f !== 'cup/game.js' // La Copa signs in by itself (D-358)
  && readFileSync(new URL(f, root), 'utf8').includes('createNameStore('));
assert.ok(asks.length >= 10, `the games with a name to ask are found (${asks.length})`);
for (const f of asks) {
  assert.match(readFileSync(new URL(f, root), 'utf8'), /signedName\(\)/,
    `${f} asks for a name without looking at who is signed in: use signedName() and signedRow() of assets/js/signed-name.js`);
}
console.log(`✓ signed-name: ${asks.length} games know who is signed in`);
