// live-look.mjs: its arguments and the release a live page names.
//   node tools/agents/live-look.test.mjs
import assert from 'node:assert/strict';
import { parse, releaseSha, releaseOf } from './live-look.mjs';

const o = parse(['drift/', '--pr', '2100', '--until', 'x === 1', '--shot', 'pits']);
assert.deepEqual([o.path, o.pr, o.until, o.shot, o.width, o.wait], ['/drift/', 2100, 'x === 1', 'pits', 390, 25]);
assert.equal(parse(['/']).until, "document.readyState === 'complete'", 'by default, the page has loaded');
assert.equal(releaseSha('<meta name="release" content="2026.12.3-15a9e48">'), '15a9e48');
assert.equal(releaseSha('<html></html>'), null);
// A page without its own mark (a bridge that only redirects) reads the home page's: it never waits in silence on it
assert.equal(releaseOf('<html><script>location.replace(\'../photon/\')</script></html>', '<meta name="release" content="2026.12.8-b7fe40b">'), 'b7fe40b');
assert.equal(releaseOf('<meta name="release" content="2026.12.8-aaaaaaa">', '<meta name="release" content="2026.12.8-bbbbbbb">'), 'aaaaaaa');
assert.equal(parse(['/panel/', '--text', 'La noche de hoy']).until, 'document.body.innerText.toLowerCase().includes("la noche de hoy")', '--text waits for the words in the page, drawn in capitals or not');
assert.equal('text' in parse(['/', '--text', 'x']), false, '--text leaves only --until behind');
assert.equal(parse(['/']).within, 20, '--until waits 20 s by default');
assert.equal(parse(['/labs/photon/launch/', '--within', '45']).within, 45, '--within gives a long sequence more time');
const side = parse(['/drift/', '--width', '844', '--height', '390']);
assert.deepEqual([side.width, side.height], [844, 390], 'a page seen sideways');
assert.equal(o.height, null, 'by default, upright (2.16 × the width)');
console.log('✓ live-look: arguments, sideways too, and the commit a live page names');
