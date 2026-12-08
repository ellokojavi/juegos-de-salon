// Derrape's closed week boards keep only their champion's run (drift-prune.mjs, the review of 2026-12-07).
import assert from 'node:assert/strict';
import { plan, championKey, GRACE } from './drift-prune.mjs';

const now = 2975, keyOf = wk => `c07d${wk}-2138`;
const keys = {
  'c07d2970-2138': ['champ001', 'other001', 'other002'],   // a closed week a phone reads: only its champion stays
  'c07c2970-1680': ['old00001'],                           // another length that week: no phone reads it
  'c07d2972-2138': ['solo0001'],                           // closed, and its one run is the champion
  'c07d2973-2138': ['aaaa0001', 'bbbb0001'],               // closed, no believable champion: all go
  [`c07d${now - GRACE}-2138`]: ['recent01'],              // within the grace: left whole
  [`c07d${now}-2138`]: ['thisweek'],                       // this week: left whole
  'c07d-2138': ['ever0001'],                               // the board of all time: never touched
};
const champions = { 'c07d2970-2138': 'champ001', 'c07d2972-2138': 'solo0001', 'c07d2973-2138': null };
assert.deepEqual(plan(keys, champions, now, keyOf), [
  { key: 'c07d2970-2138', jids: ['other001', 'other002'] },
  { key: 'c07c2970-1680', jids: 'all' },
  { key: 'c07d2973-2138', jids: ['aaaa0001', 'bbbb0001'] },
]);
assert.deepEqual(plan(keys, champions, now, keyOf, 0).map(x => x.key).includes(`c07d${now - 1}-2138`), true, 'with no grace, last week too');
// The key it keeps is the one champions.js reads for that week: the course raced then, its length, this era
assert.equal(championKey(2970), 'c07d2970-2138');
console.log('✓ drift-prune.test.mjs');
