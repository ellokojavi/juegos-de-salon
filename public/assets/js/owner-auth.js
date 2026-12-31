/**
 * The owner's Google sign-in, apart from the players' (#2516, W2): its own Firebase app, kept only in the
 * page's memory. Nothing of it is stored in the browser, so no other page of the site can find it, and
 * closing or reloading /panel/ or /labs/ ends it. Until 2026-12 it was the site's one stored session, which
 * the games used too; `playerAuth` drops one of those that is still there (player-auth.js).
 */
import { initializeApp, getApps } from './vendor/firebase/firebase-app.js';
import { initializeAuth, getAuth, inMemoryPersistence, browserPopupRedirectResolver } from './vendor/firebase/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';

const NAME = 'owner';

/** `{ app, auth }`: hand the same `app` to `getDatabase`, so its reads and writes are the owner's. */
export function ownerSession() {
  const app = getApps().find(a => a.name === NAME) || initializeApp(firebaseConfig, NAME);
  let auth;
  try { auth = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver }); }
  catch (_) { auth = getAuth(app); }   // asked for twice on the same page: the one it has
  return { app, auth };
}
