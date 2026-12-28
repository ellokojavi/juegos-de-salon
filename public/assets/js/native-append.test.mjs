// The browser's own append() writes "null" on the page when handed null (Toque y Fama's room setup did);
// el() drops it. So a conditional piece goes inside el(…) or as `...(cond ? [piece] : [])`.
// Run: node public/assets/js/native-append.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/** The top-level arguments of the call whose `(` is at `i`. */
function args(src, i) {
  const out = []; let depth = 0, from = i + 1, quote = '';
  for (let k = i; k < src.length; k++) {
    const c = src[k];
    if (quote) { if (c === '\\') k++; else if (c === quote) quote = ''; continue; }
    if (c === '/' && src[k + 1] === '/' && src[k - 1] !== ':') { k = src.indexOf('\n', k); if (k < 0) break; continue; }
    if (`'"\``.includes(c)) quote = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (--depth === 0) { out.push(src.slice(from, k)); return out; } }
    else if (c === ',' && depth === 1) { out.push(src.slice(from, k)); from = k + 1; }
  }
  return out;
}
const bad = src => [...src.matchAll(/\.(?:append|prepend|replaceChildren)\(/g)]
  .flatMap(m => args(src, m.index + m[0].length - 1).filter(a => /[:?]\s*(null|undefined|false)\s*$/.test(a)));

assert.equal(bad(`a.append(x, y ? el('b') : null, z)`).length, 1, 'a null argument is caught');
assert.equal(bad(`a.append(el('b', {}, y ? z : null), ...(y ? [z] : []))`).length, 0, 'inside el() or spread it is fine');

const root = new URL('../../', import.meta.url);
const hits = readdirSync(root, { recursive: true }).filter(f => /\.js$/.test(f) && !/vendor\//.test(f))
  .flatMap(f => bad(readFileSync(new URL(f, root), 'utf8')).map(a => `${f}: ${a.trim().slice(0, 100)}`));
assert.deepEqual(hits, [], 'a native append() handed null writes "null" on the page');
console.log('✓ native-append: no page is handed a null to write');
