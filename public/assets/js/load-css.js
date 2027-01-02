/**
 * Adds a stylesheet to the page once, and resolves when it has loaded (D-468): a Cup game brings its
 * own style.css when its code loads, so no page links every game's stylesheet. Waiting for `load`
 * keeps the game's first screen from showing unstyled. It never rejects: it resolves `true` once the
 * sheet is in, `false` when every try failed (the game still plays; a screen that cannot live without
 * its sheet, like the home page's rows, falls back on that). Outside a browser (the Node tests) it does nothing.
 *
 * A failed load is tried again, RETRIES apart: on a weak but live signal (a friend's phone, 2026-12-17)
 * one request is cut while the page is not offline at all, and the home page drew its games as bare
 * buttons, its rows' sheet missing.
 */
const pending = new Map();

/**
 * The address with the site's release (`<meta name="release">`, set-version.py) as `?v=`: a sheet added here is
 * named in no page's HTML, so the build's content hashes (`?h=`) never reach it, and under its bare name a
 * browser or the CDN kept the old one for up to ten minutes after a release (the owner saw the welcome's filters
 * still sliding on a preview, 2026-12-11). An address that already says its version (`v` or `h`) is left as it is.
 */
export function versioned(href, release) {
  const u = new URL(href);
  if (!release || u.searchParams.has('v') || u.searchParams.has('h')) return u.href;
  u.searchParams.set('v', release);
  return u.href;
}

export const RETRIES = [1000, 3000];

/**
 * Loads `href` through `add` (which appends a link and resolves whether it loaded), trying again
 * after each wait in `waits`. A failed link is taken out, so the page never keeps a dead one.
 */
export async function withRetries(add, waits = RETRIES, sleep = ms => new Promise(r => setTimeout(r, ms))) {
  for (let i = 0; ; i++) {
    if (await add()) return true;
    if (i >= waits.length) return false;
    await sleep(waits[i]);
  }
}

export function loadCss(url) {
  if (typeof document === 'undefined') return Promise.resolve(true);
  const href = versioned(new URL(url, document.baseURI).href, document.querySelector('meta[name="release"]')?.content);
  if (pending.has(href)) return pending.get(href);
  const add = () => new Promise(resolve => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.addEventListener('load', () => resolve(true), { once: true });
    link.addEventListener('error', () => { link.remove(); resolve(false); }, { once: true });
    document.head.append(link);
  });
  const done = withRetries(add).then(ok => {
    // Given up: the next call tries again instead of being handed this failure
    if (!ok) pending.delete(href);
    return ok;
  });
  pending.set(href, done);
  return done;
}
