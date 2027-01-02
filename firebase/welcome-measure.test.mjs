// The first-visit welcome's own counters (D-645): every change the page sends is one the rules take, and nothing
// else is. Runs the real rules in tools/firebase/rules-sim.mjs.
import assert from 'node:assert/strict';
import { createDb } from '../tools/firebase/rules-sim.mjs';
import { welcomeChanges, WELCOME_EVENTS, lookBand, returnEvents } from '../public/assets/js/welcome-measure.js';

const now = Date.UTC(2027, 0, 15, 20), d = Math.floor(now / 864e5);
const at = ch => Object.fromEntries(Object.entries(ch).map(([k, v]) => [`stats/prod/days/${d}/${k}`, v]));
const INC = { '.sv': { increment: 1 } };
const db = createDb();
for (const e of WELCOME_EVENTS) assert.equal(db.update(at(welcomeChanges([e])), { now }), true, e);
assert.equal(db.update(at(welcomeChanges(['card', 'look2'], { game: 'linea-de-tiempo' })), { now }), true, 'a card, its band and its game');
assert.equal(db.update(at(welcomeChanges([], { row: 'dexterity' })), { now }), true, 'a row filtered');
assert.equal(db.get(`stats/prod/days/${d}/welcome/games/linea-de-tiempo`), 1);
assert.equal(db.update({ [`stats/prod/days/${d}/welcome/nope`]: INC }, { now }), false, 'an unknown event');
assert.equal(db.update({ [`stats/prod/days/${d}/welcome/card`]: 5 }, { now }), false, 'only one up at a time');
assert.equal(db.update({ [`stats/prod/days/${d}/welcome/games/Bad Id`]: INC }, { now }), false, 'a game id is plain');
assert.deepEqual(Object.keys(welcomeChanges(['card', 'nope'], { game: 'x y' })), ['welcome/card'], 'the page drops what the rules would refuse');

assert.equal(lookBand(0), 'look1'); assert.equal(lookBand(1), 'look1'); assert.equal(lookBand(5), 'look2'); assert.equal(lookBand(6), 'look3');
assert.deepEqual(returnEvents(null, null, '2027-01-15'), [], 'never welcomed');
assert.deepEqual(returnEvents('2027-01-15', null, '2027-01-15'), [], 'still the day it was welcomed');
assert.deepEqual(returnEvents('2027-01-15', null, '2027-01-16'), ['back', 'next'], 'the next day');
assert.deepEqual(returnEvents('2027-01-31', null, '2027-02-01'), ['back', 'next'], 'across a month');
assert.deepEqual(returnEvents('2027-01-15', null, '2027-01-20'), ['back'], 'a later day');
assert.deepEqual(returnEvents('2027-01-15', '1', '2027-01-16'), [], 'counted once');
console.log('✓ welcome measure');
