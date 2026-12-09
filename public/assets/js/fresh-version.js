/**
 * The latest version, for testers (the T tab, tester-ribbon.js; the owner, 2026-12-02: the PR was merged
 * and its notice came, yet the phone still showed the page from before). A page is a release (its
 * `<meta name="release">`, stamped at publish time); the site's live release is in `precache.json`.
 * Two ways a phone keeps an old page: GitHub Pages and the browser both keep a page 10 minutes
 * (`cache-control: max-age=600`), and an app or tab left open is the page it was. So:
 * - `liveRelease` asks for `precache.json` with a query the caches have never seen (`?fresh=<now>`),
 *   so it comes from the site itself, not from a copy;
 * - `reloadFresh` loads the page again the same way (`?fresh=<now>`: no cache holds that address, so the
 *   page and, through its import map, every changed file are the latest) after asking the service
 *   worker to update; `stripFresh` takes the query off the address once the page is up.
 */
export const FRESH = 'fresh';
/** This page's release, or null (`dev`: served from a worktree, nothing to compare). */
export function pageRelease(doc = globalThis.document) {
  const r = doc?.querySelector('meta[name="release"]')?.content || '';
  return r && r !== 'dev' ? r : null;
}
/** What made this page's release (the PR's number and title, set-version.py), or ''. */
export function pageWhat(doc = globalThis.document) {
  return (doc?.querySelector('meta[name="release-what"]')?.content || '').trim();
}
/** The live release, or null when the site cannot be asked (offline, an error). */
export async function liveRelease({ fetcher = globalThis.fetch, root = new URL('../../', import.meta.url), now = Date.now() } = {}) {
  try {
    const res = await fetcher(new URL(`precache.json?${FRESH}=${now}`, root).href, { cache: 'no-store' });
    if (!res.ok) return null;
    const r = (await res.json())?.release;
    return r && r !== 'dev' ? r : null;
  } catch (_) { return null; }
}
/** Whether a newer release is live than the one this page is. */
export const isStale = (page, live) => !!page && !!live && page !== live;
/** The address with `?fresh=<now>` (any `fresh` it had replaced), the rest kept. */
export function freshUrl(href, now = Date.now()) {
  const u = new URL(href);
  u.searchParams.set(FRESH, String(now));
  return u.href;
}
/** The address without its `fresh`, or null when it has none. */
export function withoutFresh(href) {
  const u = new URL(href);
  if (!u.searchParams.has(FRESH)) return null;
  u.searchParams.delete(FRESH);
  return u.href;
}
/** Takes `fresh` off this page's address, keeping its history entry. */
export function stripFresh(loc = globalThis.location, hist = globalThis.history) {
  const clean = loc && withoutFresh(loc.href);
  if (clean) try { hist.replaceState(hist.state, '', clean); } catch (_) { /* a sandboxed frame */ }
}
/** Loads the latest version of this page: the service worker updated first, then the page by a fresh address. */
export async function reloadFresh({ loc = globalThis.location, nav = globalThis.navigator, now = Date.now() } = {}) {
  try { const reg = await nav?.serviceWorker?.getRegistration?.(); await Promise.race([reg?.update?.(), new Promise(r => setTimeout(r, 1500))]); } catch (_) { /* no worker */ }
  loc.replace(freshUrl(loc.href, now));
}
