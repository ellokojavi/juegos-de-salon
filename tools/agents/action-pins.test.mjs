// Every action in our workflows is GitHub's own and pinned to a commit, with its version beside it (action-pins.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { badPin, files, repin, uses } from './action-pins.mjs';

const A = 'a'.repeat(40), B = 'b'.repeat(40);

test('a pin is a commit of one of GitHub\'s actions, with its version', () => {
  const [ok, tag, other, mute] = uses(`      - uses: actions/checkout@${A} # v4.4.0\n        uses: actions/cache@v4\n      - uses: someone/thing@${A} # v1.0.0\n      - uses: actions/cache@${A}\n    uses: ./.github/workflows/e2e.yml\n`);
  assert.equal(badPin(ok), null);
  assert.match(badPin(tag), /not pinned/);
  assert.match(badPin(other), /not one of GitHub/);
  assert.match(badPin(mute), /version/);
});

test('an update moves a pin inside its major and leaves the rest alone', () => {
  const y = `      - uses: actions/checkout@${A} # v4.4.0\n      - uses: actions/cache@${A} # v4.1.0\n    uses: ./.github/workflows/e2e.yml\n`;
  assert.equal(repin(y, { 'actions/checkout@v4': { sha: B, version: 'v4.5.0' } }), y.replace(`checkout@${A} # v4.4.0`, `checkout@${B} # v4.5.0`));
});

test('every workflow is pinned', () => {
  const all = files().flatMap(f => uses(readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')).map(u => ({ f, why: badPin(u) })));
  assert.ok(all.length > 50, 'the reader finds the uses');
  assert.deepEqual(all.filter(x => x.why).map(x => `${x.f}: ${x.why}`), [], 'pin it: node tools/agents/action-pins.mjs says how in its header');
});
