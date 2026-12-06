// Run: node tools/e2e/db.test.mjs
// The tests' own database (D-631): which one the pages use, and the page code that sends them there.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { mode, liveSite, pageShim, seedData, toEmulator, NS, PROD, PROD_HOST, FLAGS_URLS } from './db.mjs';

// Which database: GitHub (CI set) always the emulator; a laptop the emulator only if it already runs
assert.equal(mode({ CI: 'true' }), 'emulator');
assert.equal(mode({}), 'auto');
assert.equal(mode({ E2E_DB: 'production', CI: 'true' }), 'production');
assert.equal(mode({ E2E_DB: 'Emulator' }), 'emulator');
assert.equal(mode({ E2E_DB: 'nonsense' }), 'auto');
// A check of the live site keeps production, whatever runs here (live-look.mjs, a session's own check: the
// emulator's empty board passed for the live one, 2026-12-06)
assert.equal(liveSite({ SITE: 'https://juegosdesalon.cl' }), true);
assert.equal(liveSite({ SITE: 'http://localhost:8765' }), false);
assert.equal(liveSite({ SITE: 'http://127.0.0.1:8765' }), false);
assert.equal(liveSite({}), false);
assert.equal(NS, 'juegos-de-salon-default-rtdb');
assert.ok(FLAGS_URLS.some(p => p.includes(PROD_HOST)) && FLAGS_URLS.some(p => p.includes('127.0.0.1')));

// What the page script cannot see (long-polling <script> tags) cdp.mjs moves at the network
assert.equal(toEmulator(`${PROD}/.lp?start=t&v=5`), `http://127.0.0.1:9000/.lp?start=t&v=5&ns=${NS}`);
assert.equal(toEmulator(`${PROD}/x.json?ns=other`, 'http://127.0.0.1:9100'), 'http://127.0.0.1:9100/x.json?ns=other');

/** Runs the shim in a page at `href` and records where each kind of request went. */
function page(href, to = 'http://127.0.0.1:9000') {
  const seen = [];
  class XHR { open(m, u) { seen.push(['xhr', u]); } }
  class WS { constructor(u) { seen.push(['ws', u]); } }
  class ES { constructor(u) { seen.push(['es', u]); } }
  const navigator = { sendBeacon(u) { seen.push(['beacon', u]); return true; } };
  const g = { location: new URL(href), URL, Request, fetch: (u) => { seen.push(['fetch', u instanceof Request ? u.url : String(u)]); return Promise.resolve(); }, XMLHttpRequest: XHR, WebSocket: WS, EventSource: ES, navigator };
  g.globalThis = g;
  vm.runInNewContext(pageShim(to), g);
  return { g, seen };
}

{
  const { g, seen } = page('http://localhost:8765/hangman/');
  g.fetch(`${PROD}/flags.json`);
  g.fetch(`${PROD}/rooms/ABCD.json?auth=t&shallow=true`);
  g.fetch(new Request(`${PROD}/stats/dev/days/1.json`, { method: 'PATCH', body: '{}' }));
  g.fetch('/assets/js/games.js');
  new g.XMLHttpRequest().open('GET', `${PROD}/records.json`);
  new g.WebSocket(`wss://${PROD_HOST}/.ws?v=5&ls=x`);
  new g.WebSocket('wss://localhost:9000/.ws?v=5');           // the host the server named in its hello
  new g.WebSocket('wss://example.com/chat');                  // anything else stays
  new g.EventSource(`${PROD}/rooms.json`);
  g.navigator.sendBeacon(`${PROD}/stats/dev/x.json`, '{}');
  const ns = `ns=${NS}`;
  assert.deepEqual(seen, [
    ['fetch', `http://127.0.0.1:9000/flags.json?${ns}`],
    ['fetch', `http://127.0.0.1:9000/rooms/ABCD.json?auth=t&shallow=true&${ns}`],
    ['fetch', `http://127.0.0.1:9000/stats/dev/days/1.json?${ns}`],
    ['fetch', '/assets/js/games.js'],
    ['xhr', `http://127.0.0.1:9000/records.json?${ns}`],
    ['ws', `ws://127.0.0.1:9000/.ws?v=5&ls=x&${ns}`],
    ['ws', `ws://127.0.0.1:9000/.ws?v=5&${ns}`],
    ['ws', 'wss://example.com/chat'],
    ['es', `http://127.0.0.1:9000/rooms.json?${ns}`],
    ['beacon', `http://127.0.0.1:9000/stats/dev/x.json?${ns}`],
  ]);
}

// A test of the live site keeps production: the shim does nothing there
{
  const { g, seen } = page('https://juegosdesalon.cl/hangman/');
  g.fetch(`${PROD}/flags.json`);
  new g.WebSocket(`wss://${PROD_HOST}/.ws?v=5`);
  assert.deepEqual(seen, [['fetch', `${PROD}/flags.json`], ['ws', `wss://${PROD_HOST}/.ws?v=5`]]);
}

// A new emulator starts with the flags of the snapshot and a copy of what the owner sets by hand
{
  const asked = [];
  const data = await seedData(async url => { asked.push(url); return url.endsWith('/splash.json') ? { ok: false } : { ok: true, json: async () => ({ skins: {} }) }; });
  assert.deepEqual(asked, [`${PROD}/controls.json`, `${PROD}/splash.json`]);
  assert.deepEqual(data.controls, { skins: {} });
  assert.equal('splash' in data, false, 'a copy that fails is left out');
  assert.ok(Object.keys(data.flags).length > 5);
}

console.log('✓ db');
