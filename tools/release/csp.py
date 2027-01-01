"""
The site's Content Security Policy (#2516, W6): what a page may load and run. If a player's text ever got
into a page as code, the browser would refuse to run it, because only the scripts written here may.

GitHub Pages cannot send headers, so it goes in each page as a <meta>, at the top of its <head>, when the
site is published (set-version.py calls `protect` last, once the page is final). public/ in git carries
none; GitHub's end-to-end tests serve a copy that does, so every script runs under it and cdp.mjs counts
what it refuses as an error of the page. The same here:

  rsync -a public/ /tmp/csp/public/ && python3 tools/release/csp.py /tmp/csp/public --tests
  python3 -m http.server 87xx -d /tmp/csp/public      # and SITE=… SITE_ROOT=/tmp/csp/ node tools/e2e/…

- **Inline scripts** run by the hash of their text, worked out here: write them as always. What is refused
  is one made while the page runs (`script.textContent = …`), an `onclick="…"` in the HTML, and `eval`:
  `csp.test.py` says where. Use a module, or `addEventListener`.
- **A new server** (an API, a picture host) is added below, for the pages that need it and no more.
- Styles stay open ('unsafe-inline'): the pages use style="…" everywhere, and a style runs no code.
"""
import base64, hashlib, pathlib, re, sys

DB = ['https://*.firebaseio.com', 'wss://*.firebaseio.com']
AUTH = ['https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com']

# Every page. `script-src` also gets the hashes; firebaseio.com is there for the SDK's way out when a
# network blocks WebSockets (it asks by <script>)
BASE = {
    'default-src': ["'self'"],
    'script-src': ["'self'", 'https://*.firebaseio.com'],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', 'https://media.giphy.com'],
    'media-src': ["'self'", 'data:', 'blob:', 'https://media.giphy.com'],
    'font-src': ["'self'", 'data:'],
    'connect-src': ["'self'", 'data:', 'blob:', *DB, *AUTH],
    'frame-src': ["'self'", *DB[:1], 'https://www.youtube-nocookie.com'],
    'worker-src': ["'self'"],
    'object-src': ["'none'"],
    # not 'none': the testers' screenshot (vendor/modern-screenshot.mjs) resolves its styles' addresses with a <base>
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
}

# The owner's Google sign-in: its popup's helper script and frame, and the account's picture
SIGN_IN = {
    'script-src': ['https://apis.google.com'],
    'frame-src': ['https://juegos-de-salon.firebaseapp.com'],
    'img-src': ['https://lh3.googleusercontent.com'],
}

# Only these pages (by folder) get more
EXTRA = {
    'panel': SIGN_IN,
    'labs': SIGN_IN,
    'making-of': {'connect-src': ['https://api.github.com']},
}

# The end-to-end tests' own database (tools/e2e/db.mjs)
TESTS = ['http://127.0.0.1:9000', 'ws://127.0.0.1:9000']

# Pages that run each other's inline scripts: the two tabs of bulls-and-cows-tabs.js
SHARED = [{'bulls-and-cows', 'word'}]

SCRIPT = re.compile(r'<script\b([^>]*)>(.*?)</script>', re.S | re.I)
META = re.compile(r'\n?\s*<meta http-equiv="Content-Security-Policy"[^>]*>\n?\s*<meta name="referrer"[^>]*>')
REFERRER = 'strict-origin-when-cross-origin'


def inline(html):
    """The text of each inline script the browser runs: not one with src, nor data (application/ld+json)."""
    out = []
    for attrs, text in SCRIPT.findall(html):
        kind = re.search(r'\btype=["\']([^"\']*)', attrs)
        if re.search(r'\bsrc=', attrs) or (kind and kind[1] not in ('module', 'importmap', 'text/javascript', '')):
            continue
        out.append(text)
    return out


def sha(text):
    return "'sha256-" + base64.b64encode(hashlib.sha256(text.encode()).digest()).decode() + "'"


def policy(page, scripts, tests=False):
    """The policy of a page (its folder, '' for the home) that runs those inline scripts."""
    rules = {k: list(v) for k, v in BASE.items()}
    for k, v in EXTRA.get(page, {}).items():
        rules[k] += [x for x in v if x not in rules[k]]
    if tests:
        rules['connect-src'] += TESTS
        rules['script-src'] += TESTS[:1]
        rules['frame-src'] += ['https://127.0.0.1:9000']
    rules['script-src'] += list(dict.fromkeys(sha(s) for s in scripts))
    return '; '.join(f'{k} {" ".join(v)}' for k, v in rules.items())


def protect(site, tests=False):
    """Writes the policy in every page of `site`, replacing the one it had. Returns how many. `tests`
    lets in the end-to-end tests' own database too: never on what is published."""
    # Only the pages: Google's site verification file at the root has to stay as Google gave it
    pages = {'' if p.parent == site else p.parent.relative_to(site).as_posix(): p for p in sorted(site.rglob('index.html'))}
    texts = {k: META.sub('', p.read_text()) for k, p in pages.items()}
    for key, path in pages.items():
        html = texts[key]
        # After the charset, which has to be in a page's first 1024 bytes, and before any script
        head = re.search(r'<head\b[^>]*>(?:\s*<meta charset=[^>]*>)?', html)
        first = SCRIPT.search(html)
        if not head or (first and first.start() < head.end()):
            raise SystemExit(f'{path}: it needs a <head>, with no script before it, to put the policy in')
        group = next((g for g in SHARED if key in g), {key})
        scripts = [s for k in sorted(group) if k in texts for s in inline(texts[k])]
        meta = (f'\n  <meta http-equiv="Content-Security-Policy" content="{policy(key, scripts, tests)}">'
                f'\n  <meta name="referrer" content="{REFERRER}">')
        path.write_text(html[:head.end()] + meta + html[head.end():])
    return len(pages)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--tests']
    if len(args) != 1 or not (pathlib.Path(args[0]) / 'index.html').exists():
        sys.exit('usage: python3 tools/release/csp.py <copy of public/> [--tests]')
    folder = pathlib.Path(args[0]).resolve()
    if folder == (pathlib.Path(__file__).resolve().parents[2] / 'public').resolve():
        sys.exit('public/ carries no policy: copy it first')
    print(f'{folder}: {protect(folder, "--tests" in sys.argv)} pages with their Content Security Policy')
