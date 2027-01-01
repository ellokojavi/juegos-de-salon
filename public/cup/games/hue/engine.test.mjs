// Run: node public/cup/games/hue/engine.test.mjs
// 🎨 Matiz in La Copa: the day's seed, its three colours, the score 0 to 100 and the tiebreak.
import assert from 'node:assert/strict';
import { generateDay, score, total } from './engine.js';
import { result, breakdown } from './ui.js';
import { targets, DAILY_COLORS, dailyTargets } from '../../../hue/engine.js';
import { LOCALES } from '../../rules.js';
import TEXTS from './texts.js';

// The same for everyone in the cup, another each day and in the trial
assert.deepEqual(generateDay('ABCDE', 3), generateDay('ABCDE', 3));
const seeds = [generateDay('ABCDE', 3), generateDay('ABCDE', 4), generateDay('ABCDF', 3), generateDay('ABCDE', 3, { sal: 'ensayo' })].map(x => x.seed);
assert.equal(new Set(seeds).size, 4);
assert.ok(seeds.every(s => Number.isInteger(s) && s >= 0 && /^\d{1,10}$/.test(String(s))), 'a seed the page reads (?cup=)');
// What game.js deals for it: three colours, never the ones of the game's own daily colour
const cup = targets(`cup:${seeds[0]}`, DAILY_COLORS).map(t => t.hex);
assert.equal(new Set(cup).size, 3);
assert.notDeepEqual(cup, dailyTargets('2027-01-20').map(t => t.hex));

assert.equal(score([100, 100, 100]), 100);
assert.equal(score([90, 80, 70]), 80);
assert.equal(score([1, 1, 1]), 1);
assert.equal(score([]), 0);
assert.equal(score(undefined), 0);
assert.equal(score([1e9, 'x', -5]), 33, 'nothing out of range comes in');
// 240 and 241 of 300 both score 80; the one more point wins the tie
assert.equal(score([80, 80, 80]), score([80, 80, 81]));
const a = result({ scores: [80, 80, 81], card: '🟦 80  🟥 80  🟩 81' }), b = result({ scores: [80, 80, 80] });
assert.ok(a.d > b.d && a.d <= 1000 && a.s === 80 && a.resumen === '80' && /🟦/.test(a.t));
assert.equal(total([100, 100, 100]), 300);

const T = { ...LOCALES.es }, fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
assert.deepEqual(breakdown({}, { T, fmt }), [], 'nothing to explain before the end');
assert.equal(breakdown({ fin: true, scores: [80, 90, 71] }, { T, fmt })[0], 'Tus tres mezclas sacaron 80, 90 y 71. El promedio es 80.');
for (const l of ['en', 'pt']) assert.deepEqual(Object.keys(TEXTS[l].ui), Object.keys(TEXTS.es.ui));
console.log('✓ Matiz in La Copa');
