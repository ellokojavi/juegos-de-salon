// Run: node public/assets/js/tester-note.test.mjs
// The «T» tab's note: the area a drag marks, and moving it once marked (the owner, 2026-12-18)
import assert from 'node:assert/strict';
import { boxFrom, onBox, moveBox, NOTE_TEXTS } from './tester-note.js';

// A drag marks an area as fractions of the picture; a tap is not one
assert.deepEqual(boxFrom({ x: 20, y: 10 }, { x: 70, y: 30 }, 100, 100), { x: 0.2, y: 0.1, w: 0.5, h: 0.2 });
assert.equal(boxFrom({ x: 20, y: 10 }, { x: 21, y: 11 }, 100, 100), null, 'a tap is not an area');

// Where a drag starts says what it does: on the area, it moves it; off it, a new one
const b = { x: 0.2, y: 0.1, w: 0.5, h: 0.2 };
assert.ok(onBox(b, 0.3, 0.2) && onBox(b, 0.2, 0.1) && onBox(b, 0.7, 0.3), 'inside and on its edges');
assert.ok(!onBox(b, 0.1, 0.2) && !onBox(b, 0.3, 0.5) && !onBox(null, 0.3, 0.2), 'outside, or no area yet');

// Moving keeps its size, follows the finger, and never goes past the picture's edge
assert.deepEqual(moveBox(b, 0.1, 0.4), { x: 0.3, y: 0.5, w: 0.5, h: 0.2 });
assert.deepEqual(moveBox(b, 0.9, 0.9), { x: 0.5, y: 0.8, w: 0.5, h: 0.2 }, 'stops at the right and bottom edges');
assert.deepEqual(moveBox(b, -0.9, -0.9), { x: 0, y: 0, w: 0.5, h: 0.2 }, 'stops at the left and top edges');
assert.deepEqual(moveBox({ x: 0, y: 0, w: 1, h: 1 }, 0.3, 0.3), { x: 0, y: 0, w: 1, h: 1 }, 'the whole picture has nowhere to go');

// The line that takes the hint's place says it moves, in every language, short enough for the row at 320 px
for (const [lang, t] of Object.entries(NOTE_TEXTS)) assert.ok(t.marked.length <= 26, `${lang}: «${t.marked}» fits the row beside «${t.clear}»`);

console.log('✓ tester note: the marked area and its move');
