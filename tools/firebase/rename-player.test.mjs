// Run: node tools/firebase/rename-player.test.mjs
// Renaming a rankings player (D-513): the name, its search key and every row, in one write.
import assert from 'node:assert/strict';
import { cambiosRenombre, cambiosPendientes, NAMED_ROWS } from './rename-player.mjs';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const c = cambiosRenombre('abcd1234', 'Puta Madre', 'Jugador ABCD', ['records/partidas/siempre/abcd1234', 'records/reinas/s2026-44/abcd1234']);
assert.deepEqual(c, {
  'jugadores/abcd1234/n': 'Jugador ABCD',
  'jugadorNombres/jugador-abcd/abcd1234': true,
  'jugadorNombres/puta-madre/abcd1234': null,
  'records/partidas/siempre/abcd1234/n': 'Jugador ABCD',
  'records/reinas/s2026-44/abcd1234/n': 'Jugador ABCD',
});
// Same key (only capitals change): the index entry stays
assert.equal(Object.keys(cambiosRenombre('abcd1234', 'CATA', 'Cata', [])).length, 2);
// The players who renamed themselves (D-600): their rows take the new name, the marks are cleared
assert.deepEqual(cambiosPendientes([
  { path: 'records/reinas/siempre/aaaa1111', jid: 'aaaa1111', n: 'Ana' },
  { path: 'records/reinas/s2026-47/aaaa1111', jid: 'aaaa1111', n: 'Anita' },
  { path: 'records/tango/siempre/aaaa1111', jid: 'aaaa1111', n: null },
  { path: 'records/reinas/siempre/bbbb2222', jid: 'bbbb2222', n: 'Beto' },
], { aaaa1111: 'Anita', bbbb2222: 'Roberto' }, { aaaa1111: 'Anita', bbbb2222: 'Robert' }), {
  'records/reinas/siempre/aaaa1111/n': 'Anita',
  'records/reinas/siempre/bbbb2222/n': 'Roberto',
  'jugadorRenombres/aaaa1111': null,
}, 'a row with another name takes the new one; a player renamed again meanwhile keeps the mark');

// Every table a page writes the player's name into is one the rename reaches (NAMED_ROWS): a new one left out
// keeps the old name after a rename ("Pancho 🏆" on Derrape's board, 2026-12-06)
const files = execSync("git ls-files 'public/*.js'", { encoding: 'utf8' }).trim().split('\n').filter(f => !f.endsWith('.test.mjs'));
const writes = files.flatMap(f => readFileSync(f, 'utf8').split('\n').map((l, i) => `${f}:${i + 1}:${l}`)).filter(l => /\]\s*=\s*\{[^}]*\bn: yo\.n/.test(l));
assert.ok(writes.length >= 1, 'found the name writes');
for (const line of writes) {
  const root = line.match(/\[`([A-Za-z]+)\//)?.[1];
  assert.ok(root && NAMED_ROWS.some(([r]) => r === root), `${line.split(':').slice(0, 2).join(':')}: a name written into ${root}/ that rename-player.mjs does not reach (add it to NAMED_ROWS)`);
}
console.log('✓ rename-player');
