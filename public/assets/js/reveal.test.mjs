// reveal.js: how far to scroll for an opened block, and the ease
import assert from 'node:assert/strict';
import { revealBy, easeInOut } from './reveal.js';
assert.equal(revealBy(100, 500, 800), 0, 'already in view: no scroll');
assert.equal(revealBy(300, 1000, 800), 212, 'its bottom into view, 12 px clear');
assert.equal(revealBy(200, 1500, 800), 188, 'taller than the screen: its top, 12 px clear');
assert.equal(revealBy(5, 1500, 800), 0, 'never up');
assert.equal(easeInOut(0), 0); assert.equal(easeInOut(1), 1); assert.equal(easeInOut(0.5), 0.5);
assert.ok(easeInOut(0.1) < 0.1 && easeInOut(0.9) > 0.9, 'slow at both ends');
console.log('✓ reveal');
