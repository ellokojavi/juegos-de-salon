// node tools/agents/dead-code.test.mjs — dead code only goes down: the reader on synthetic sources, then the
// repo against docs/dead-code-debt.json
import assert from 'node:assert/strict';
import { analyse, exportsOf, gate, parkedFolders, readDebt, repo, strip, DEBT } from './dead-code.mjs';

const names = code => exportsOf(code).map(e => e.name).join();
assert.equal(names("export const A = 0, B = f(1, 2), C = { x: 1, y: 2 };\nexport function* g() {}\nexport async function h() {}\nexport class K {}"), 'A,B,C,g,h,K');
assert.equal(names("export const s = 'a, b = 1; export', t = 2;\nexport let u;"), 's,t,u', 'a string is not read as code');
assert.equal(names('export const a = 1\nexport const b = 2'), 'a,b', 'without semicolons too');
assert.equal(names("export const { p, q: r } = x;"), 'p,r');
assert.deepEqual(exportsOf("export { a as b, c };\nexport { d } from './x.js';\nexport default a;"), [{ name: 'b', own: 'a' }, { name: 'c', own: 'c' }, { name: 'd', own: 'd' }]);
assert.equal(strip('/** f */\n// f\nconst u = "http://x/f";').includes('http://x/f'), true, 'an address is not a comment');

/** What is dead among these files, by name. */
const dead = (files, o) => analyse(new Map(Object.entries(files)), o).dead.map(x => x.split(' ')[1]).join();
const M = 'public/m.js';
assert.equal(dead({ [M]: 'export const a = 1;\nexport const b = 2;', 'public/i.html': "<script type=module>import { a } from './m.js'; a</script>" }), 'b', 'inline scripts count');
assert.equal(dead({ [M]: 'export const a = 1;\nexport const b = a;', 'public/n.js': 'const b = 1;' }), 'b', 'used in its own module; the same name in a file that does not import it is another one');
assert.equal(dead({ [M]: 'export const a = 1;\nexport const b = 1;', 'tools/x.test.mjs': "import { a } from '../public/m.js';" }), 'b', 'a test counts as a use');
assert.equal(dead({ [M]: '/** b does it */\nexport const b = 1;' }), 'b', 'a comment does not');
assert.equal(dead({ [M]: 'export const a = 1;\nexport const b = 1;\nexport const c = 1;', 'public/n.js': "import('./m.js').then(({ a }) => a);\nimport('./m.js').then(m => m.b());" }), 'c', 'dynamic imports');
assert.equal(dead({ [M]: 'export const a = 1;\nexport const b = 1;', 'public/n.js': "import * as X from './m.js';\nuse(X);", 'public/o.js': 'export const go = X => X.a;\ngo();' }), 'b', 'a module handed over whole: its names are looked for everywhere');
assert.equal(dead({ [M]: 'export const a = 1;', 'public/n.js': "export { a as z } from './m.js';", 'public/o.js': "import { z } from './n.js';" }), '', 're-exported under another name');
assert.equal(dead({ [M]: 'const a = 1;\nexport { a as z };' }), 'z', 'renamed and never used');
assert.equal(dead({ 'public/g/engine.js': 'export const a = 1;\nexport const b = 1;', 'public/n.js': 'const E = await import(`./${id}/engine.js`);\nE.a();' }), 'b', 'a path built with ${}');
assert.equal(dead({ 'public/labs/old/m.js': 'export const a = 1;' }, { parked: ['public/labs/old/'] }), '', 'a parked game is left out');
assert.deepEqual(analyse(new Map(Object.entries({ [M]: '', 'public/n.js': "import './m.js';", 'public/sw.js': '', 'public/i.html': "<script src='n.js'></script><script>navigator.serviceWorker.register('sw.js')</script>", 'public/o.js': '', 'public/o.test.mjs': "import './o.js';" }))).orphans, ['public/o.js'], 'a file only its test loads');
assert.deepEqual(parkedFolders('<a href="on/"></a><b id="bodega-juegos"><a href="case/"></a><a href="../"></a><b id="bodega-mejoras"><a href="x/">'), ['public/labs/case/']);

// The repo
const g = gate(repo(), readDebt());
assert.deepEqual(g.added, [], `nothing uses this: delete it, or, if it has to stay, add it to ${DEBT} with its reason (node tools/agents/dead-code.mjs): ${g.added.join(', ')}`);
assert.deepEqual(g.stale, [], `${DEBT} lists what is used again, or gone: remove ${g.stale.join(', ')}`);
assert.deepEqual(g.unreasoned, [], 'every entry says why it stays');
console.log(`✓ dead-code: nothing dead but the ${readDebt().length} listed`);
