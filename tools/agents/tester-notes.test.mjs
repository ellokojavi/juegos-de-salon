// tester-notes.mjs: which notes wait, how one is written out for a session (never the key's hash), its pictures.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { notesOf, noteMd, line, jpegOf, pullNote, stateOf, takeable, STALE_MS, syncPlan, issueTitle, issueBody, prActions } from './tester-notes.mjs';

const K = 'f'.repeat(64);
const ctx = JSON.stringify({ url: '/hangman/?test', screen: 'screen-game', lang: 'es', size: '412×915@2.6', release: '3.2.1', flags: { 'chip-emoji': 'on', 'cup-talk': 'off' }, errors: ['TypeError: x @ js/a.js:3'], state: { round: 3 } });
const tree = {
  '1765950000000-bbbb': { texto: 'segunda', k: K, ctx, at: 1765950000000, img: 'data:image/jpeg;base64,/9j/', area: 'data:image/jpeg;base64,/9j/AA', box: { x: 0.1, y: 0.2, w: 0.3, h: 0.4 }, tester: 'Javi' },
  '1765940000000-aaaa': { texto: 'primera', k: K, ctx: '{}', at: 1765940000000 },
  '1765930000000-cccc': { texto: 'hecha', k: K, ctx: '{}', at: 1765930000000, done: 1765960000000, pr: 2400, result: 'Fixed' },
};
assert.deepEqual(notesOf(tree).map(([id]) => id), ['1765940000000-aaaa', '1765950000000-bbbb'], 'the waiting ones, oldest first');
assert.equal(notesOf(tree, true).length, 3, '--all: every one');
assert.equal(notesOf(null).length, 0);
assert.deepEqual(stateOf({ ctx: 'not json' }), {}, 'a broken state reads as empty');

const md = noteMd('1765950000000-bbbb', tree['1765950000000-bbbb']);
assert.ok(!md.includes(K), 'the key\'s hash is never written out');
assert.match(md, /> segunda/, 'the note, quoted as data');
assert.match(md, /\*\*Page:\*\* \/hangman\/\?test/);
assert.match(md, /chip-emoji \(on\), cup-talk \(off\)/, 'the flags, on or off');
assert.match(md, /"round": 3/, 'the game\'s own state');
assert.match(md, /TypeError/, 'the errors');
assert.match(md, /area\.jpg/, 'the area\'s picture is named');
assert.match(md, /\(Pacific\)/, 'times in Pacific (D-561)');
assert.match(line(['1765930000000-cccc', tree['1765930000000-cccc']]), /✓ #2400/, 'a done one says its PR');

// What a session working by hand may take (`pending`, `claim`): never a failed one, never one taken in the last two hours
const now = 1765970000000;
const busy = { ...tree,
  '1765941000000-dddd': { texto: 'no se pudo', ctx: '{}', at: 1765941000000, failed: now - 1, result: 'needs the owner' },
  '1765942000000-eeee': { texto: 'en eso', ctx: '{}', at: 1765942000000, working: now - 60000 },
  '1765943000000-ffff': { texto: 'quedó colgada', ctx: '{}', at: 1765943000000, working: now - STALE_MS - 1 },
};
assert.deepEqual(takeable(busy, now).map(([id]) => id), ['1765940000000-aaaa', '1765943000000-ffff', '1765950000000-bbbb'],
  'the waiting ones a session can take, oldest first: a session that died leaves its note to the next');
assert.match(line(['1765941000000-dddd', busy['1765941000000-dddd']]), /✗ needs the owner/, 'a failed one says why');
assert.match(line(['1765942000000-eeee', busy['1765942000000-eeee']]), /⏳ taken/, 'a taken one says so');

assert.equal(jpegOf('data:image/png;base64,AA'), null, 'JPEG only');
assert.deepEqual([...jpegOf('data:image/jpeg;base64,/9j/')], [0xff, 0xd8, 0xff]);
const dir = mkdtempSync(join(tmpdir(), 'tn-'));
const files = pullNote('1765950000000-bbbb', tree['1765950000000-bbbb'], dir);
assert.equal(files.length, 3, 'note.md, full.jpg and area.jpg');
assert.ok(existsSync(join(dir, '1765950000000-bbbb', 'area.jpg')) && readFileSync(join(dir, '1765950000000-bbbb', 'note.md'), 'utf8').startsWith('# Tester note'));
assert.equal(pullNote('1765940000000-aaaa', tree['1765940000000-aaaa'], dir).length, 1, 'no picture, only the note');

// The notes as GitHub issues (no job on the Mac, 2026-12-18): a new note gets an issue, a note whose issue closed gets settled
const synced = {
  'a': { texto: 'nueva', ctx: '{}', at: 1 },
  'b': { texto: 'con issue abierto', ctx: '{}', at: 2, issue: 10 },
  'c': { texto: 'issue cerrado', ctx: '{}', at: 3, issue: 11 },
  'd': { texto: 'ya hecha', ctx: '{}', at: 4, issue: 12, done: 5 },
  'e': { texto: 'falló', ctx: '{}', at: 5, issue: 13, failed: 6 },
};
assert.deepEqual(syncPlan(synced, [10]), { create: ['a'], settle: ['c'] }, 'open the new one, settle the closed one; done and failed ones are left');
assert.deepEqual(syncPlan({}, []), { create: [], settle: [] });
assert.match(issueTitle('x', { texto: 'Problema de CSS', ctx: JSON.stringify({ url: '/labs/double-up/' }) }), /^📝 \/labs\/double-up\/: Problema de CSS$/);
const ib = issueBody('1797630473131-nooc', { texto: 'Problema de CSS', ctx: '{}', at: 1, k: K, img: 'data:image/jpeg;base64,/9j/', area: 'data:image/jpeg;base64,/9j/' }, 'o/r');
assert.ok(!ib.includes(K), 'the key\'s hash never reaches the issue');
assert.match(ib, /raw\.githubusercontent\.com\/o\/r\/tester-notes\/notes\/1797630473131-nooc\/full\.jpg/, 'the picture, from the branch');
assert.match(ib, /area\.jpg/);


// The cloud task's PRs: merged when clean, updated when behind; a 🔴 one waits for the owner; other branches are not ours
assert.deepEqual(prActions([
  { number: 1, headRefName: 'tester-note-12', labels: [], mergeStateStatus: 'CLEAN' },
  { number: 2, headRefName: 'tester-note-13', labels: [], mergeStateStatus: 'BEHIND' },
  { number: 3, headRefName: 'tester-note-14', labels: [{ name: 'needs-owner' }], mergeStateStatus: 'CLEAN' },
  { number: 4, headRefName: 'tester-note-15', labels: [], mergeStateStatus: 'BLOCKED' },
  { number: 5, headRefName: 'some-feature', labels: [], mergeStateStatus: 'CLEAN' },
]), { merge: [1], update: [2] });

console.log('✓ tester notes tool');
