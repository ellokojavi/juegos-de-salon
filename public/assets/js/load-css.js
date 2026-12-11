/**
 * Adds a stylesheet to the page once, and resolves when it has loaded (D-468): a Cup game brings its
 * own style.css when its code loads, so no page links every game's stylesheet. Waiting for `load`
 * keeps the game's first screen from showing unstyled. A failed load resolves too: the game still
 * plays. Outside a browser (the Node tests) it does nothing.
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

export function loadCss(url) {
  if (typeof document === 'undefined') return Promise.resolve();
  const href = versioned(new URL(url, document.baseURI).href, document.querySelector('meta[name="release"]')?.content);
  if (pending.has(href)) return pending.get(href);
  const done = new Promise(resolve => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', resolve, { once: true });
    document.head.append(link);
  });
  pending.set(href, done);
  return done;
}
