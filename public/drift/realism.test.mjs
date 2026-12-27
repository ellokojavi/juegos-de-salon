// Drift's realistic light (realism.js): its quality steps down on a slow phone and never comes back up, the hour
// and the weather give it its light, and the asphalt's mark is told apart from everything else in the world.
// Run: node public/drift/realism.test.mjs
import assert from 'node:assert/strict';
import { TIERS, PACE, pacer, lightOf, ROAD_MARK, REAL_FS, SKY_FS } from './realism.js';
import { NOISE } from './gl3d.js';
import { HOUR_IDS } from './daylight.js';
import { buildTrack } from './engine.js';
import { TRACKS } from './tracks.js';
import { settingOf, SETTINGS } from './scenery.js';
import { buildWorld } from './scene3d.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓ ' + name); };
const run = (p, ms, frames) => { for (let i = 0; i < frames; i++) p.frame(ms); return p.tier; };
const top = TIERS.length - 1, once = PACE.settle + PACE.window;

ok('a phone that keeps up stays at the best level; a slow one steps down one level at a time, to the plainest', () => {
  assert.equal(run(pacer(), 16.7, 5000), top);
  assert.equal(run(pacer(), 8.3, 5000), top);
  const p = pacer();
  assert.equal(run(p, 40, once), top - 1);
  assert.equal(run(p, 40, once - 1), top - 1, 'the new level gets its own time to settle');
  assert.equal(run(p, 40, 5000), 0);
});

ok('it never goes back up, a pause is not a slow frame, and a fixed level holds', () => {
  const p = pacer(); run(p, 40, once);
  assert.equal(run(p, 8, 5000), top - 1);
  assert.equal(run(pacer(), PACE.hole + 1, 5000), top);
  assert.equal(run(pacer(1, true), 100, 5000), 1);
});

ok('only the best level runs the post pass', () => {
  TIERS.forEach((t, i) => assert.equal(t.bloom > 0 || t.blur > 0, i === top, `level ${i}`));
});

ok('each hour has its light: no clouds in the dark, the lights glow from sunset to dawn, the weather veils the sun', () => {
  const sky = { top: [0.3, 0.5, 0.9], low: [0.8, 0.9, 1] };
  for (const hour of HOUR_IDS) {
    const l = lightOf({ hour, ...sky });
    assert.equal(l.clouds === null, hour === 'night', hour);
    assert.equal(l.dusk, ['night', 'sunset', 'dawn'].includes(hour), hour);
    assert.ok([...l.sun, ...(l.clouds || []).flat()].every(v => v >= 0 && v <= 1.1), hour);
  }
  assert.ok(lightOf({ hour: 'midday', dark: true, ...sky }).night, 'a night venue is dark at any hour');
  assert.ok(lightOf({ hour: 'midday', hide: 0.9, ...sky }).sun[0] < 0.5);
});

ok('the mark of the asphalt is a byte nothing else in the world has, and a paved road carries it', () => {
  const byte = Math.round(ROAD_MARK * 255);
  const alphas = (id, mark) => { const track = buildTrack(TRACKS[id]), seen = new Map(); for (const c of buildWorld(track, settingOf(track), mark).chunks) for (const col of c.mesh.c) for (const q of Array.isArray(col[0]) ? col : [col]) { const a = Math.round((q[3] ?? 1) * 255); seen.set(a, (seen.get(a) || 0) + 1); } return seen; };
  for (const id of ['c01', 'v02', 'v03', 'mercer']) {
    const plain = alphas(id, 1), marked = alphas(id, ROAD_MARK), paved = SETTINGS[settingOf(buildTrack(TRACKS[id]))]?.surface !== 'dirt';
    for (const a of plain.keys()) assert.ok(Math.abs(a - byte) > 3, `${id}: ${a} is read as asphalt`);
    assert.equal(marked.has(byte), paved, id);
  }
});

ok('its noise is the grain\'s, safe on a phone\'s GPU (no sin of a large number)', () => {
  for (const fs of [REAL_FS, SKY_FS]) assert.ok(fs.includes(NOISE));
});

console.log(`\n${n} checks: the realistic light holds.`);
