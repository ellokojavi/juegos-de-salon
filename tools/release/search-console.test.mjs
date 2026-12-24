// Search Console's tool: its dates and lines, and the proof that the site is ours, which must stay published
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { range, line } from './search-console.mjs';

assert.deepEqual(range(28, Date.parse('2027-01-31T12:00:00Z')), { startDate: '2027-01-01', endDate: '2027-01-28' });
assert.match(line({ keys: ['dudo online'], impressions: 120, clicks: 9, ctr: 0.075, position: 4.26 }), /^dudo online +120 +9 +8% +4\.3$/);
const proof = 'google3dec70392641ce00.html';
assert.equal(readFileSync(new URL(`../../public/${proof}`, import.meta.url), 'utf8'), `google-site-verification: ${proof}`, 'Google reads it again now and then: never edited nor removed');
console.log('✓ search-console');
