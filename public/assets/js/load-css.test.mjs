// A sheet a module adds carries the release in its address, so a new release is never served the old one
import assert from 'node:assert/strict';
import { versioned } from './load-css.js';

assert.equal(versioned('https://x.cl/assets/css/welcome.css', '1.76.9-abc1234'), 'https://x.cl/assets/css/welcome.css?v=1.76.9-abc1234');
assert.equal(versioned('https://x.cl/assets/css/welcome.css', undefined), 'https://x.cl/assets/css/welcome.css', 'no release on the page: as it was');
assert.equal(versioned('https://x.cl/a.css?v=1', '2'), 'https://x.cl/a.css?v=1', 'its own version stays');
assert.equal(versioned('https://x.cl/a.css?h=ff', '2'), 'https://x.cl/a.css?h=ff', 'a content hash stays');
assert.equal(versioned('https://x.cl/a.css?x=1', '2'), 'https://x.cl/a.css?x=1&v=2');
console.log('✓ load-css');
