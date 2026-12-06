// Drift: upright or sideways (orient.js): the cover's choice kept on the phone, and when the page turns itself
import assert from 'node:assert/strict';
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const O = await import('./orient.js');

assert.deepEqual(O.load(), { pick: 'landscape' }, 'a new phone: sideways (the owner, 2026-12-05)');
O.keep({ pick: 'landscape' });
assert.deepEqual(O.load(), { pick: 'landscape' }, 'kept');
mem.set(O.ORIENT_KEY, '{"asked":true,"pick":"landscape","runs":7}');
assert.deepEqual(O.load(), { pick: 'landscape' }, 'the earlier save (asked, runs) still gives its pick');
mem.set(O.ORIENT_KEY, '{"pick":"diagonal"}');
assert.deepEqual(O.load(), { pick: 'landscape' }, 'a broken save: sideways');
mem.set(O.ORIENT_KEY, '{nope');
assert.deepEqual(O.load(), { pick: 'landscape' }, 'unreadable: sideways');

// The page turns itself only for Horizontal on a screen still taller than wide
assert.equal(O.turnedNow(true, true), true, 'Horizontal, held upright (or the rotation locked): the page turns');
assert.equal(O.turnedNow(true, false), false, 'Horizontal, the browser already sideways: its own landscape');
assert.equal(O.turnedNow(false, true), false, 'Vertical: never');
console.log('✓ orient: the cover\'s choice kept on the phone; the page turns itself only for Horizontal on an upright screen');
