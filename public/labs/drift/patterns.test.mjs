// Drift: the car's patterns (patterns.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATTERNS, PRIZES, paintAt, stripeOf, cleanPattern, owned, own, usable } from './patterns.js';
import { clean } from './livery.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('plain leaves the paint, every other pattern paints somewhere, in range', () => {
  assert.equal(paintAt('plain', '#ff2e88', [0, 0, 1]), null);
  const grid = { cols: 3, rows: 2, cells: [[255, 0, 0], [255, 255, 255], [0, 0, 255], [0, 0, 0], [0, 255, 0], [255, 0, 0]] };
  for (const id of PATTERNS.filter(p => p !== 'plain')) {
    let some = false;
    for (let x = -2; x <= 2; x += 0.25) for (const z of [0.5, 0.9, 1.4]) {
      const c = paintAt(id, '#2f6bff', [x, 0.5, z], grid);
      if (!c) continue;
      some = true;
      assert.equal(c.length, 3); for (const v of c) assert.ok(v >= 0 && v <= 1 && Number.isFinite(v), `${id} ${v}`);
    }
    assert.ok(some, id);
  }
});

test('the flag needs a flag; gold colours the stripes', () => {
  assert.equal(paintAt('flag', '#ff2e88', [0, 0, 1], null), null);
  assert.deepEqual(stripeOf('gold', '#ff0000'), [1, 0, 0]);
  assert.equal(stripeOf('pixel', '#ff0000'), null);
});

test('an unknown pattern is plain; a prize not held reads as plain, held it stays', () => {
  assert.equal(cleanPattern('tiger'), 'plain');
  assert.equal(clean({ colour: 'red', number: 5, pattern: 'holo' }).pattern, 'holo');
  for (const p of PRIZES) assert.equal(clean({ pattern: p }).pattern, 'plain', p);
  const s = mem();
  assert.deepEqual(owned(s), []);
  assert.ok(!usable('gold', s));
  own(['gold', 'nope'], s);
  assert.deepEqual(owned(s), ['gold']);
  assert.ok(usable('gold', s) && usable('pixel', s) && !usable('flag', s));
});

test('the prizes come in order: Cuadros, Dorado, Bandera', () => {
  assert.deepEqual(PRIZES, ['checker', 'gold', 'flag']);
});
