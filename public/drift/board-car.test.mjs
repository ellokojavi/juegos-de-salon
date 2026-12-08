// The car beside each time on the cover's ranking (board-car.js, lab `drift-board-cars`): what it wears.
import assert from 'node:assert/strict';
import { carLook } from './board-car.js';
import { ghostColour } from './livery.js';

assert.deepEqual(carLook({ c: 'blue', p: 'checker', co: 'AR' }, 'Olga'), { colour: 'blue', pattern: 'checker', co: 'AR' }, 'the car its time was driven in');
assert.deepEqual(carLook({ c: 'red' }, 'Luis'), { colour: 'red', pattern: 'plain', co: '' }, 'a colour alone: plain');
// A time kept before the car was, or a stand-in's: the colour its ghost races in (its name's), plain
assert.deepEqual(carLook({}, '🇨🇱 Ana'), { colour: ghostColour({ name: '🇨🇱 Ana' }), pattern: 'plain', co: '' });
assert.equal(carLook({ c: 'chrome', p: 'flames' }, 'X').pattern, 'plain', 'an unknown colour: its design is not trusted either');
assert.equal(carLook({ c: 'pink', p: 'zigzag' }).pattern, 'plain', 'an unknown design: plain');
console.log('board-car: ok');
