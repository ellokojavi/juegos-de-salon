// Drift's difficulty (drift-difficulty.mjs; the owner, 2026-12-04: «Comprueba que todas las pistas sean equivalentes
// en dificultad, particularmente no solo por tiempo, sino también por gravedad de curvas … el derrape es parte
// crítica del desarrollo de la habilidad del jugador»): every course of the 🔧 panel (the week's circuits, the
// special stages, the four venues and Mercer Island) asks as many bends to brake or drift for a minute, as much
// drifting of the expert, as many turbos and as many hits of the intermediate as the rally's courses do: inside
// BAND, measured on fixed seeds. Run: node tools/generators/drift-difficulty.test.mjs
import assert from 'node:assert/strict';
import { buildTrack } from '../../public/labs/drift/engine.js';
import { TRACKS, STAGES, SPECIAL_IDS, VENUE_IDS } from '../../public/labs/drift/tracks.js';
import { BAND, difficultyOf, outside, gradesOf } from './drift-difficulty.mjs';

const ids = [...STAGES, ...SPECIAL_IDS, ...VENUE_IDS];
assert.ok(ids.includes('mercer') && VENUE_IDS.length === 4, 'the panel\'s courses');
const got = {};
for (const id of ids) {
  const t = buildTrack(TRACKS[id]), d = difficultyOf(t), off = outside(d);
  got[id] = d;
  assert.deepEqual(off, [], `${id} (${t.setting}): ${off.join('; ')}: not as hard to drive as the others (drift-difficulty.mjs BAND)`);
  // (and a red bend, the hardest note, on every one: profiles.test.mjs checks every course of the game)
  assert.ok(gradesOf(t)[1] >= 1, `${id}: no red bend`);
}
// The band is the rally's own: its 15 courses span most of it, so it is no wider than they need
const rally = [...STAGES.filter(id => id !== 'mercer'), ...SPECIAL_IDS].map(id => got[id]);
for (const [k, [a, b]] of Object.entries(BAND)) {
  const lo = Math.min(...rally.map(d => d[k])), hi = Math.max(...rally.map(d => d[k]));
  assert.ok(hi - lo >= (b - a) * 0.5, `${k}: the rally's courses span ${lo}…${hi}, under half the band ${a}…${b}: tighten it`);
}
const span = k => `${Math.min(...ids.map(id => got[id][k]))}…${Math.max(...ids.map(id => got[id][k]))}`;
console.log(`✓ difficulty: the ${ids.length} courses of the panel inside the band (tight bends a minute ${span('tight')}, the expert drifting ${span('drift')} %, the intermediate's turbos ${span('turbos')} and hits ${span('hits')} a minute)`);
