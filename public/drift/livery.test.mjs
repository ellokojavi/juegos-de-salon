/**
 * Drift's car (livery.js, the redesign B1), in node: the colour and the number kept, read back sound;
 * the name and flag the profile's (never typed, 2026-12-01), the name as the car paints it (font5x7.js);
 * a flag's squares (flagpix.js).
 *   node public/drift/livery.test.mjs
 */
import assert from 'node:assert/strict';
import { COLOURS, NUMBER, DEFAULT, clean, load, save, shades, mixHex, key, driver, flagOf, ghostColour, ghostPattern, ghostCarKey, firstCar } from './livery.js';
import { encode, decode } from './rivals.js';
import { runsOf, flagGrid } from './flagpix.js';
import { carText, runs, CAR_TEXT_MAX } from './font5x7.js';

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('✓', name); };
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

ok('a new phone races the car’s own: pink, 17', () => {
  assert.deepEqual(load(mem()), DEFAULT);
  assert.deepEqual(DEFAULT, { colour: 'pink', number: 17, pattern: 'plain' });
  assert.equal(COLOURS.pink, '#ff2e88');
});

ok('a choice is kept on the phone and read back', () => {
  const s = mem();
  save({ colour: 'blue', number: 7, pattern: 'holo' }, s);
  assert.deepEqual(load(s), { colour: 'blue', number: 7, pattern: 'holo' });
  assert.notEqual(key(load(s)), key(DEFAULT));
  // A save from when the name was typed: the name is dropped (it is the profile's now)
  s.setItem('juegos-de-salon:drift:livery', JSON.stringify({ colour: 'red', number: 3, name: 'CUALQUIERA' }));
  assert.deepEqual(load(s), { colour: 'red', number: 3, pattern: 'plain' });
});

ok('anything else falls back to the car’s own: an unknown colour, a number out of 1…99, a broken save', () => {
  assert.deepEqual(clean({ colour: 'gold', number: 7 }), { colour: 'pink', number: 7, pattern: 'plain' });
  for (const bad of [0, 100, -3, 'x', null]) assert.equal(clean({ colour: 'red', number: bad }).number, 17, String(bad));
  assert.equal(clean({ colour: 'red', number: '42' }).number, 42);
  assert.equal(clean({ number: NUMBER.max }).number, 99);
  const s = mem(); s.setItem('juegos-de-salon:drift:livery', '{oops'); assert.deepEqual(load(s), DEFAULT);
});

ok('the name and the flag are the profile’s: as the car paints it, with its country; none without a profile', () => {
  const s = mem();
  assert.deepEqual(driver(s), { name: '', co: '' });
  s.setItem('juegos-de-salon:jugador', JSON.stringify({ jid: 'abcd1234', n: 'José Ñuñez', co: 'CL' }));
  assert.deepEqual(driver(s), { name: 'JOSE NUNEZ', co: 'CL' });
  s.setItem('juegos-de-salon:jugador', JSON.stringify({ jid: 'abcd1234', n: 'Ana', co: 'xx' }));
  assert.deepEqual(driver(s), { name: 'ANA', co: '' });
  // (not a player's id: no profile)
  s.setItem('juegos-de-salon:jugador', JSON.stringify({ jid: 'no', n: 'Ana', co: 'CL' }));
  assert.deepEqual(driver(s), { name: '', co: '' });
  assert.equal(flagOf('CL'), '🇨🇱'); assert.equal(flagOf('BR'), '🇧🇷'); assert.equal(flagOf(''), ''); assert.equal(flagOf('chile'), '');
  // Another name or country is another car to draw
  assert.notEqual(key({ ...DEFAULT, name: 'ANA', co: 'CL' }), key({ ...DEFAULT, name: 'ANA', co: 'AR' }));
  assert.notEqual(key({ ...DEFAULT, name: 'ANA' }), key(DEFAULT));
});

ok('a flag’s squares: one run per stretch of one colour in a row; no canvas, no flag', () => {
  const W = [255, 255, 255], B = [0, 57, 166], R = [213, 43, 30];
  const grid = { cols: 4, rows: 2, cells: [B, W, W, W, R, R, R, null] };
  assert.deepEqual(runsOf(grid), [{ col: 0, row: 0, len: 1, rgb: B }, { col: 1, row: 0, len: 3, rgb: W }, { col: 0, row: 1, len: 3, rgb: R }]);
  // (a shade within 1/16 of a channel is the same colour: an emoji's soft edges)
  assert.equal(runsOf({ cols: 3, rows: 1, cells: [W, [250, 252, 248], W] }).length, 1);
  assert.equal(flagGrid('🇨🇱'), null, 'in node there is no canvas to draw the emoji on');
  assert.equal(flagGrid(''), null);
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

ok('a ghost wears the colour its driver raced in; one without, a colour of its own, the same every time', () => {
  assert.equal(ghostColour({ colour: 'blue' }), 'blue');
  assert.equal(decode(encode({ v: 4, s: [], gates: [], colour: 'green' })).colour, 'green', 'the board keeps it');
  const a = ghostColour({ name: 'Luis' }), b = ghostColour({ name: 'Luis' });
  assert.ok(COLOURS[a] && a === b);
  // (three without a name: three colours, none the car's own pink)
  const three = [0, 1, 2].map(i => ghostColour({}, i));
  assert.equal(new Set(three).size, 3);
  assert.ok(!three.includes(DEFAULT.colour));
  assert.ok(COLOURS[ghostColour({ colour: 'gold' })], 'an unknown colour falls back');
});

console.log(`${n} tests, all green`);

ok('a ghost races in the design its driver raced in; an old run or a simulated one, plain', () => {
  assert.equal(ghostPattern({ pattern: 'holo' }), 'holo');
  assert.equal(ghostPattern({ pattern: 'gold' }), 'gold', 'a prize its driver won');
  for (const g of [{}, { pattern: 'tiger' }, null]) assert.equal(ghostPattern(g), 'plain');
  // Kept with the run on the board, with the country for the flag
  const back = decode(encode({ v: 4, time: 1, colour: 'blue', pattern: 'flag', co: 'CL' }));
  assert.equal(back.pattern, 'flag'); assert.equal(back.co, 'CL');
  assert.ok(!('pattern' in decode(encode({ v: 4, pattern: 'plain' }))));
  // One car per colour and design; the flag's also per country
  assert.notEqual(ghostCarKey('blue', 'flag', 'CL'), ghostCarKey('blue', 'flag', 'AR'));
  assert.equal(ghostCarKey('blue', 'holo', 'CL'), ghostCarKey('blue', 'holo', 'AR'));
});

ok('a new player gets a first car at random, once; a phone with a car or a run keeps its own (the owner, 2026-12-06)', () => {
  const mem = (o = {}) => ({ o, get length() { return Object.keys(this.o).length; }, key(i) { return Object.keys(this.o)[i]; }, getItem(k) { return k in this.o ? this.o[k] : null; }, setItem(k, v) { this.o[k] = String(v); } });
  const fresh = mem();
  assert.equal(firstCar(fresh, () => 0.99), true);
  const car = JSON.parse(fresh.getItem('juegos-de-salon:drift:livery'));
  assert.deepEqual(car, { colour: Object.keys(COLOURS).at(-1), number: 99, pattern: 'plain' });
  assert.equal(firstCar(fresh), false, 'only once');
  assert.equal(firstCar(mem({ 'juegos-de-salon:drift:ghost:c01': '{}' })), false, 'a player who raced keeps the car they had');
});
