/**
 * The owner's Google sign-in, apart from the players' (#2516, W2): its own Firebase app, kept only in the
 * page's memory. Nothing of it is stored in the browser, so no other page of the site can find it, and
 * closing or reloading /panel/ or /labs/ ends it. Until 2026-12 it was the site's one stored session, which
 * the games used too; `playerAuth` drops one of those that is still there (player-auth.js).
 */
import * as App from './vendor/firebase/firebase-app.js';
import * as Auth from './vendor/firebase/firebase-auth.js';
import { firebaseConfig } from './firebase-config.js';
import { dropStoredOwner, playerApp, playerAuth } from './player-auth.js';

const { initializeApp, getApps } = App;
const { initializeAuth, getAuth, inMemoryPersistence, browserPopupRedirectResolver } = Auth;
const NAME = 'owner';
/** Left in the tab while it goes to Google's page and back. */
const AWAY = 'juegos-de-salon:owner-away';

/** `{ app, auth }`: hand the same `app` to `getDatabase`, so its reads and writes are the owner's. */
export function ownerSession() {
  const app = getApps().find(a => a.name === NAME) || initializeApp(firebaseConfig, NAME);
  let auth;
  try { auth = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver }); }
  catch (_) { auth = getAuth(app); }   // asked for twice on the same page: the one it has
  dropStoredOwner(Auth, playerAuth(Auth, playerApp(App, firebaseConfig))).catch(() => { /* with no storage there is nothing to drop */ });
  return { app, auth };
}

/** What to do when Google's window fails: go to its page (`redirect`), nothing (the owner closed it) or say it (`tell`). */
export const afterPopup = code => (/popup-blocked|operation-not-supported/.test(code || '') ? 'redirect' : /popup-closed-by-user|cancelled-popup-request/.test(code || '') ? 'nothing' : 'tell');

/** Asks for the Google account, always which one: a browser with another one open would sign in with it unseen. */
export async function ownerSignIn(auth) {
  const provider = new Auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try { await Auth.signInWithPopup(auth, provider); }
  catch (e) {
    const next = afterPopup(e?.code);
    if (next === 'tell') throw e;
    if (next === 'nothing') return;
    // Some phones open no window: the whole page goes to Google and comes back
    try { sessionStorage.setItem(AWAY, '1'); } catch (_) { /* then a lost return is not told */ }
    await Auth.signInWithRedirect(auth, provider);
  }
}

/** On load: an error if the page came back from Google with nobody signed in (a browser that keeps sites apart loses it), or null. */
export async function ownerReturn(auth) {
  let away = false;
  try { away = sessionStorage.getItem(AWAY) === '1'; sessionStorage.removeItem(AWAY); } catch (_) { /* no storage */ }
  if (!away) return null;
  try { return (await Auth.getRedirectResult(auth)) || auth.currentUser ? null : { code: 'redirect-lost' }; } catch (e) { return e; }
}
