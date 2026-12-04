// Drift's profiles (profiles.js; the owner, 2026-12-04: «NO PUEDE SER LA MISMA PISTA CON OTRA SKIN … Cada
// ambiente debe diferenciarse de los demás en al menos 3 medidas del trazado … Agrega un test que lo compruebe
// midiendo pares de ambientes»). Two things: each pair of profiles (the rally's, which meadow, forest and plain
// share, and the four venues) is held apart in three measures at least by its rules, ranges that do not
// overlap, so any circuit of one differs from any circuit of the other there; and every committed circuit
// keeps inside its own profile's rules, measured on the road the engine builds. With the two, a desert
// circuit is never a city's or a rally's with another colour. Run: node public/labs/drift/profiles.test.mjs
import assert from 'node:assert/strict';
import { buildTrack } from './engine.js';
import { PROFILES, PROFILE_OF, VENUES, measure, breaks } from './profiles.js';
import { CIRCUITS } from './circuits.js';
import { VENUE_CIRCUITS } from './circuits-venues.js';
import { MERCER } from './mercer.js';
import { SETTINGS } from './scenery.js';

const { DAILY } = await import('./circuits-day.js');
const NAMES = Object.keys(PROFILES), APART = 3;
// (two ranges [a, b] and [c, d] are apart when one ends before the other begins)
const apart = ([a, b], [c, d]) => b < c || d < a;
const table = [];
for (let i = 0; i < NAMES.length; i++) for (let j = i + 1; j < NAMES.length; j++) {
  const A = PROFILES[NAMES[i]].rules, B = PROFILES[NAMES[j]].rules;
  const by = Object.keys(A).filter(k => B[k] && apart(A[k], B[k]));
  table.push(`${NAMES[i]}–${NAMES[j]}: ${by.join(', ')}`);
  assert.ok(by.length >= APART, `${NAMES[i]} and ${NAMES[j]} are apart in ${by.length} measures only (${by.join(', ') || 'none'}): a circuit of one could be the other's with another colour`);
}
console.log('✓ every pair of profiles apart in 3 measures or more:\n  ' + table.join('\n  '));

// Every circuit inside its profile's rules: the rally's 40, the venues' and the island's
for (const c of [...CIRCUITS, ...DAILY, ...VENUE_CIRCUITS, MERCER]) {
  const broken = breaks(PROFILE_OF[c.setting], measure(buildTrack(c)));
  assert.deepEqual(broken, [], `${c.id} (${c.setting}): ${broken.join('; ')}`);
}
assert.equal(MERCER.setting, 'island', 'Mercer Island on its island');
console.log(`✓ the ${CIRCUITS.length + DAILY.length} rally circuits, the ${VENUE_CIRCUITS.length} venues' and Mercer Island keep inside their profiles' rules`);

// One circuit of each venue, in VENUES' order, in its own setting, with its own road
assert.deepEqual(VENUE_CIRCUITS.map(c => c.setting), VENUES);
for (const c of VENUE_CIRCUITS) {
  const t = buildTrack(c), P = PROFILES[PROFILE_OF[c.setting]];
  assert.ok(SETTINGS[c.setting], `${c.setting}: its scenery`);
  assert.equal(t.pts[0].w, P.width, `${c.id}: its road ${P.width} m wide`);
  assert.equal(t.grip, P.grip, `${c.id}: its grip`);
}
// What only each has: the desert's sand drags harder, the city grips more and has its underpass, the lakes their bridge, the woods two hairpins
const [desert, lakes, city, woods] = VENUE_CIRCUITS;
assert.ok(PROFILES.desert.sand > 2 && buildTrack(desert).sand === PROFILES.desert.sand, 'the desert: loose sand beside the road');
assert.ok(city.tunnels?.length && PROFILES.city.walls && PROFILES.city.grip > 1, 'the city: an underpass, walls, more grip');
assert.ok(lakes.narrow?.length, 'the lakes: a bridge');
assert.ok(woods.pieces.filter(p => p[1] === 26).length >= 2, 'the woods: two hairpins');
// The rally's circuits are built as they were: the rally's profile is the engine's own values
assert.ok(PROFILES.rally.width === 12 && PROFILES.rally.grip === 1 && PROFILES.rally.sand === 1 && PROFILES.rally.ease === undefined, 'the rally: the engine\'s own road');
console.log('✓ the four venues: one circuit each, its own road and what only it has');

// Every course has a red pace note at least (the owner, 2026-12-04: «asegúrate que cada pista tenga una curva
// roja/cerrada al menos»): a bend of grade 1 (notes.js, under 42 m), the one every driver brakes for
const { paceNotes } = await import('./notes.js');
const { TRACKS } = await import('./tracks.js');
for (const c of [...Object.values(TRACKS).filter(c => c.id !== 'test'), ...DAILY]) {
  assert.ok(paceNotes(buildTrack(c)).some(n => n.grade === 1), `${c.id} (${c.setting}): no red bend (grade 1)`);
}
console.log('✓ every course has a red bend');
