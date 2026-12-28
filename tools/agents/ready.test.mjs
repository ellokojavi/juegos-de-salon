// Run: node tools/agents/ready.test.mjs
import assert from 'node:assert/strict';
import { patchOf, wide, telling, REVIEW_MINUTES } from './ready.mjs';
import { readFileSync } from 'node:fs';

assert.equal(patchOf('diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\n'), '@@ -1 +1 @@\n-a\n+b', 'as GitHub gives it: no trailing newline, or narrow.mjs does not fit it');
assert.equal(patchOf(''), '');

const graph = { a: ['base.css', 'a.js'], b: ['base.css'], c: ['base.css'], d: ['base.css'] };
const loads = (c, f) => c.includes(f);
assert.deepEqual(wide(['public/base.css', 'public/a.js', 'docs/x.md'], graph, loads), [{ file: 'public/base.css', pages: 4 }], 'a file every page loads is named');
assert.deepEqual(wide(['public/base.css#uses=x'], graph, loads), [], 'a narrowed module is not');

assert.deepEqual(telling('ok\n✗ one\nnoise'), ['✗ one']);
assert.deepEqual(telling('at x\nSyntaxError: bad\nFAILED a.test.mjs'), ['SyntaxError: bad', 'FAILED a.test.mjs'], 'why a test file failed, not only that it did');
assert.deepEqual(telling('boom'), ['boom'], 'a run that fails with no mark still says something');

assert.doesNotMatch(readFileSync(new URL('./push-guard.mjs', import.meta.url), 'utf8'), /from '\.\/ready\.mjs'/, 'the push guard never imports ready.mjs, which runs it: both would wait for ever');

const player = readFileSync(new URL('../../.claude/agents/player.md', import.meta.url), 'utf8');
assert.ok(player.includes(`${REVIEW_MINUTES} minutes`), 'the player agent is told the same time the clock gives');
console.log('✓ ready: the scope is read as GitHub reads it, and the wide files are named');
