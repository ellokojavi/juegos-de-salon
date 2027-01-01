/**
 * A player's Firebase session: anonymous, stored in the browser as `getAuth` stores it, without the piece only
 * a Google sign-in uses. On phones `getAuth` fetches Google's popup script (apis.google.com) as soon as it
 * starts, which no player needs and the pages' Content Security Policy refuses (tools/release/csp.py).
 * The owner's sign-in is another one, in another app (owner-auth.js).
 *
 * `App` and `A` are the Firebase app and auth modules, however the caller loaded them.
 */

/** The players' app: the unnamed one, never the owner's, whichever started first on the page. */
export const playerApp = (App, config) => App.getApps().find(a => a.name === '[DEFAULT]') || App.initializeApp(config);

export function playerAuth(A, app) {
  try { return A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence, A.browserSessionPersistence] }); }
  catch (_) { return A.getAuth(app); }
}

/**
 * The uid this phone plays with, signing in anonymously the first time. A Google session left stored from when
 * the owner's was the site's own is signed out first: a game never plays with it (#2516, W2).
 */
export function playerUid(A, auth) {
  if (!asking.has(auth)) {
    asking.set(auth, new Promise((resolve, reject) => {
      const fail = e => { off(); asking.delete(auth); reject(e); };
      const off = A.onAuthStateChanged(auth, user => {
        if (user?.isAnonymous) { off(); resolve(user.uid); return; }
        (user ? A.signOut(auth) : A.signInAnonymously(auth)).catch(fail);
      });
    }));
  }
  return asking.get(auth);
}

/** One sign-in per session: two parts of a page that asked at once (La Copa and the rankings) got a player each. */
const asking = new WeakMap();

/** On the owner's pages: a Google session still stored as the site's own (until 2026-12) is signed out (D-662). */
export async function dropStoredOwner(A, auth) {
  await auth.authStateReady();
  if (auth.currentUser && !auth.currentUser.isAnonymous) await A.signOut(auth);
}
