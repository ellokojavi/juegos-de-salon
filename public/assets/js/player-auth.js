/**
 * A player's Firebase session: anonymous, kept as `getAuth` keeps it, without the piece only a Google
 * sign-in uses. On phones `getAuth` fetches Google's popup script (apis.google.com) as soon as it starts,
 * which no player needs and the pages' Content Security Policy refuses (tools/release/csp.py). The owner's
 * pages, /panel/ and /labs/, sign in with Google and use `getAuth`; if theirs came first, it is this one.
 *
 * @param A the Firebase Auth module (vendor/firebase/firebase-auth.js), however the caller loaded it
 */
export function playerAuth(A, app) {
  try { return A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence, A.browserSessionPersistence] }); }
  catch (_) { return A.getAuth(app); }
}
