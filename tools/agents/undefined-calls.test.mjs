// A function called in a site file that the file neither declares nor imports: a crash the moment that line runs.
// Moving `askCups` out of profile.js without its import broke the whole profile page (#2508, 2026-12-30), and no unit
// test saw it: node never runs a page's module. This reads names, not scopes: a bare call `name(…)` whose name appears
// in the file only as a call, and is not of the language or the browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const KNOWN = new Set([...Object.getOwnPropertyNames(globalThis),
  ...'if for while switch catch function return typeof await async super import constructor of in do else new void delete yield case throw get set static'.split(' '),
  ...`addEventListener removeEventListener dispatchEvent postMessage requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback
    getComputedStyle getSelection matchMedia scrollTo scrollBy scroll open close stop print alert confirm prompt focus blur createImageBitmap importScripts
    skipWaiting registration reportError Image Audio Option Notification XMLHttpRequest FileReader DOMParser Path2D
    IntersectionObserver ResizeObserver MutationObserver PerformanceObserver AudioContext webkitAudioContext OfflineAudioContext OffscreenCanvas
    MediaRecorder ImageData FontFace CSSStyleSheet PointerEvent MouseEvent TouchEvent KeyboardEvent InputEvent HashChangeEvent PopStateEvent ErrorEvent ClipboardItem
    SharedWorker ImageBitmap DOMMatrix DOMMatrixReadOnly DOMPoint DOMRect MediaStream SpeechSynthesisUtterance URLPattern gtag`.split(/\s+/)]);

/** The code with its comments and strings blanked; what a template literal runs in `${…}` stays. */
export function codeOnly(src) {
  let out = '', i = 0, last = '';
  const nest = []; // the braces open inside each `${`
  const template = () => {
    for (; i < src.length; i++) {
      if (src[i] === '\\') { i++; continue; }
      if (src[i] === '`') { i++; return; }
      if (src[i] === '$' && src[i + 1] === '{') { i += 2; nest.push(0); out += ' ('; last = '('; return; }
    }
  };
  while (i < src.length) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; out += ' '; continue; }
    if (c === '"' || c === "'") { for (i++; i < src.length && src[i] !== c && src[i] !== '\n'; i++) if (src[i] === '\\') i++; i++; out += "''"; last = "'"; continue; }
    if (c === '`') { i++; out += "''"; last = "'"; template(); continue; }
    // A regular expression: where a value is expected, not after one
    if (c === '/' && (/[(,=:[!&|?{};+\-*%<>~^]/.test(last) || !last || /\b(return|typeof|case|of|in)\s*$/.test(out.slice(-12)))) {
      let set = false;
      for (i++; i < src.length && src[i] !== '\n' && (set || src[i] !== '/'); i++) { if (src[i] === '\\') i++; else if (src[i] === '[') set = true; else if (src[i] === ']') set = false; }
      i++; out += "''"; last = "'"; continue;
    }
    if (nest.length && c === '{') nest[nest.length - 1]++;
    if (nest.length && c === '}' && nest[nest.length - 1]-- === 0) { nest.pop(); i++; out += ") ''"; last = "'"; template(); continue; }
    out += c; if (!/\s/.test(c)) last = c; i++;
  }
  return out;
}

/** The names `src` calls and never declares, imports or names in any other way. */
export function undefinedCalls(src) {
  const code = codeOnly(src), called = new Set(), named = new Set();
  for (const m of code.matchAll(/(\.\.\.|\.)?\s*(?<![\w$#])([A-Za-z_$][\w$]*)(\s*\()?/g)) {
    const [, dot, name, call] = m;
    if (dot === '.') continue;
    const before = code.slice(Math.max(0, m.index - 12), m.index + m[0].indexOf(name));
    if (call && !/\bfunction\s*\*?\s*$/.test(before)) called.add(name); else named.add(name);
  }
  // A method written short, `name(a) { … }`, is a declaration, not a call
  for (const m of code.matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)) {
    if (!called.has(m[1]) || named.has(m[1])) continue;
    let i = m.index + m[0].length;
    for (let open = 1; open && i < code.length; i++) open += code[i] === '(' ? 1 : code[i] === ')' ? -1 : 0;
    if (/^\s*\{/.test(code.slice(i, i + 80))) named.add(m[1]);
  }
  return [...called].filter(n => !named.has(n) && !KNOWN.has(n));
}

assert.deepEqual(undefinedCalls("import { a } from './a.js';\na(1); askCups(list).then(x => x);"), ['askCups'], 'called and never brought in');
assert.deepEqual(undefinedCalls("const f = () => 1; function g(h) { return h(f()); } const o = { m(a, p = f(g(1)), { q = 1 } = {}) { return a; } }; o.q(); // k()\n'z()'; /w(/.test('')"), [], 'declared, a parameter, methods, comments, strings');
assert.deepEqual(undefinedCalls('const x = 1; `${gone(x)} text()`;'), ['gone'], 'inside a template');

const files = execFileSync('git', ['ls-files', 'public'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }).split('\n')
  .filter(f => /\.(js|mjs|html)$/.test(f) && !/\.test\.m?js$|\/vendor\//.test(f));
const hits = [];
for (const f of files) {
  let src;
  try { src = readFileSync(ROOT + f, 'utf8'); } catch (_) { continue; } // deleted, not committed yet
  // A page's scripts share its names
  if (f.endsWith('.html')) src = [...src.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*json)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;');
  for (const n of undefinedCalls(src)) hits.push(`${f}: ${n}()`);
}
assert.deepEqual(hits, [], `called but never declared or imported (a crash when it runs):\n  ${hits.join('\n  ')}`);
console.log(`undefined-calls: ok (${files.length} files)`);
