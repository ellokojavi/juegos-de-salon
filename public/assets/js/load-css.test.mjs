// A sheet a module adds carries the release in its address, so a new release is never served the old one
import assert from 'node:assert/strict';
import { versioned, withRetries, RETRIES } from './load-css.js';

assert.equal(versioned('https://x.cl/assets/css/welcome.css', '1.76.9-abc1234'), 'https://x.cl/assets/css/welcome.css?v=1.76.9-abc1234');
assert.equal(versioned('https://x.cl/assets/css/welcome.css', undefined), 'https://x.cl/assets/css/welcome.css', 'no release on the page: as it was');
assert.equal(versioned('https://x.cl/a.css?v=1', '2'), 'https://x.cl/a.css?v=1', 'its own version stays');
assert.equal(versioned('https://x.cl/a.css?h=ff', '2'), 'https://x.cl/a.css?h=ff', 'a content hash stays');
assert.equal(versioned('https://x.cl/a.css?x=1', '2'), 'https://x.cl/a.css?x=1&v=2');

// A cut request is tried again (a weak signal, 2026-12-17), and gives up after the last wait
const run = async answers => {
  const waited = [];
  let tries = 0;
  const ok = await withRetries(async () => answers[tries++], RETRIES, async ms => { waited.push(ms); });
  return { ok, tries, waited };
};
assert.deepEqual(await run([true]), { ok: true, tries: 1, waited: [] }, 'loaded at once: no wait');
assert.deepEqual(await run([false, true]), { ok: true, tries: 2, waited: [RETRIES[0]] }, 'one cut: in on the second try');
assert.deepEqual(await run([false, false, false, true]), { ok: false, tries: RETRIES.length + 1, waited: RETRIES }, 'every try cut: false, never more tries');
console.log('✓ load-css');
