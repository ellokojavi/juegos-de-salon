/**
 * The latest version for testers (fresh-version.js): which release a page is, the live one asked past
 * every cache, and the fresh address that loads it. Run: node public/assets/js/fresh-version.test.mjs
 */
import assert from 'node:assert/strict';
import { pageRelease, liveRelease, isStale, freshUrl, withoutFresh, stripFresh } from './fresh-version.js';

const doc = r => ({ querySelector: () => (r == null ? null : { content: r }) });
assert.equal(pageRelease(doc('1.59.26-3083a55')), '1.59.26-3083a55');
assert.equal(pageRelease(doc('dev')), null, 'a worktree page has nothing to compare');
assert.equal(pageRelease(doc(null)), null);

let asked = null;
const fetcher = (url, o) => { asked = [url, o]; return Promise.resolve({ ok: true, json: () => Promise.resolve({ release: '1.59.27-aaaa' }) }); };
assert.equal(await liveRelease({ fetcher, root: new URL('https://juegosdesalon.cl/'), now: 42 }), '1.59.27-aaaa');
assert.deepEqual(asked, ['https://juegosdesalon.cl/precache.json?fresh=42', { cache: 'no-store' }], 'past every cache: an address none has seen, and no-store');
assert.equal(await liveRelease({ fetcher: () => Promise.reject(new Error('offline')), root: new URL('https://x/') }), null, 'offline: no answer, no alarm');
assert.equal(await liveRelease({ fetcher: () => Promise.resolve({ ok: false }), root: new URL('https://x/') }), null);

assert.equal(isStale('1.59.26-a', '1.59.27-b'), true);
assert.equal(isStale('1.59.27-b', '1.59.27-b'), false);
assert.equal(isStale(null, '1.59.27-b'), false, 'a dev page is never stale');
assert.equal(isStale('1.59.26-a', null), false, 'nothing known: not stale');

assert.equal(freshUrl('https://juegosdesalon.cl/labs/drift/', 7), 'https://juegosdesalon.cl/labs/drift/?fresh=7');
assert.equal(freshUrl('https://juegosdesalon.cl/x/?lang=en&fresh=1#a', 9), 'https://juegosdesalon.cl/x/?lang=en&fresh=9#a', 'the rest kept, an old fresh replaced');
assert.equal(withoutFresh('https://juegosdesalon.cl/x/?lang=en&fresh=9#a'), 'https://juegosdesalon.cl/x/?lang=en#a');
assert.equal(withoutFresh('https://juegosdesalon.cl/x/?lang=en'), null);
let put = null;
stripFresh({ href: 'https://juegosdesalon.cl/labs/drift/?fresh=5' }, { state: { a: 1 }, replaceState: (s, _, u) => { put = [s, u]; } });
assert.deepEqual(put, [{ a: 1 }, 'https://juegosdesalon.cl/labs/drift/'], 'the address cleaned, its history entry kept');
console.log('✓ fresh-version: the page\'s release, the live one past every cache, the fresh address and its cleanup');
