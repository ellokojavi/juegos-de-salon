// A function of another module called with no import breaks only when that line runs: a cup's day result (`pointsOf`,
// 2026-12-22) and the home page's game sheet (`rangoJugadores`, 2026-12-24) both got past every unit test. A module that
// already imports from another and calls one more of its functions without importing it fails here.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url).pathname;
const walk = d => readdirSync(ROOT + d).flatMap(f => (statSync(ROOT + d + f).isDirectory() ? (f === 'vendor' ? [] : walk(`${d}${f}/`)) : /\.js$/.test(f) ? [d + f] : []));
/** The code without its comments, nor its plain strings; a template's text stays, since code lives inside it. (An import keeps its path.) */
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, "''").replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');

const raw = new Map(walk('').map(f => [f, readFileSync(ROOT + f, 'utf8')]).filter(([, s]) => /^\s*(import|export)\b/m.test(s)));
const EXPORT = /^export (?:async )?function\*? ([\w$]+)|^export const ([\w$]+) = (?:async )?(?:\([^\n]*?\)|[\w$]+) =>/gm;
const exportsOf = f => (raw.has(f) ? [...raw.get(f).matchAll(EXPORT)].map(m => m[1] || m[2]) : []);
/** The functions of every module `f` takes something from. */
const within = f => new Set([...raw.get(f).matchAll(/^(?:import|export)\b[^;]*?from '(\.[^']+)'/gm)].flatMap(m => exportsOf(new URL(m[1], `file:///${f}`).pathname.slice(1))));

/** The names of `names` that `code` calls and never brings in: no import, declaration or parameter mentions them. */
export function missing(code, names) {
  const called = new Set([...code.matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]).filter(n => names.has(n)));
  return [...called].filter(n => {
    const N = n.replace(/\$/g, '\\$');
    // Any mention that is not a call: an import, `const n`, a parameter, a destructured name. And a method or function `n(…) {`
    return !new RegExp(`(?<![.\\w$])${N}(?![\\w$])(?!\\s*\\()|\\bfunction\\*?\\s+${N}\\b|(?:^|[,{])\\s*(?:async\\s+)?${N}\\s*\\([^()]*\\)\\s*\\{`, 'm').test(code);
  });
}

const names = new Set(['helper']);
assert.deepEqual(missing('helper(1);', names), ['helper']);
for (const ok of ["import { helper } from '';\nhelper(1);", 'const helper = x => x; helper(1);', 'function helper() {} helper(1);', 'const f = ({ helper }) => helper(1);', 'o.helper(1);']) assert.deepEqual(missing(ok, names), [], ok);

const bad = [...raw].flatMap(([f, s]) => missing(bare(s), within(f)).map(n => `${f}: ${n}()`));
assert.deepEqual(bad, [], 'called with no import');
console.log(`✓ imports: ${raw.size} modules, every shared function they call is imported`);
