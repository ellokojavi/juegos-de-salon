// Tester notes (lab flag tester-note): only a lab key holder writes one (its key's hash must be in
// labsLlaves/), once, in its shape; only the owner reads them and marks them done.
import assert from 'node:assert/strict';
import { createDb, loadRules } from '../tools/firebase/rules-sim.mjs';

const OWNER = 'TrNylkeOFXNhnTPWAApebKvbI3F2';
const K = 'a'.repeat(64);
const db = createDb(undefined, { labsLlaves: { [K]: 'Javi' } });
const w = (changes, uid = null) => db.update(changes, { uid });
const TS = { '.sv': 'timestamp' };
const note = (extra = {}) => ({ texto: 'el botón tapa el puntaje', k: K, ctx: '{"url":"/hangman/"}', v: '3.2.1', at: TS, ...extra });
const JPG = 'data:image/jpeg;base64,AAAA';

assert.equal(w({ 'testerNotes/1765950000000-ab12': note() }), true, 'a key holder writes a note, signed out');
assert.equal(w({ 'testerNotes/1765950000001-ab12': note({ img: JPG, area: JPG, box: { x: 0.1, y: 0.2, w: 0.3, h: 0.4 }, tester: 'Javi' }) }), true, 'with the picture, the area and its box');
assert.equal(w({ 'testerNotes/1765950000000-ab12': note({ texto: 'otra' }) }), false, 'a note is never rewritten by a tester');
assert.equal(w({ 'testerNotes/1765950000002-ab12': note({ k: 'b'.repeat(64) }) }), false, 'a key that is not in labsLlaves/ writes nothing');
assert.equal(w({ 'testerNotes/1765950000003-ab12': note({ k: 'labsLlaves' }) }), false, 'the hash is 64 hex, never a path');
assert.equal(w({ 'testerNotes/1765950000004-ab12': note({ img: 'data:image/png;base64,AAAA' }) }), false, 'a JPEG only');
assert.equal(w({ 'testerNotes/1765950000005-ab12': note({ img: 'data:image/jpeg;base64,' + 'A'.repeat(700001) }) }), false, 'a picture within 700,000 characters');
assert.equal(w({ 'testerNotes/1765950000006-ab12': note({ box: { x: 0.1, y: 0.2, w: 1.3, h: 0.4 } }) }), false, 'the box in fractions of the picture');
assert.equal(w({ 'testerNotes/1765950000007-ab12': note({ ctx: 'x'.repeat(4001) }) }), false, 'the state within 4000');
assert.equal(w({ 'testerNotes/1765950000008-ab12': note({ who: 'x' }) }), false, 'nothing else');
assert.equal(w({ 'testerNotes/bad-id': note() }), false, 'the id is the time and four letters');
assert.equal(w({ 'testerNotes/1765950000009-ab12': note({ texto: '' }) }), false, 'a note says something');
const { texto, ...noText } = note();
assert.equal(w({ 'testerNotes/1765950000010-ab12': noText }), false, 'texto is required');
assert.equal(w({ 'testerNotes/1765950000000-ab12/done': 1765950100000 }), false, 'a tester does not mark it done');
assert.equal(w({ 'testerNotes/1765950000000-ab12/done': 1765950100000, 'testerNotes/1765950000000-ab12/result': 'Fixed in the PR', 'testerNotes/1765950000000-ab12/pr': 2400 }, OWNER), true, 'the owner marks it done, with what was done and its PR');
assert.equal(w({ 'testerNotes/1765950000000-ab12': null }, OWNER), true, 'the owner deletes one');
const r = loadRules();
assert.match(r.testerNotes['.read'], new RegExp(OWNER), 'only the owner reads the notes');
console.log('✓ tester notes rules');
