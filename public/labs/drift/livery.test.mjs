/**
 * Drift's car (livery.js, the redesign B1), in node: the colour, the number and the name kept, read back sound;
 * the name as the car paints it (font5x7.js).
 *   node public/labs/drift/livery.test.mjs
 */
import assert from 'node:assert/strict';
import { COLOURS, NUMBER, DEFAULT, clean, load, save, shades, mixHex, key } from './livery.js';
import { carText, runs, CAR_TEXT_MAX } from './font5x7.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

ok('a new phone races the car’s own: pink, 17, its name not chosen yet', () => {
  assert.deepEqual(load(mem()), DEFAULT);
  assert.deepEqual(DEFAULT, { colour: 'pink', number: 17, name: null });
  assert.equal(COLOURS.pink, '#ff2e88');
});

ok('a choice is kept on the phone and read back', () => {
  const s = mem();
  save({ colour: 'blue', number: 7, name: 'Javi' }, s);
  assert.deepEqual(load(s), { colour: 'blue', number: 7, name: 'JAVI' });
  assert.notEqual(key(load(s)), key(DEFAULT));
  assert.notEqual(key({ ...load(s), name: '' }), key(load(s)));
  // A save from before names were kept: not chosen yet
  s.setItem('juegos-de-salon:drift:livery', JSON.stringify({ colour: 'red', number: 3 }));
  assert.deepEqual(load(s), { colour: 'red', number: 3, name: null });
});

ok('anything else falls back to the car’s own: an unknown colour, a number out of 1…99, a broken save', () => {
  assert.deepEqual(clean({ colour: 'gold', number: 7 }), { colour: 'pink', number: 7, name: null });
  for (const bad of [0, 100, -3, 'x', null]) assert.equal(clean({ colour: 'red', number: bad }).number, 17, String(bad));
  assert.equal(clean({ colour: 'red', number: '42' }).number, 42);
  assert.equal(clean({ number: NUMBER.max }).number, 99);
  const s = mem(); s.setItem('juegos-de-salon:drift:livery', '{oops'); assert.deepEqual(load(s), DEFAULT);
});

ok('the name as the car paints it: capitals, no accents, Ñ as N, at most 12 characters (whole words while they fit), nothing else', () => {
  assert.equal(carText('José Ñuñez'), 'JOSE NUNEZ');
  assert.equal(carText('  ana   maría  '), 'ANA MARIA');
  assert.equal(carText('🙂 Zoë!'), 'ZOE');
  assert.equal(carText("D'Arcy-Lee Jr."), "D'ARCY-LEE");
  assert.equal(carText('Maximiliano Fernández'), 'MAXIMILIANO');
  assert.equal(carText('Supercalifragilistico'), 'SUPERCALIFRA');
  assert.equal(carText('Supercalifragilistico').length, CAR_TEXT_MAX);
  assert.equal(carText(''), ''); assert.equal(carText(null), ''); assert.equal(carText('🙂'), '');
  // The font: every pixel row of a letter inside its 5 columns; a character 6 apart
  const r = runs('AB1');
  assert.equal(r.cols, 17); assert.equal(r.rows, 7);
  for (const q of r.runs) { const c = q.col % 6; assert.ok(c + q.len <= 5 && q.row >= 0 && q.row < 7, JSON.stringify(q)); }
  assert.ok(runs('I').runs.some(q => q.row === 0 && q.col === 1 && q.len === 3));
  assert.deepEqual(runs(''), { runs: [], cols: 0, rows: 7 });
});

ok('every colour has its shades: lighter lit, darker in shadow, darkest deep', () => {
  const lum = h => [1, 3, 5].reduce((t, i) => t + parseInt(h.slice(i, i + 2), 16), 0);
  for (const [id, c] of Object.entries(COLOURS)) {
    const s = shades(c);
    assert.ok(lum(s.light) > lum(s.body) && lum(s.body) > lum(s.dark) && lum(s.dark) > lum(s.deep), id);
    for (const k of ['body', 'light', 'dark', 'deep', 'roof', 'spoiler', 'mirror']) assert.match(s[k], /^#[0-9a-f]{6}$/, `${id} ${k}`);
  }
  assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
});

console.log(`${n} tests, all green`);
