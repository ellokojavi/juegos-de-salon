/**
 * The end-to-end tests' own Realtime Database (D-631): Firebase's Database Emulator, the real server
 * code in one jar, running on this machine with the branch's rules (`firebase/database.rules.json`).
 * Since Blaze (D-512) every GB the production database sends past 10 a month is billed, and in
 * November 2026 the tests' pages were most of it: tens of thousands of test games a day, each one
 * opening a real connection. With the emulator a test run downloads nothing from production.
 *
 * Nothing in the site changes: `launch()` in cdp.mjs adds `pageShim()` to every page, which sends each
 * request for the production database (fetch, XMLHttpRequest, the SDK's WebSocket, EventSource,
 * sendBeacon) to the emulator instead; what it cannot see (the SDK's long-polling <script> tags)
 * cdp.mjs moves there at the network (`toEmulator`), and cuts only what cannot be moved, with a line
 * in the page's logs: never on the bill. The emulator takes the database from the `ns` parameter added.
 *
 * Which database the pages use, by E2E_DB:
 * - `emulator` (the default on GitHub, where CI is set): starts it if it is not running; fails if it cannot.
 * - `auto` (the default on a laptop): the emulator if it is already running, production otherwise.
 * - `production`: as before D-631.
 *
 *   node tools/e2e/db.mjs start    # downloads the jar once (checked by its SHA-256), starts it, loads the rules
 *   node tools/e2e/db.mjs status   # whether it answers
 *   node tools/e2e/db.mjs rules    # loads the branch's rules again (after editing them)
 *
 * It needs Java 11 or newer. The jar is kept in ~/.cache/juegos-de-salon (E2E_DB_CACHE to move it).
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { firebaseConfig } from '../../public/assets/js/firebase-config.js';
import { snapshot, held } from '../agents/flags-snapshot.mjs';

export const VERSION = '4.11.2';
const JAR = `firebase-database-emulator-v${VERSION}.jar`;
// Google's own checksum for this version (firebase-tools, downloadableEmulatorInfo.json)
const SHA256 = 'b70d99344caf17c98b6f910fa8f6edf32a7c016cb1035e8915f70d38901eb97f';
const JAR_URL = `https://storage.googleapis.com/firebase-preview-drop/emulator/${JAR}`;
export const PORT = Number(process.env.E2E_DB_PORT) || 9000;
export const EMULATOR = `http://127.0.0.1:${PORT}`;
export const PROD = firebaseConfig.databaseURL.replace(/\/$/, '');
export const PROD_HOST = new URL(PROD).host;
/** The database's name: the emulator keeps one per `ns`, so the pages and the seed must say the same. */
export const NS = PROD_HOST.split('.')[0];
const CACHE = process.env.E2E_DB_CACHE || join(homedir(), '.cache', 'juegos-de-salon');
const RULES = fileURLToPath(new URL('../../firebase/database.rules.json', import.meta.url));
// What the pages read from production that the owner sets by hand, copied once into a new emulator so the
// pages look as they do today: public, a few KB. The flags come from the tests' snapshot instead (D-578).
const LIVE_COPY = ['controls', 'splash'];
const OWNER = { Authorization: 'Bearer owner' }; // the emulator's administrator: over the rules

/** `emulator`, `auto` or `production` (see the header). */
/** Whether the scripts test the live site (SITE not on this machine): its pages then keep the production database. */
export function liveSite(env = process.env) {
  try { return !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(env.SITE || 'http://localhost').hostname); } catch (_) { return false; }
}

export function mode(env = process.env) {
  const m = String(env.E2E_DB || '').toLowerCase();
  if (['emulator', 'auto', 'production'].includes(m)) return m;
  return env.CI ? 'emulator' : 'auto';
}

/** The URL patterns of a request for the flags, in production and in the emulator (cdp.mjs answers them from the snapshot). */
export const FLAGS_URLS = [`*${PROD_HOST}/flags.json*`, `*127.0.0.1:${PORT}/flags.json*`];

const at = (path, params = {}) => `${EMULATOR}/${path}?${new URLSearchParams({ ns: NS, ...params })}`;

/** Whether the emulator answers on PORT. */
export async function up() {
  try { return (await fetch(at('.json', { shallow: 'true' }), { headers: OWNER, signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
}

/** Writes `value` (null deletes) at `path` of the emulator, past the rules: a script's own data. Never production's. */
export async function putData(path, value) {
  const r = await fetch(at(`${path}.json`), { method: 'PUT', headers: OWNER, body: JSON.stringify(value) });
  if (!r.ok) throw new Error(`putData ${path}: HTTP ${r.status}`);
}

/** The jar, downloaded once into the cache and checked against Google's SHA-256. */
export async function jar() {
  const file = join(CACHE, JAR);
  if (existsSync(file)) return file;
  mkdirSync(CACHE, { recursive: true });
  const res = await fetch(JAR_URL);
  if (!res.ok) throw new Error(`could not download the emulator (HTTP ${res.status}): ${JAR_URL}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  const sum = createHash('sha256').update(bytes).digest('hex');
  if (sum !== SHA256) throw new Error(`the downloaded emulator is not the expected one (SHA-256 ${sum}): not used`);
  const part = `${file}.${process.pid}.part`;
  writeFileSync(part, bytes);
  renameSync(part, file);
  return file;
}

/** Loads the branch's rules into the emulator. */
export async function loadRules() {
  const res = await fetch(at('.settings/rules.json'), { method: 'PUT', headers: OWNER, body: readFileSync(RULES, 'utf8') });
  if (!res.ok) throw new Error(`the emulator refused firebase/database.rules.json: ${(await res.text()).slice(0, 400)}`);
}

/** What a new emulator starts with: the flags of the snapshot and a copy of LIVE_COPY. */
export async function seedData(fetchFn = fetch) {
  const data = { flags: { ...snapshot(), ...held() } };
  for (const key of LIVE_COPY) {
    try { const r = await fetchFn(`${PROD}/${key}.json`, { signal: AbortSignal.timeout(5000) }); if (r.ok) data[key] = await r.json(); } catch { /* without it, the page works as with nothing saved */ }
  }
  return data;
}

async function seed() {
  const res = await fetch(at('.json'), { method: 'PATCH', headers: OWNER, body: JSON.stringify(await seedData()) });
  if (!res.ok) throw new Error(`could not seed the emulator: ${(await res.text()).slice(0, 200)}`);
}

/** Starts the emulator (one per machine: a second caller waits for the first), loads the rules and seeds it. */
export async function start() {
  if (await up()) { await loadRules(); return; }
  mkdirSync(CACHE, { recursive: true });
  const lock = join(CACHE, `db-${PORT}.lock`);
  try { if (Date.now() - statSync(lock).mtimeMs > 120_000) rmSync(lock, { force: true }); } catch { /* no lock */ }
  let mine = false;
  try { openSync(lock, 'wx'); mine = true; } catch { /* another script is starting it */ }
  try {
    if (mine) {
      const log = openSync(join(CACHE, `db-${PORT}.log`), 'a');
      const java = spawn('java', ['-Duser.language=en', '-jar', await jar(), '--host', '127.0.0.1', '--port', String(PORT)], { detached: true, stdio: ['ignore', log, log] });
      java.on('error', e => console.error(`e2e: could not run java (${e.message}); the emulator needs Java 11 or newer`));
      java.unref();
    }
    for (let i = 0; i < 120 && !(await up()); i++) await new Promise(r => setTimeout(r, 500));
    if (!(await up())) throw new Error(`the emulator did not answer on ${EMULATOR} within 60 s (log: ${join(CACHE, `db-${PORT}.log`)})`);
    await loadRules();
    if (mine) await seed();
  } finally {
    if (mine) rmSync(lock, { force: true });
  }
}

let chosen;
/** The emulator's URL for the pages, or null when they use production (by `mode()`); once per process. */
export function database() {
  return chosen ||= (async () => {
    const m = mode();
    if (m === 'production') return null;
    if (m === 'emulator') { await start(); return EMULATOR; }
    if (await up()) { await loadRules(); return EMULATOR; }
    console.log('e2e: the pages use the production Firebase; `node tools/e2e/db.mjs start` gives them their own (D-631)');
    return null;
  })();
}

/** A production database URL moved to the emulator `to`, with the database's name in `ns`. */
export function toEmulator(url, to = EMULATOR, ns = NS) {
  const x = new URL(url), t = new URL(to);
  x.protocol = t.protocol; x.host = t.host;
  if (!x.searchParams.has('ns')) x.searchParams.set('ns', ns);
  return x.href;
}

/**
 * The page code that sends the production database's requests to the emulator (`to`), on the local
 * site only: a test of the live site keeps production. Runs before any of the page's own scripts.
 * The SDK reconnects to the host the server names in its hello, so every `/.ws` goes there too.
 */
export function pageShim(to = EMULATOR, prodHost = PROD_HOST, ns = NS) {
  return `(() => {
  if (!/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)) return;
  const PROD = ${JSON.stringify(prodHost)}, TO = new URL(${JSON.stringify(to)}), NS = ${JSON.stringify(ns)};
  const swap = (u, ws) => {
    let x; try { x = new URL(String(u), location.href); } catch (_) { return u; }
    if (x.host !== PROD && !(ws && x.pathname === '/.ws')) return u;
    x.protocol = ws ? 'ws:' : TO.protocol; x.host = TO.host;
    if (!x.searchParams.has('ns')) x.searchParams.set('ns', NS);
    return x.href;
  };
  const f = globalThis.fetch;
  if (f) globalThis.fetch = (input, init) => {
    if (typeof Request !== 'undefined' && input instanceof Request) { const u = swap(input.url); return f(u === input.url ? input : new Request(u, input), init); }
    return f(typeof input === 'string' || input instanceof URL ? swap(input) : input, init);
  };
  const X = globalThis.XMLHttpRequest;
  if (X) { const open = X.prototype.open; X.prototype.open = function (m, u, ...r) { return open.call(this, m, swap(u), ...r); }; }
  for (const [name, ws] of [['WebSocket', true], ['EventSource', false]]) {
    const C = globalThis[name];
    if (C) globalThis[name] = new Proxy(C, { construct: (T, [u, ...r]) => new T(swap(u, ws), ...r) });
  }
  const n = globalThis.navigator, beacon = n && n.sendBeacon;
  if (beacon) try { n.sendBeacon = (u, d) => beacon.call(n, swap(u), d); } catch (_) { /* read-only */ }
})()`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd = 'status'] = process.argv.slice(2); // a command, not an output folder (D-315)
  try {
    if (cmd === 'start') { await start(); console.log(`e2e: the tests' database answers on ${EMULATOR} (ns=${NS}), with the branch's rules`); }
    else if (cmd === 'rules') { await loadRules(); console.log('e2e: rules loaded'); }
    else if (cmd === 'status') { const ok = await up(); console.log(ok ? `up on ${EMULATOR}` : `not running (mode ${mode()})`); process.exitCode = ok ? 0 : 3; }
    else { console.error('usage: node tools/e2e/db.mjs start|status|rules'); process.exitCode = 2; }
  } catch (e) { console.error(`✗ ${e.message}`); process.exitCode = 1; }
}
