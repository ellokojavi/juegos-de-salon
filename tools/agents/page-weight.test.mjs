// node tools/agents/page-weight.test.mjs — the weight of each page only goes down, or up with a reason: the pieces
// on made-up numbers, then every page against its budget in docs/page-weight.json
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { allowance, compare, explain, growth, measureAll, readBudget, recordedFiles, unstamped, withPages, BUDGET } from './page-weight.mjs';
import { importsIn } from './import-graph.mjs';

// What counts: a static import, in any of its shapes; not an import() nor another site's
{
  const { now, later } = importsIn("import './a.js';\nimport { b,\n c } from './b.js'; import * as d from '../d.js';\nexport { e } from './e.js';\n// import './no.js'\nimport x from 'https://x.y/z.js';\nconst f = () => import('./f.js');", '/s');
  assert.deepEqual([now, later], [['/s/a.js', '/s/b.js', '/d.js', '/s/e.js'], ['/s/f.js']]);
}
// The published copy weighs the same: what the release stamps is not the page's
{
  const page = '<head>\n  <meta name="release" content="">\n  <link rel="stylesheet" href="a.css"></head>v1.2.3 · x';
  const stamped = '<head>\n  <meta name="release" content="9.9.9-abc">\n  <meta name="release-what" content="#1 X">\n  <script type="importmap" id="importmap">{"imports":{}}</script>\n  <link rel="stylesheet" href="a.css?h=0a1b2c3d"></head>v9.9.9 · x';
  assert.equal(unstamped(stamped, 'index.html'), unstamped(page, 'index.html'));
  assert.equal(unstamped('v1.2.3 ·', 'a.js'), 'v1.2.3 ·');
}
// The gate, with a page over its budget, one well under, one not recorded and one gone
{
  const KB = 1024, page = (bytes, files) => ({ bytes, files });
  const was = { 'a/': page(200 * KB, { 'a/index.html': 2 * KB, 'x.js': 198 * KB }), 'b/': page(200 * KB, { 'b/index.html': 2 * KB, 'x.js': 198 * KB }), 'c/': page(50 * KB, { 'c/index.html': 50 * KB }), 'gone/': page(1, { 'gone/index.html': 1 }) };
  const budget = withPages({ files: {}, pages: {} }, was, Object.keys(was), 'first');
  assert.equal(budget.pages['b/'].like, 'a/', 'the same files are listed once');
  assert.deepEqual(recordedFiles(budget, 'b/'), ['b/index.html', 'x.js']);
  assert.equal(allowance(100 * KB), 4 * KB);
  assert.equal(allowance(1000 * KB), 15 * KB);
  const now = { 'a/': page(204 * KB, { 'a/index.html': 2 * KB, 'x.js': 202 * KB }), 'b/': page(205 * KB, { 'b/index.html': 2 * KB, 'x.js': 199 * KB, 'new.js': 4 * KB }), 'c/': page(45 * KB, { 'c/index.html': 45 * KB }), 'd/': page(1, {}) };
  assert.deepEqual(compare(budget, now), { over: ['b/'], under: ['c/'], missing: ['d/'], gone: ['gone/'] }, 'a small growth passes');
  assert.deepEqual(growth(budget, 'b/', now['b/']).map(x => [x.f, x.by / KB, x.came]), [['new.js', 4, true], ['x.js', 1, false]]);
  const said = explain(budget, now, ['b/']);
  for (const w of ['b/: 205.0 KB', 'budget of 200.0 KB', 'new new.js: +4.0 KB', 'x.js: +1.0 KB', 'record b/ "why"']) assert.ok(said.includes(w), `the message says "${w}": ${said}`);
  const raised = withPages(budget, now, ['b/'], 'the new thing');
  assert.deepEqual([raised.pages['b/'].bytes, raised.pages['b/'].why, raised.pages['a/'].bytes], [205 * KB, 'the new thing', 200 * KB], 'only the page named goes up');
  assert.equal(withPages(raised, now, ['b/']).pages['b/'].why, 'the new thing', 'going down keeps the reason');
}

// The site
const budget = readBudget(), now = await measureAll(), c = compare(budget, now);
const site = fileURLToPath(new URL('../../public/', import.meta.url));
for (const p of ['home', 'hangman/', 'zip/', 'cup/', 'profile/', 'records/', 'today/']) assert.ok(now[p]?.bytes > 50000, `${p} was measured`);
assert.ok(now['zip/'].files['cup/game.js'] && existsSync(`${site}cup/game.js`), 'the shared shell is part of a game page');
const lines = [
  c.over.length && explain(budget, now, c.over),
  c.missing.length && `no budget yet in ${BUDGET}: node tools/agents/page-weight.mjs record ${c.missing.join(' ')} "new page"`,
  c.under.length && `lighter than their budget by over the allowance, well done: node tools/agents/page-weight.mjs sync (${c.under.join(', ')})`,
  c.gone.length && `pages that are gone: node tools/agents/page-weight.mjs sync (${c.gone.join(', ')})`,
].filter(Boolean);
assert.ok(!lines.length, `page weight:\n${lines.join('\n')}`);
const noWhy = Object.keys(budget.pages).filter(p => !budget.pages[p].why);
assert.deepEqual(noWhy, [], `${BUDGET}: a budget says why`);
const [top, m] = Object.entries(now).sort((a, b) => b[1].bytes - a[1].bytes)[0];
console.log(`✓ page-weight: ${Object.keys(now).length} pages within budget, the heaviest ${top} with ${Math.round(m.bytes / 1024)} KB`);
