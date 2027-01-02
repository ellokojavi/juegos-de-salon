// node tools/e2e/narrow.test.mjs — a change narrowed to the names it reaches (D-516)
import assert from 'node:assert/strict';
import { before, changedNames, narrowed, parseChange, scan, newPathEntries, PATHS_FILE, newHeldOff, HELD_FILE, newFlagRows, FLAGS_FILE } from './narrow.mjs';
import { FLAG_ROWS, siteFiles } from './affected.mjs';
import { readFileSync } from 'node:fs';
import { names, usedOn, select, READ_BY } from './affected.mjs';

// A unified patch from two versions (enough context to place each hunk)
function patchOf(a, b) {
  const x = a.split('\n'), y = b.split('\n');
  let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
  let j = 0; while (j < x.length - i && j < y.length - i && x[x.length - 1 - j] === y[y.length - 1 - j]) j++;
  const ctx = Math.min(i, 2), tail = Math.min(j, 2);
  const old = x.slice(i, x.length - j), neu = y.slice(i, y.length - j);
  const lines = [...x.slice(i - ctx, i).map(l => ' ' + l), ...old.map(l => '-' + l), ...neu.map(l => '+' + l), ...x.slice(x.length - j, x.length - j + tail).map(l => ' ' + l)];
  return `@@ -${i - ctx + 1},${ctx + old.length + tail} +${i - ctx + 1},${ctx + neu.length + tail} @@\n${lines.join('\n')}`;
}

const TEXTS = `import { x } from './y.js';

export const COMMON = {
  es: {
    appTitle: 'Juegos',
    appSub: 'Cortos', appFree: 'Gratis',
    backGuard: {
      title: '¿Salir?',
      stay: 'Seguir',
    },
  },
  en: {
    appTitle: 'Games',
    appSub: 'Short', appFree: 'Free',
    backGuard: {
      title: 'Leave?',
      stay: 'Stay',
    },
  },
};

export function title(lang) {
  return COMMON[lang].appTitle;
}

function helper(n) {
  return n + 1;
}

export function twice(n) {
  return helper(helper(n));
}
`;
const edit = (from, to) => { const after = TEXTS.replace(from, to); return changedNames('public/i18n.js', after, patchOf(TEXTS, after)); };

assert.ok(scan(TEXTS), 'the sample balances');
assert.ok(scan("const s = `a ${b({ c: 1 })} d`;\n"), 'a template with an object inside balances');
assert.equal(before(TEXTS.replace("'Gratis'", "'Libre'"), patchOf(TEXTS, TEXTS.replace("'Gratis'", "'Libre'"))), TEXTS, 'the patch undone gives the file before');
assert.equal(before('a\nb\nc', '@@ -1,2 +1,2 @@\n-z\n+q\n b'), null, 'a patch that does not fit the file narrows nothing');

// A text changes: only its key, in either language
assert.deepEqual(edit("appFree: 'Free'", "appFree: 'Free of charge'"), ['appFree', 'appSub'], 'by line: the keys that share it count too');
assert.deepEqual(edit("title: 'Leave?',", "title: 'Leave the game?',"), ['backGuard']);
assert.deepEqual(edit("stay: 'Seguir',", "stay: '▶ Seguir',"), ['backGuard'], 'a nested text is its top key');
assert.deepEqual(edit("appTitle: 'Games',", "appTitle: 'Party games',"), ['appTitle', 'title'], 'a helper of the file that reads the key counts too');
// A new key next to the others
assert.deepEqual(edit("    appSub: 'Short', appFree: 'Free',\n", "    appSub: 'Short', appFree: 'Free',\n    appNew: 'New',\n"), ['appNew']);
// A language added or a brace moved: every key, so the whole file
assert.equal(edit("  en: {\n", "  pt: { appTitle: 'Jogos' },\n  en: {\n"), null);
// A helper changes: it and those that use it
assert.deepEqual(edit('return n + 1;', 'return n + 2;'), ['helper', 'twice']);
// An import or other top-level code: the whole file
assert.equal(edit("import { x } from './y.js';", "import { x, z } from './y.js';"), null);
assert.equal(changedNames('public/a.js', 'export function f() { return 2; }\nf();\n', patchOf('export function f() { return 1; }\nf();\n', 'export function f() { return 2; }\nf();\n')), null, 'a declaration the file runs when it loads reaches every page');
// Only comments or blank lines in between: nothing to narrow on their own
assert.equal(changedNames('public/a.css', 'a{}', '@@ -1 +1 @@\n-b{}\n+a{}'), null, 'not JavaScript');
assert.equal(narrowed('tools/x.js', TEXTS, '@@'), 'tools/x.js', 'only site files are narrowed');
assert.deepEqual(parseChange('public/a.js#uses=f,g'), { file: 'public/a.js', uses: ['f', 'g'] });
assert.deepEqual(parseChange('public/a.js'), { file: 'public/a.js', uses: null });

// Which pages a narrowed change reaches
assert.ok(names("import { COMMON } from './i18n.js';\nel.textContent = t.appFree;", ['appFree']));
assert.ok(!names('// appFree in a comment\nconst appFreeX = 1;', ['appFree']), 'a comment or a longer name is not a use');
assert.ok(names('<p data-i18n="appFree"></p>', ['appFree']), 'an HTML attribute that names the key');
const files = {
  'index.html': '<script type="module" src="home.js"></script>',
  'home.js': "import { COMMON } from './assets/i18n.js'; t.appFree;",
  'hangman/index.html': '<script type="module" src="game.js"></script>',
  'hangman/game.js': "import { COMMON } from '../assets/i18n.js'; t.appTitle;",
  'assets/i18n.js': TEXTS,
};
const graph = { '': new Set(['index.html', 'home.js', 'assets/i18n.js']), hangman: new Set(['hangman/index.html', 'hangman/game.js', 'assets/i18n.js']) };
assert.deepEqual(usedOn('assets/i18n.js', ['appFree'], ['', 'hangman'], graph, files), ['']);
assert.equal(usedOn('assets/i18n.js', ['nowhere'], ['', 'hangman'], graph, files), null, 'a name no file writes may be reached another way: the whole file');
const scripts = [
  { name: 'home/cards.mjs', source: "await page(`${SITE}/`)" },
  { name: 'hangman/local.mjs', source: "await page(`${SITE}/hangman/`)" },
  { name: 'smoke.mjs', source: '' },
  { name: 'installable.mjs', source: "await page(`${SITE}/`)" },
];
const run = changes => select({ changes, graph, scripts, shared: () => false, files })?.scripts;
assert.deepEqual(run(['public/assets/i18n.js#uses=appTitle']), ['hangman/local.mjs', 'smoke.mjs'].filter(s => run(['public/assets/i18n.js#uses=appTitle']).includes(s)));
assert.ok(!run(['public/assets/i18n.js#uses=appTitle']).includes('home/cards.mjs'), "a text only the game shows doesn't run the home page's scripts");
assert.ok(run(['public/assets/i18n.js']).includes('home/cards.mjs'), 'the whole file still reaches every page');
assert.deepEqual(run(['public/assets/i18n.js#uses=appFree', 'public/assets/i18n.js']).sort(), run(['public/assets/i18n.js']).sort(), 'whole and narrowed in one list: whole wins');
// Files whose readers are known
assert.ok(READ_BY.some(r => r.test('manifest.pt.webmanifest')));
assert.deepEqual(run(['public/manifest.en.webmanifest']), ['smoke.mjs', 'installable.mjs'].filter(s => run(['public/manifest.en.webmanifest']).includes(s)));
assert.ok(run(['public/manifest.en.webmanifest']).includes('installable.mjs'));
assert.deepEqual(run(['public/assets/og/huellas.json']), [], "the cards' fingerprints run no script");

// paths.mjs: a new game's first entry reaches that game's page only (Espejos ran 239 jobs for one line, 2026-12-08)
{
  const base = "import { x } from './x.mjs';\nconst START = `go()`;\nexport const PATHS = {\n  'cosmic-marble': { intro: [] },\n  hangman: {\n    intro: [],\n    game: [START, `1`],\n  },\n};\nfor (const g of ['hangman']) PATHS[g].extra = [];\n";
  const withLine = (line, at = "  'cosmic-marble': { intro: [] },\n") => base.replace(at, line + at);
  const entries = after => newPathEntries(after, patchOf(base, after));
  assert.deepEqual(entries(withLine("  'mirrors': { intro: [] },\n")), ['mirrors'], 'a new one-line entry');
  assert.deepEqual(entries(withLine("  // Espejos (lab): Jugar opens stage 1\n  'mirrors': { intro: [], game: [`document.getElementById('btn-play').click(); 1`, `1`] },\n")), ['mirrors'], 'with its comment and its steps');
  assert.deepEqual(entries(withLine("  twins: { intro: [] },\n")), ['twins'], 'a bare key');
  assert.equal(narrowed(PATHS_FILE, withLine("  'mirrors': { intro: [] },\n"), patchOf(base, withLine("  'mirrors': { intro: [] },\n"))), `${PATHS_FILE}#uses=mirrors`);
  assert.deepEqual(parseChange(`${PATHS_FILE}#uses=cosmic-marble,mirrors`), { file: PATHS_FILE, uses: ['cosmic-marble', 'mirrors'] }, 'a key with a hyphen travels');
  // Rewritten whole, the same; anything else keeps the whole file: every script
  assert.deepEqual(entries(base.replace("'cosmic-marble': { intro: [] }", "'cosmic-marble': { intro: [`1`] }")), ['cosmic-marble'], 'an entry rewritten reaches its game only');
  assert.equal(entries(base.replace("  'cosmic-marble': { intro: [] },", "  'marble': { intro: [] },")), null, 'an entry renamed: a game lost its screens');
  assert.equal(entries(base.replace("    game: [START, `1`],", "    game: [START],")), null, 'a line inside an entry over several');
  assert.equal(entries(base.replace("const START = `go()`;", "const START = `go(); 1`;")), null, 'a shared constant changed');
  assert.equal(entries(withLine("  'mirrors': {\n    intro: [],\n  },\n")), null, 'an entry over several lines');
  assert.equal(entries(withLine("  'hangman': { intro: [] },\n")), null, 'a key the file names elsewhere');
  assert.equal(entries(base + "PATHS['mirrors'] = { intro: [] };\n"), null, 'code outside the table');
  assert.equal(entries(base.replace("  'cosmic-marble': { intro: [] },\n", '')), null, 'an entry removed');
  assert.equal(entries(withLine("  'labs/x': { intro: [] },\n")), null, 'a key that is not a plain game name');
  assert.equal(narrowed(PATHS_FILE, base, patchOf(base, base.replace('go()', 'gone()'))), PATHS_FILE);

  const g2 = { '': new Set(['index.html']), hangman: new Set(['hangman/index.html']), 'labs/mirrors': new Set(['labs/mirrors/index.html']) };
  const s2 = [
    { name: 'home/cards.mjs', source: "await page(`${SITE}/`)" },
    { name: 'hangman/local.mjs', source: "await page(`${SITE}/hangman/`)" },
    { name: 'mirrors/game.mjs', source: "await page(`${SITE}/labs/mirrors/`)" },
    { name: 'landing-fold.mjs', source: '', pages: ['hangman', 'labs/mirrors'] },
  ];
  const pick = changes => select({ changes, graph: g2, scripts: s2, shared: () => false, files: {} });
  assert.deepEqual(pick([`${PATHS_FILE}#uses=mirrors`]).scripts, ['mirrors/game.mjs', 'landing-fold.mjs'], "a new game's entry runs that game's scripts and the covers' check");
  assert.deepEqual([...pick([`${PATHS_FILE}#uses=mirrors`]).pages], ['labs/mirrors']);
  assert.equal(pick([PATHS_FILE]), null, 'paths.mjs whole: every script, as before');
  assert.equal(pick([`${PATHS_FILE}#uses=nowhere`]), null, 'an entry for a page the graph does not know: every script');
}

console.log('narrow: a change reaches only the pages that name what it changed, green');

// flags-held.json: a new flag held off reaches no page (the welcome's flag ran every script for one row, 2026-12-11)
{
  const json = o => JSON.stringify(o, null, 2) + '\n';
  const base = json({ 'home-carousels': { state: 'off' }, 'word-in-words': { state: 'off' } });
  const born = o => newHeldOff(json(o), patchOf(base, json(o)));
  assert.deepEqual(born({ 'home-carousels': { state: 'off' }, 'word-in-words': { state: 'off' }, welcome: { state: 'off' } }), ['welcome'], 'a new row at the end');
  assert.deepEqual(born({ 'a-flag': { state: 'off' }, 'home-carousels': { state: 'off' }, 'word-in-words': { state: 'off' }, welcome: { state: 'off' } }), ['a-flag', 'welcome'], 'two, anywhere');
  // Rewritten whole, the same; anything else keeps the whole file: every script
  assert.equal(born({ 'home-carousels': { state: 'off' }, 'word-in-words': { state: 'off' }, welcome: { state: 'lab' } }), null, 'held on for every script');
  assert.equal(born({ 'home-carousels': { state: 'lab' }, 'word-in-words': { state: 'off' }, welcome: { state: 'off' } }), null, 'a row changed');
  assert.equal(born({ 'home-carousels': { state: 'off' }, welcome: { state: 'off' } }), null, 'a row removed');
  assert.equal(born({ 'home-carousels': { state: 'off' }, 'word-in-words': { state: 'off' } }), null, 'nothing new');
  assert.equal(born({ 'home-carousels': { state: 'off' }, 'word-in-words': { state: 'off' }, welcome: { state: 'off', at: 1 } }), null, 'a row that says more than off');
  const after = json({ 'home-carousels': { state: 'off' }, 'word-in-words': { state: 'off' }, welcome: { state: 'off' } });
  assert.equal(narrowed(HELD_FILE, after, patchOf(base, after)), `${HELD_FILE}#uses=welcome`);
  assert.equal(narrowed(HELD_FILE, base, ''), HELD_FILE);

  const g3 = { '': new Set(['index.html']), hangman: new Set(['hangman/index.html']) };
  const s3 = [{ name: 'home/welcome.mjs', source: "await page(`${SITE}/`)" }, { name: 'hangman/local.mjs', source: "await page(`${SITE}/hangman/`)" }];
  const pick = changes => select({ changes, graph: g3, scripts: s3, shared: () => false, files: {} });
  assert.deepEqual(pick([`${HELD_FILE}#uses=welcome`]).scripts, [], 'a new flag held off alone runs no script');
  assert.deepEqual(pick([`${HELD_FILE}#uses=welcome`, 'tools/e2e/home/welcome.mjs']).scripts, ['home/welcome.mjs'], 'its own script, changed with it, runs');
  assert.equal(pick([HELD_FILE]), null, 'flags-held.json whole: every script, as before');
}

// flag-list.js: a new flag's row reaches the pages that list every flag (Derrape's realistic light ran 264 jobs for one line, #2467)
{
  const base = readFileSync(new URL('../../' + FLAGS_FILE, import.meta.url), 'utf8');
  const at = 'export const FLAGS = {\n', first = base.slice(base.indexOf(at) + at.length).split('\n')[0] + '\n';
  const born = after => newFlagRows(after, patchOf(base, after));
  const withRow = row => base.replace(at, at + row);
  assert.deepEqual(born(withRow("  'zz-new': '🛞 Derrape: the season\\'s light',\n")), ['zz-new'], 'a new row, its quote escaped');
  assert.deepEqual(born(withRow("  // tried since today\n  'zz-new': 'one',\n  'zz-other': 'two',\n")), ['zz-new', 'zz-other'], 'two, with a comment');
  assert.equal(narrowed(FLAGS_FILE, withRow("  'zz-new': 'one',\n"), patchOf(base, withRow("  'zz-new': 'one',\n"))), `${FLAGS_FILE}#uses=zz-new`);
  // Anything else goes as it did
  assert.equal(born(base.replace(first, '')), null, 'a row removed');
  assert.equal(born(base.replace(first, first.replace("': '", "': 'Now: "))), null, 'a row changed');
  assert.equal(born(withRow(first)), null, 'an id that already has its row');
  assert.equal(born(withRow("  'zz-new': 'a' + 'b',\n")), null, 'a row that is not one plain text');
  assert.equal(born(base.replace("new Set(['", "new Set(['zz-new', '")), null, 'another declaration');

  const g4 = { '': new Set(['index.html']), hangman: new Set(['hangman/index.html']), labs: new Set(['labs/index.html']), panel: new Set(['panel/index.html']) };
  const s4 = ['home/cards.mjs:', 'home/tester-tab.mjs:', 'hangman/local.mjs:hangman/', 'labs/index.mjs:labs/', 'panel/panel.mjs:panel/'].map(x => ({ name: x.split(':')[0], source: 'await page(`${SITE}/' + x.split(':')[1] + '`)' }));
  for (const p in g4) if (p !== 'panel') g4[p].add('assets/js/flag-list.js');
  const pick = changes => select({ changes, graph: g4, scripts: s4, shared: () => false, files: null });
  assert.deepEqual(pick([`${FLAGS_FILE}#uses=zz-new`]).scripts, ['home/tester-tab.mjs', 'labs/index.mjs', 'panel/panel.mjs'], "a new flag's row: the lab, the panel and the tester tab");
  assert.ok(pick([`${FLAGS_FILE}#uses=zz-new`, 'public/hangman/index.html']).scripts.includes('hangman/local.mjs'), 'the page that asks for the flag, changed with it, runs');
  assert.ok(pick([FLAGS_FILE]).scripts.includes('hangman/local.mjs'), 'the whole file: every page that loads it');
  assert.ok(pick([`${FLAGS_FILE}#uses=FLAGS`]).scripts.includes('hangman/local.mjs'), 'a changed declaration is not a row');

  // Who reads the list is placed on purpose: a new reader shows rows somewhere FLAG_ROWS does not say
  const site = siteFiles(), readers = Object.keys(site).filter(f => /\.m?js$/.test(f) && !/\.test\.m?js$/.test(f) && /(?:from|import\()\s*['"][^'"]*flag-list\.js['"]/.test(site[f])).sort();
  assert.deepEqual(readers, FLAG_ROWS.readers, 'a site file started (or stopped) importing flag-list.js: say in FLAG_ROWS (tools/e2e/affected.mjs) which pages show a new row through it, or a new flag is tested too little');
}
console.log("narrow: a new flag's row reaches the pages that list the flags, green");
