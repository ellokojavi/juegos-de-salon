// Drift's medals (medals.js, tools/generators/drift-medals.mjs; the owner, 2026-12-04: «un mismo nivel de
// habilidad debe sacar el mismo puntaje en cualquier pista, con ±3 puntos de margen»): on every course the
// 🔧 panel offers (the week's circuits, the special stages, the traced one and the four venues), each
// simulated level's mean score over races the calibration never saw is within MARGIN of its target: the
// expert 100, the intermediate silver's score, the novice bronze's. A new course without its medals, or
// one whose medals the car has outgrown, fails here. Run: node public/labs/drift/medals.test.mjs
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { TRACKS, STAGES, SPECIAL_IDS, VENUE_IDS } from './tracks.js';
import { pacerGhost, medalsOf } from './pacer.js';
import { MEDAL_SHARES } from './medals.js';
import { scoreOf, SCORE } from './result.js';
import { HELD } from '../../../tools/generators/drift-medals.mjs';
import { race } from '../../../tools/generators/drift-humans.mjs';
import { LEVELS, driver } from './pacer.js';

const MARGIN = 3, TARGET = { expert: 100, intermediate: SCORE.silver, novice: SCORE.bronze };
const ids = [...STAGES, ...SPECIAL_IDS, ...VENUE_IDS];
const { DAILY } = await import('./circuits-day.js');
for (const id of [...Object.keys(TRACKS).filter(k => k !== 'test'), ...DAILY.map(c => c.id)]) assert.ok(MEDAL_SHARES[id], `${id}: its medals (node tools/generators/drift-medals.mjs)`);
const worst = {};
for (const id of ids) {
  const t = E.buildTrack(TRACKS[id]), medals = medalsOf(pacerGhost(t, { level: 'expert' }), id);
  assert.ok(medals.gold < medals.silver && medals.silver < medals.bronze, `${id}: gold, silver, bronze in order`);
  for (const [level, want] of Object.entries(TARGET)) {
    let sum = 0;
    // (other seeds than the calibration's 'medal:…': races it never saw)
    for (let r = 0; r < HELD; r++) sum += scoreOf(race(t, driver(LEVELS[level], { seed: `held:${level}:${id}:${r}` })).t * 1000, medals);
    const got = sum / HELD;
    assert.ok(Math.abs(got - want) <= MARGIN, `${id}: the ${level} scores ${got.toFixed(1)}, not ${want} ± ${MARGIN}: its medals are out of date (node tools/generators/drift-medals.mjs)`);
    if (!worst[level] || Math.abs(got - want) > Math.abs(worst[level][1] - want)) worst[level] = [id, got];
  }
}
console.log(`✓ medals: on the ${ids.length} courses of the panel each level scores the same within ${MARGIN} (furthest: ${Object.entries(worst).map(([l, [id, s]]) => `${l} ${s.toFixed(1)} on ${id}`).join(', ')})`);
