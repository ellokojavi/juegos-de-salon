/**
 * Drift's boxer engine (boxer.js), in node: its sound file against its index, the gears and the blend.
 *   node public/drift/boxer.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOXER, decode, shift, blend } from './boxer.js';
import { GEARS } from './audio.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const pcm = decode(readFileSync(new URL('sounds/boxer.adpcm', import.meta.url)));
const all = [...BOXER.loops, ...BOXER.shots];

ok('the file holds every piece of the index, in order and apart, at the level it says', () => {
  let at = 0;
  for (const p of all) {
    assert.ok(p.at >= at, `${p.at} starts before ${at}`); at = p.at + p.n;
    const cut = pcm.subarray(p.at, p.at + p.n);
    if (p.rms) { const rms = Math.sqrt(cut.reduce((a, x) => a + (x / 32768) ** 2, 0) / p.n); assert.ok(Math.abs(rms / p.rms - 1) < 0.05, `${p.rpm} rpm: ${rms} against ${p.rms}`); }
  }
  assert.ok(pcm.length - at <= 1, `${pcm.length} samples for ${at}`);
});

ok('each loop is whole engine cycles (two turns), so they stay in step, and joins without a click', () => {
  for (const l of BOXER.loops) {
    const cycles = l.n / (BOXER.rate * 120 / l.rpm);
    assert.ok(Math.abs(cycles - Math.round(cycles)) < 1e-3, `${l.rpm} rpm: ${cycles} cycles`);
    let most = 0;
    for (let i = 1; i < l.n; i++) most = Math.max(most, Math.abs(pcm[l.at + i] - pcm[l.at + i - 1]));
    assert.ok(Math.abs(pcm[l.at] - pcm[l.at + l.n - 1]) < most, `${l.rpm} rpm: the join jumps more than the loop ever does`);
  }
});

ok('the gears are the race sound\'s, and one held at its edge does not flutter', () => {
  assert.deepEqual(shift(0, 0, GEARS), { gear: 0, rev: 0 });
  assert.equal(shift(1, 0, GEARS).gear, GEARS.length - 1);
  assert.equal(shift(GEARS[2] * 0.97, 3, GEARS).gear, 3, 'a little under its foot it holds');
  assert.equal(shift(GEARS[2] * 0.9, 3, GEARS).gear, 2, 'well under, it goes down');
  for (let g = 0; g < GEARS.length; g++) for (let u = 0; u < 1.6; u += 0.01) { const { rev } = shift(u, g, GEARS); assert.ok(rev >= 0 && rev <= 1, `${u}: ${rev}`); }
});

ok('the revs are always between two loops, all the way from one to the other', () => {
  const rpms = BOXER.loops.filter(l => l.on).map(l => l.rpm);
  assert.deepEqual(blend(rpms, BOXER.idle), [0, 0]);
  assert.deepEqual(blend(rpms, BOXER.redline * 2), [rpms.length - 2, 1]);
  assert.ok(Math.abs(blend(rpms, Math.sqrt(rpms[3] * rpms[4]))[1] - 0.5) < 1e-9);
});

console.log(`\n${n} tests, all green`);
