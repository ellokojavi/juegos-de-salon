// Drift: upright or sideways (orient.js): what is kept on the phone, and which races show the pill
import assert from 'node:assert/strict';
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const O = await import('./orient.js');

assert.deepEqual(O.load(), { asked: false, pick: 'portrait', runs: 0 }, 'a new phone: not asked, upright');
O.keep({ asked: true, pick: 'landscape', runs: 3 });
assert.deepEqual(O.load(), { asked: true, pick: 'landscape', runs: 3 }, 'kept');
mem.set(O.ORIENT_KEY, '{"asked":"yes","pick":"diagonal","runs":-2}');
assert.deepEqual(O.load(), { asked: false, pick: 'portrait', runs: 0 }, 'a broken save: as new');
mem.set(O.ORIENT_KEY, '{nope');
assert.deepEqual(O.load(), { asked: false, pick: 'portrait', runs: 0 }, 'unreadable: as new');

// The pill: upright, asked already, every HINT_EVERY races (never the first)
const shown = [];
for (let runs = 0; runs <= 12; runs++) if (O.hintNow({ asked: true, runs }, true)) shown.push(runs);
assert.deepEqual(shown, [4, 8, 12].filter(n => n % O.HINT_EVERY === 0), `every ${O.HINT_EVERY} races: ${shown}`);
assert.equal(O.hintNow({ asked: true, runs: 4 }, false), false, 'sideways already: no pill');
assert.equal(O.hintNow({ asked: false, runs: 4 }, true), false, 'before the question: no pill');
console.log('✓ orient: the choice kept on the phone, a broken save read as new; the pill every few races, upright only');
