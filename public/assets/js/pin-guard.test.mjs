// Run: node public/assets/js/pin-guard.test.mjs
// The PINs a player may not pick because anyone would try them first (pin-guard.js)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { obviousPin, TEXT } from './pin-guard.js';

for (const p of ['1234', '0000', '1111', '1212', '6969', '1122', '4321', '7890', '0123', '9876', '1987', '2001', '2026', '1004', '2580'])
  assert.ok(obviousPin(p), `${p} is refused`);
for (const p of ['1357', '4826', '1243', '7391', '1221', '1899', '2050', '0419', '', '12', 'abcd', '12345'])
  assert.ok(!obviousPin(p), `${p} passes`);
const refused = Array.from({ length: 10000 }, (_, i) => String(i).padStart(4, '0')).filter(obviousPin).length;
assert.ok(refused < 400, `few PINs are refused, so it is easy to find another: ${refused} of 10,000`);

const { LANGS } = await import('./i18n.js');
for (const l of LANGS) assert.ok(TEXT[l.id ?? l.code ?? l]?.length > 20, `its text in ${JSON.stringify(l)}`);

// Where a PIN is picked asks it; signing in never does, or a player with an old PIN could not get in
const ranking = readFileSync(new URL('./ranking.js', import.meta.url), 'utf8'), profile = readFileSync(new URL('../../profile/profile.js', import.meta.url), 'utf8');
assert.equal(ranking.match(/await pinRefused\(/g).length, 3, 'ranking.js: a new player, old scores taken over, a new PIN');
assert.equal(profile.match(/await pinRefused\(/g).length, 1, 'profile.js: a new PIN');
assert.doesNotMatch(readFileSync(new URL('./jugador.js', import.meta.url), 'utf8'), /pin-guard/, 'the account itself takes any PIN: older pages and players already have them');
console.log(`✓ pin-guard: ${refused} PINs refused of 10,000`);
