# Run: python3 tools/release/csp.test.py
# The Content Security Policy each published page carries (csp.py), and what the site may not do under it.
import importlib.util, pathlib, re, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('csp', ROOT / 'tools/release/csp.py')
csp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(csp)

# Every inline script the browser runs is allowed by its hash; data and files are not hashed
page = ('<!DOCTYPE html><html><head>\n  <meta charset="utf-8">\n  <script src="a.js"></script><script type="importmap">{"imports":{}}</script>'
        '<script type="application/ld+json">{"a":1}</script></head><body><script>one()</script><script type="module">two()</script></body></html>')
assert csp.inline(page) == ['{"imports":{}}', 'one()', 'two()']
assert csp.sha('one()') == "'sha256-" + __import__('base64').b64encode(__import__('hashlib').sha256(b'one()').digest()).decode() + "'"

with tempfile.TemporaryDirectory() as d:
    site = pathlib.Path(d)
    for f in ('.', 'word', 'bulls-and-cows', 'panel', 'zip'):
        (site / f).mkdir(exist_ok=True)
        (site / f / 'index.html').write_text(page.replace('one()', f'one("{f}")'))
    (site / 'google1.html').write_text('google-site-verification: google1.html')
    assert csp.protect(site) == 5
    read = lambda f: (site / f / 'index.html').read_text()
    of = lambda f: re.search(r'http-equiv="Content-Security-Policy" content="([^"]*)"', read(f))[1]
    assert (site / 'google1.html').read_text() == 'google-site-verification: google1.html', "Google's file stays as it is"
    assert read('zip').index('charset') < read('zip').index('http-equiv') < read('zip').index('<script'), read('zip')
    assert csp.sha('one("zip")') in of('zip') and csp.sha('one("word")') not in of('zip')
    assert csp.sha('one("word")') in of('bulls-and-cows') and csp.sha('one("bulls-and-cows")') in of('word'), 'the two tabs run each other\'s scripts'
    assert 'apis.google.com' in of('panel') and 'apis.google.com' not in of('zip')
    script = lambda f: next(r for r in of(f).split('; ') if r.startswith('script-src'))
    assert "'unsafe-inline'" not in script('zip') and "'unsafe-eval'" not in script('zip') and 'https:' not in script('zip').split(), script('zip')
    assert '127.0.0.1' not in read('zip'), 'the tests\' database is never let in on the site'
    once = read('word')
    csp.protect(site)
    assert read('word') == once, 'twice is once'

# What the policy refuses, found here instead of by a player: handlers in the HTML, eval, and a script written while the page runs
REFUSED = [
    (re.compile(r'<[a-z][^>`]*\son[a-z]+\s*=\s*["\']', re.I), 'an on…="…" in the HTML: use addEventListener'),
    (re.compile(r'\beval\(|\bnew Function\('), 'eval'),
    (re.compile(r'\bjavascript:', re.I), 'a javascript: address'),
]
hits = []
for f in sorted((ROOT / 'public').rglob('*')):
    if f.suffix not in ('.js', '.html') or '/vendor/' in f.as_posix():
        continue
    text = f.read_text()
    hits += [f'{f.relative_to(ROOT)}: {why}' for rx, why in REFUSED if rx.search(text)]
    # bulls-and-cows-tabs.js runs the other tab's own scripts, which SHARED allows
    if f.name != 'bulls-and-cows-tabs.js' and re.search(r"createElement\(['\"]script['\"]\)", text) and re.search(r'\b(?:s|sc|x|m|script)\.(?:textContent|text|innerHTML)\s*=', text):
        hits.append(f'{f.relative_to(ROOT)}: a script written while the page runs: give it a src')
assert not hits, 'the Content Security Policy would refuse it (tools/release/csp.py):\n' + '\n'.join(hits)
print('csp: every inline script by its hash, and nothing the policy refuses')
