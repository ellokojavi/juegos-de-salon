// node public/hue/engine.test.mjs: Matiz's rules (C-12): paint mixes as paint, the score, the daily colours,
// the names in three languages, and hints that say a paint and an amount in words, never a number, and help when followed.
import assert from 'node:assert/strict';
import * as E from './engine.js';
import { LOCALES, colorName, hintText, tagText } from './rules.js';

// Paint, not light: blue and yellow make green, red and blue a violet, a drop of black greys white a lot
const famOf = a => E.family(E.labOf(a));
assert.equal(famOf([0, 1, 1, 0, 0]), 'teal', 'blue and yellow lean to a blue-green');
assert.equal(famOf([0, 2, 1, 0, 0]), 'green', 'more yellow is green');
assert.equal(famOf([1, 0, 1, 0, 0]), 'violet', 'red and blue are violet');
assert.equal(famOf([1, 1, 0, 0, 0]), 'orange', 'red and yellow are orange');
// An orange is named as one, never «Limón» (the boundary with yellow sat at 55°, in the middle of the oranges, until 2027-01-01)
assert.equal(famOf([0.09, 0.35, 0, 0.56, 0]), 'peach', 'a light orange (#f89358) is no yellow'); assert.equal(E.SQUARE.peach, '🟧');
assert.equal(famOf([0.2, 1, 0, 0, 0]), 'orange', 'a strong one neither'); assert.equal(famOf([0.2, 1, 0, 0, 0.25]), 'brown', 'with black it is a brown');
assert.equal(famOf([0, 1, 0, 0.3, 0]), 'yellow', 'and a yellow still is');
assert.ok(E.labOf([0, 0, 0, 1, 0.05])[0] < 70, 'one drop of black in a unit of white is already a grey');
assert.ok(E.labOf([0, 0, 0, 1, 0])[0] > 95, 'white is white');
assert.deepEqual(E.mix([0, 2, 1, 0, 0]), E.mix([0, 4, 2, 0, 0]), 'only the proportion matters');

// The score: 100 only when the eye cannot tell, and it falls as the difference grows
assert.equal(E.score(0.5), 100); assert.equal(E.score(1), 100); assert.equal(E.score(5), 88);
for (let d = 1.5; d < 40; d += 0.5) assert.ok(E.score(d) <= E.score(d - 0.5), `score falls at ΔE ${d}`);
assert.ok(E.score(80) >= 1 && E.score(1.01) <= 99, '1 to 99 between');
assert.equal(E.tierOf(100), 5); assert.equal(E.tierOf(95), 4); assert.equal(E.tierOf(85), 3); assert.equal(E.tierOf(40), 0);

// Names may be reworded; the colours dealt for a seed may not (a day, a cup and a duel give everyone the same)
assert.deepEqual(E.dailyTargets('2026-12-30').map(t => t.hex), ['#6e565e', '#3e8e7d', '#fdf06a']);

// The daily colours: the same on every phone for a day, three different ones, each from a real recipe; a new set tomorrow
const d1 = E.dailyTargets('2026-12-30'), d2 = E.dailyTargets('2026-12-30'), d3 = E.dailyTargets('2026-12-31');
assert.equal(d1.length, E.DAILY_COLORS);
assert.deepEqual(d1.map(t => t.hex), d2.map(t => t.hex), 'a day is the same everywhere');
assert.notDeepEqual(d1.map(t => t.hex), d3.map(t => t.hex), 'the next day is another');
assert.equal(E.dayNum('2026-12-30'), 1); assert.equal(E.dayNum('2026-11-19'), 1, 'a clock set before day 1 reads #1'); assert.equal(E.dayNum('2027-01-30'), 32); assert.equal(E.dayBefore('2027-01-01'), '2026-12-31');
for (let k = 0; k < 120; k++) {
  const ts = E.targets('t' + k, 3);
  for (const t of ts) {
    const tot = t.amounts.reduce((a, b) => a + b, 0);
    assert.equal(E.scoreOf(t.amounts, t.lab), 100, 'its own recipe scores 100');
    assert.ok(t.amounts.filter(v => v / tot >= 0.08).length >= 2, 'never a paint straight from the tube');
    assert.ok(tot <= E.CAP, 'it fits in the tin');
  }
  assert.ok(E.de2000(ts[0].lab, ts[1].lab) > 3 && E.de2000(ts[1].lab, ts[2].lab) > 3, 'a set is not three alike');
  // Every name reads in every language, and a set never names two colours alike
  for (const lang of Object.keys(LOCALES)) {
    const names = ts.map(t => colorName(lang, t.name));
    for (const n of names) assert.match(n, /^\p{L}[\p{L} '-]+$/u, `${lang}: ${n}`);
    assert.equal(new Set(names).size, 3, `${lang}: three names`);
  }
}

// The hints: on 300 real mistakes, never a number, a paint named below 90 only, and following one helps
const rnd = E.rng('hints');
let named = 0, helped = 0;
for (let k = 0; k < 300; k++) {
  const t = E.makeTarget('h' + k), a = t.amounts.slice(), nz = E.ALL.filter(i => a[i] > 0), i = nz[Math.floor(rnd() * nz.length)], m = Math.floor(rnd() * 3);
  if (m === 0) a[i] *= 0.3 + rnd() * 0.4; else if (m === 1) a[i] *= 1.6 + rnd() * 1.5; else a[Math.floor(rnd() * 5)] += 0.1 + rnd() * 0.5;
  const r = E.judge(a, t);
  for (const lang of Object.keys(LOCALES)) {
    const text = hintText(lang, r.hint) + ' ' + r.tags.map(x => tagText(lang, x)).join(' ');
    assert.doesNotMatch(text.replace(/<[^>]+>/g, ''), /\d/, `${lang}: a hint never gives a number (${text})`);
  }
  if (r.s >= 90) assert.ok(r.hint.paint === undefined, 'from 90 up no paint is named');
  if (r.hint.paint === undefined) continue;
  named++;
  const tot = a.reduce((x, y) => x + y, 0);
  const tries = r.hint.kind === 'excess' ? [0.6].map(f => { const b = a.slice(); b[r.hint.paint] *= f; return b; })
    : [0.05, 0.15, 0.3].map(sh => { const b = a.slice(); b[r.hint.paint] += sh * tot; return b; });
  if (Math.max(...tries.map(b => E.scoreOf(b, t.lab))) > r.s) helped++;
}
assert.ok(named > 120, `most real mistakes name a paint (${named})`);
assert.ok(helped >= named - 2, `following the hint helps (${helped} of ${named})`);

// The shared card: one square and score per colour, 🔥 from 95
assert.equal(E.card([{ s: 96 }, { s: 70 }], [{ lab: [50, 60, 40] }, { lab: [60, -40, 10] }]), '🟧 96🔥  🟩 70');

// The texts: the same keys in every language, none empty (C-3); three steps at most (U-18)
const keys = Object.keys(LOCALES.es.ui).sort();
for (const [lang, L] of Object.entries(LOCALES)) {
  assert.deepEqual(Object.keys(L.ui).sort(), keys, lang + ': same keys as es');
  for (const k of keys) assert.ok(String(L.ui[k]).trim(), lang + '.' + k + ' is not empty');
  assert.ok(L.como.length <= 3, lang + ': up to three steps (U-18)');
  assert.equal(L.paints.length, 5, lang + ': five paints');
  assert.deepEqual(Object.keys(L.names.nouns).sort(), Object.keys(LOCALES.es.names.nouns).sort(), lang + ': every family has its nouns');
}
console.log(`hue engine: ok (hints name a paint ${named}/300, following it helps ${helped})`);
