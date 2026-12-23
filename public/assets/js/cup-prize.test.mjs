// The prize of the New Year's cup (cup-prize.js): only for its champion, once, and never on offer once the cup is over
import assert from 'node:assert/strict';
import { PRIZES, TEXTS, wonPrize, duePrize, prizesOf } from './cup-prize.js';
import { BADGES, earned } from './badges.js';
import { TEXTS as PROFILE } from './profile-texts.js';
import { IDIOMAS } from './i18n.js';

const [code, prize] = Object.entries(PRIZES)[0], id = prize.id;
assert.deepEqual(duePrize({ code, place: 1 }), prize);
assert.equal(duePrize({ code, place: 2 }), null, 'only 1st');
assert.equal(duePrize({ code, place: 1, told: { [id]: 1 } }), null, 'handed over once');
assert.equal(duePrize({ code: 'KQRST', place: 1 }), null, 'another cup has no prize');
assert.equal(duePrize({ code: 'constructor', place: 1 }), null);
assert.ok(wonPrize(id, [{ code, l: 1 }]) && !wonPrize(id, [{ code, l: 2 }]) && !wonPrize(id, [{ code: 'KQRST', l: 1 }]) && !wonPrize(id));

const badge = BADGES.find(b => b.id === id);
assert.ok(badge && badge.tier === 'gold' && badge.group === 'cup' && !badge.secret);
const has = (facts, seen) => earned(facts, seen).list.find(b => b.id === id);
assert.equal(has({ now: prize.end - 1 }).got, false, 'on offer while the cup is on');
assert.equal(has({ now: prize.end + 1 }), undefined, 'gone from the profile of whoever did not win: nobody can earn it any more');
assert.equal(has({ now: prize.end + 1, podiums: [{ code, l: 1 }] }).got, true);
assert.equal(has({ now: prize.end + 9e10, podiums: [] }, { [id]: 1 }).got, true, 'earned once, kept');
{
  const store = { getItem: () => JSON.stringify({ [id]: 'abcdefgh' }) };
  assert.deepEqual(prizesOf('abcdefgh', store), [id]);
  assert.deepEqual(prizesOf('otherjid', store), [], "not another player's on the same phone");
  assert.deepEqual(prizesOf(null, store), []);
  assert.equal(has({ now: prize.end + 1, prizes: [id] }).got, true, 'before the podium reaches the server');
}
for (const l of IDIOMAS) {
  assert.equal(TEXTS[l].name, PROFILE[l].badges[id][0], `${l}: the profile's name`);
  assert.ok(TEXTS[l].text.includes('{n}') && !/chapita/i.test(JSON.stringify(TEXTS[l])), `${l}: how many played; «logro», never «chapita»`);
}
console.log('✓ cup-prize.test.mjs');
