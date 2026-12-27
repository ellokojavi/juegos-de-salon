// Drift's realistic light (realism.js): its quality steps down on a slow phone and never comes back up, the hour
// and the weather give it its light, and the asphalt's mark is told apart from everything else in the world.
// Run: node public/drift/realism.test.mjs
import assert from 'node:assert/strict';
import { TIERS, PACE, pacer, rushOf, lightOf, ROAD_MARK, realFs, KINDS, SKY_FS, dots, DOTS } from './realism.js';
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
  assert.equal(run(pacer(), 22, once), top - 1, '45 frames a second is a stutter (the owner on a phone, 2026-12-27)');
  const q = pacer(); for (let i = 0; i < once; i++) q.frame(i % 6 ? 14 : 34);
  assert.equal(q.tier, top - 1, 'one late frame in six, though the average is fine');
  assert.equal(run(p, 40, 5000), 0);
});

ok('it never goes back up, a pause is not a slow frame, and a fixed level holds', () => {
  const p = pacer(); run(p, 40, once);
  assert.equal(run(p, 8, 5000), top - 1);
  assert.equal(run(pacer(), PACE.hole + 1, 5000), top);
  assert.equal(run(pacer(1, { fixed: true }), 100, 5000), 1);
  const f = pacer(); run(f, 20, 300);
  assert.equal(f.fps, 50, 'the reading for a tester');
});

ok('only the best level runs the post pass', () => {
  TIERS.forEach((t, i) => assert.equal(t.bloom > 0 || t.blur > 0, i === top, `level ${i}`));
});

ok('the edges run only in a turbo down a straight: never in a drift, a bend, a slow car or with reduced motion', () => {
  const go = { boost: 1, speed: 52, drifting: false, ahead: 0.5 };
  assert.equal(rushOf(go), 1);
  for (const no of [{ boost: 0 }, { drifting: true }, { speed: 20 }, { still: true }, { ahead: 0.25 }, { ahead: 0.75 }, { ahead: 9 }, { ahead: -3 }]) assert.equal(rushOf({ ...go, ...no }), 0, JSON.stringify(no));
  assert.ok(rushOf({ ...go, ahead: 0.6 }) < 1 && rushOf({ ...go, ahead: 0.6 }) > 0, 'a gentle bend fades it');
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

ok('its noise is read from a picture of dots, never worked out for each pixel, and each material has its own program', () => {
  const d = dots();
  assert.equal(d.length, DOTS * DOTS);
  const mean = d.reduce((x, y) => x + y, 0) / d.length;
  assert.ok(Math.abs(mean - 127.5) < 2 && new Set(d).size === 256, `the dots are even: ${mean}`);
  assert.deepEqual(d, dots(), 'the same on every phone');
  for (const fs of [...KINDS.map(realFs), SKY_FS]) assert.ok(fs.includes('texture2D(uDots') && !/\bhash\(/.test(fs) && !/\bsin\(/.test(fs));
  for (const k of KINDS) assert.ok(realFs(k).startsWith(`#define ${k.toUpperCase()}\n`));
});

console.log(`\n${n} checks: the realistic light holds.`);
