// Run: node public/assets/js/player-auth.test.mjs
// Who the games play as (player-auth.js): always an anonymous player, never the owner's Google session (#2516)
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dropStoredOwner, playerApp, playerUid } from './player-auth.js';

/** Firebase Auth, as far as playerUid uses it: a stored user, who is told of each change. */
function fake(stored, { failSignIn = false } = {}) {
  const log = []; let tell = null;
  const change = u => { queueMicrotask(() => tell?.(u)); };
  return {
    log,
    onAuthStateChanged(_, f) { tell = f; change(stored); return () => { tell = null; log.push('off'); }; },
    async signOut() { log.push('out'); change(null); },
    async signInAnonymously() { log.push('in'); if (failSignIn) throw new Error('no network'); change({ uid: 'anon-new', isAnonymous: true }); },
  };
}

let A = fake({ uid: 'anon-1', isAnonymous: true });
assert.equal(await playerUid(A, {}), 'anon-1', 'the player this phone already is');
assert.deepEqual(A.log, ['off']);
A = fake(null);
assert.equal(await playerUid(A, {}), 'anon-new', 'a new phone signs in');
A = fake({ uid: 'google-owner', isAnonymous: false });
assert.equal(await playerUid(A, {}), 'anon-new', 'a stored Google session is never a player');
assert.deepEqual(A.log, ['out', 'in', 'off'], 'it is signed out first');
await assert.rejects(playerUid(fake(null, { failSignIn: true }), {}), /no network/);

// La Copa and the rankings, on one page, ask at the same time: one sign-in and one player for both
{
  const auth = {}; A = fake(null);
  assert.deepEqual(await Promise.all([playerUid(A, auth), playerUid(A, auth)]), ['anon-new', 'anon-new']);
  assert.equal(A.log.filter(x => x === 'in').length, 1, 'signed in once');
  const down = fake(null, { failSignIn: true });
  const later = {}; await assert.rejects(playerUid(down, later)); A = fake(null);
  assert.equal(await playerUid(A, later), 'anon-new', 'a failed sign-in is tried again');
}

// The owner's pages drop a Google session stored from before, and leave a player's alone
for (const [user, log] of [[{ uid: 'g', isAnonymous: false }, ['out']], [{ uid: 'a', isAnonymous: true }, []], [null, []]]) {
  A = fake(user); await dropStoredOwner(A, { authStateReady: async () => {}, currentUser: user });
  assert.deepEqual(A.log, log);
}

const apps = [{ name: 'owner' }];
assert.equal(playerApp({ getApps: () => apps, initializeApp: () => 'mine' }), 'mine', "the owner's app first on the page is not the players'");
apps.push({ name: '[DEFAULT]' });
assert.equal(playerApp({ getApps: () => apps }).name, '[DEFAULT]');

// Only owner-auth.js starts a Google session, and it stores nothing; nobody takes "the first app" as theirs
const ROOT = new URL('../../', import.meta.url), owner = readFileSync(new URL('./owner-auth.js', import.meta.url), 'utf8');
assert.match(owner, /persistence: inMemoryPersistence/);
assert.doesNotMatch(owner, /(indexedDBLocal|browserLocal|browserSession)Persistence/);
for (const f of readdirSync(ROOT, { recursive: true }).filter(f => /\.(js|html)$/.test(f) && !f.includes('vendor/'))) {
  const code = readFileSync(new URL(f, ROOT), 'utf8');
  if (!f.endsWith('owner-auth.js')) assert.doesNotMatch(code, /GoogleAuthProvider|signInWith(Popup|Redirect)/, `${f}: a Google sign-in goes through ownerSignIn (owner-auth.js)`);
  if (!/(owner|player)-auth\.js$/.test(f)) assert.doesNotMatch(code, /\bgetApps\(\)|\bgetAuth\(/, `${f}: use playerApp and playerAuth, or ownerSession`);
}
const { afterPopup } = await import('./owner-auth.js');
assert.deepEqual(['auth/popup-blocked', 'auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/unauthorized-domain', undefined].map(afterPopup), ['redirect', 'nothing', 'nothing', 'tell', 'tell']);
console.log('✓ player-auth: the games play as an anonymous player, and the owner is another session');
