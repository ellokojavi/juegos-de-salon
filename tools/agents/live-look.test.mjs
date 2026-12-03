// live-look.mjs: its arguments and the release a live page names.
//   node tools/agents/live-look.test.mjs
import assert from 'node:assert/strict';
import { parse, releaseSha } from './live-look.mjs';

const o = parse(['labs/drift/', '--pr', '2100', '--until', 'x === 1', '--shot', 'pits']);
assert.deepEqual([o.path, o.pr, o.until, o.shot, o.width, o.wait], ['/labs/drift/', 2100, 'x === 1', 'pits', 390, 25]);
assert.equal(parse(['/']).until, "document.readyState === 'complete'", 'by default, the page has loaded');
assert.equal(releaseSha('<meta name="release" content="2026.12.3-15a9e48">'), '15a9e48');
assert.equal(releaseSha('<html></html>'), null);
const side = parse(['/labs/drift/', '--width', '844', '--height', '390']);
assert.deepEqual([side.width, side.height], [844, 390], 'a page seen sideways');
assert.equal(o.height, null, 'by default, upright (2.16 × the width)');
console.log('✓ live-look: arguments, sideways too, and the commit a live page names');
