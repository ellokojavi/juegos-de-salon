// One window per visit on the home page (D-431): what is pending on a phone, in every format it has
// kept, and the single window the gate opens, leaving the rest for later.
import assert from 'node:assert/strict';
import { readPending, choose, candidates, PRIORITY, isNewcomer, WELCOME_ID, staleCatalogue } from './home-windows.js';
import { SEEN_KEY as SPLASH_SEEN_KEY } from './splash.js';
import { MINE_KEY, SEEN_KEY as CUP_SEEN_KEY } from './recap.js';
import { DAILY_KEY, SEASON_SEEN_KEY } from './daily-recap.js';
import { INSTALAR_NO_KEY } from './instalar.js';

assert.deepEqual(PRIORITY, ['welcome', 'recap', 'splash', 'install']);

// The choice: the first by priority opens, the rest wait
assert.deepEqual(choose({ welcome: false, recap: false, splash: [], install: false }), { open: null, later: [] });
assert.deepEqual(choose({ recap: true, splash: ['a', 'b'], install: true }),
  { open: { kind: 'recap' }, later: [{ kind: 'splash', id: 'a' }, { kind: 'splash', id: 'b' }, { kind: 'install' }] });
assert.deepEqual(choose({ recap: false, splash: ['a', 'b'], install: true }),
  { open: { kind: 'splash', id: 'a' }, later: [{ kind: 'splash', id: 'b' }, { kind: 'install' }] }, 'one splash per visit, the next one waits');
assert.deepEqual(choose({ recap: false, splash: [], install: true }), { open: { kind: 'install' }, later: [] });
// What the gate tries, in order: a recap with nothing to show gives way, but never to a second campaign
assert.deepEqual(candidates({ recap: true, splash: ['a', 'b'], install: true }), [{ kind: 'recap' }, { kind: 'splash', id: 'a' }, { kind: 'install' }]);
assert.deepEqual(candidates({ welcome: false, recap: false, splash: [], install: false }), []);

// What a phone keeps, read from its storage
const now = Date.parse('2026-10-25T12:00:00');
const store = o => k => (k in o ? o[k] : null);
const active = [{ id: 'one' }, { id: 'two', until: '2026-10-28' }];
const campaigns = { one: {}, two: {} };
const empty = readPending({ get: store({}), now, active, campaigns });
assert.deepEqual(empty, { welcome: false, recap: false, splash: ['one', 'two'], install: false });
// The splash's seen ids: the list (D-430), and the bare id kept before it
assert.deepEqual(readPending({ get: store({ [SPLASH_SEEN_KEY]: '["one"]' }), now, active, campaigns }).splash, ['two']);
assert.deepEqual(readPending({ get: store({ [SPLASH_SEEN_KEY]: 'one' }), now, active, campaigns }).splash, ['two'], 'the legacy bare id');
// Behind news-once (D-546): a campaign of games this phone already played is not pending
{
  const games = { one: { items: [{ game: 'g' }] }, two: {} };
  const played = store({ 'juegos-de-salon:jugados': '["g"]' });
  assert.deepEqual(readPending({ get: played, now, active, campaigns: games }).splash, ['one', 'two'], 'without the flag');
  assert.deepEqual(readPending({ get: played, now, active, campaigns: games, newsOnce: true }).splash, ['two'], 'with it');
}
assert.deepEqual(readPending({ get: store({ [SPLASH_SEEN_KEY]: '["one","two"]' }), now, active, campaigns }).splash, []);
// A campaign that expired before this phone reached it is gone (D-431 accepts it)
assert.deepEqual(readPending({ get: store({ [SPLASH_SEEN_KEY]: 'one' }), now: Date.parse('2026-10-29T09:00:00'), active, campaigns }).splash, []);
// The install bubble: only on a phone that gets it, until its "no more" ('1')
assert.equal(readPending({ get: store({}), now, active, campaigns, installable: true }).install, true);
assert.equal(readPending({ get: store({ [INSTALAR_NO_KEY]: '1' }), now, active, campaigns, installable: true }).install, false);
// The recap: a cup this phone played that ended less than a week ago, not seen yet
const cup = JSON.stringify([{ code: 'ABCD', fin: now - 86400000 }]);
assert.equal(readPending({ get: store({ [MINE_KEY]: cup }), now, active, campaigns }).recap, true);
assert.equal(readPending({ get: store({ [MINE_KEY]: cup, [CUP_SEEN_KEY]: '["ABCD"]' }), now, active, campaigns }).recap, false);
// Or Uno al día's season: played last month, in the first week of this one, not seen yet
const nov = Date.parse('2026-11-03T12:00:00');
const daily = JSON.stringify({ dias: { '2026-10-20': {} } });
assert.equal(readPending({ get: store({ [DAILY_KEY]: daily }), now: nov, active: [], campaigns }).recap, true);
assert.equal(readPending({ get: store({ [DAILY_KEY]: daily, [SEASON_SEEN_KEY]: '["2026-10"]' }), now: nov, active: [], campaigns }).recap, false);
// Broken storage reads as nothing pending, never as an error
assert.deepEqual(readPending({ get: store({ [MINE_KEY]: '{oops', [SPLASH_SEEN_KEY]: '' }), now, active, campaigns: [] }), { welcome: false, recap: false, splash: [], install: false });
// Under the end-to-end scripts no splash is pending
assert.deepEqual(readPending({ get: store({}), now, active, campaigns, automated: true }).splash, []);

// All of it together: a phone with a recap due, two campaigns and the bubble opens the recap only
const all = readPending({ get: store({ [MINE_KEY]: cup, [SPLASH_SEEN_KEY]: 'tres-juegos-demo' }), now, active, campaigns, installable: true });
assert.deepEqual(choose(all).open, { kind: 'recap' });
console.log('home windows ✓');

// The welcome (flag `welcome`): only a phone that has never been here, and it goes before any campaign
{
  const day = Math.floor(now / 86400000);
  const fresh = store({});
  assert.equal(isNewcomer(fresh, now), true, 'nothing kept: a newcomer');
  assert.equal(isNewcomer(store({ 'juegos-de-salon:dias': String(day) }), now), true, 'today already written by the page: still a newcomer');
  assert.equal(isNewcomer(store({ 'juegos-de-salon:dias': `${day - 1},${day}` }), now), false, 'here yesterday');
  assert.equal(isNewcomer(store({ 'juegos-de-salon:partidas': '1' }), now), false, 'a game finished');
  assert.equal(isNewcomer(store({ [SPLASH_SEEN_KEY]: '["one"]' }), now), false, 'a campaign closed');
  assert.equal(isNewcomer(store({ [SPLASH_SEEN_KEY]: JSON.stringify([WELCOME_ID]) }), now), false, 'welcomed already');
  // Off without its flag, and never under the end-to-end scripts
  assert.equal(readPending({ get: fresh, now, active, campaigns }).welcome, false);
  assert.equal(readPending({ get: fresh, now, active, campaigns, welcome: true, automated: true }).welcome, false);
  const pending = readPending({ get: fresh, now, active, campaigns, welcome: true, installable: true });
  assert.equal(pending.welcome, true);
  assert.deepEqual(choose(pending).open, { kind: 'welcome' }, 'the welcome opens, the campaigns wait for the next visit');
  assert.deepEqual(candidates(pending).map(w => w.kind), ['welcome', 'splash', 'install']);
  assert.equal(readPending({ get: store({ [SPLASH_SEEN_KEY]: JSON.stringify([WELCOME_ID]) }), now, active, campaigns, welcome: true }).welcome, false, 'once');
}

// A catalogue read before the phone had flags: a launched game still hidden (or a withdrawn one still shown)
{
  const out = id => id === 'a';
  assert.equal(staleCatalogue([{ id: 'a', lanza: 'a', oculto: true }], out), true, 'launched, still hidden');
  assert.equal(staleCatalogue([{ id: 'b', lanza: 'b', oculto: false }], out), true, 'withdrawn, still shown');
  assert.equal(staleCatalogue([{ id: 'a', lanza: 'a', oculto: false }, { id: 'b', lanza: 'b', oculto: true }, { id: 'c' }], out), false);
}
