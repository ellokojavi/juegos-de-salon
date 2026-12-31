// The site serves the Firebase SDK itself (tools/release/vendor-firebase.mjs): the files are the recorded
// ones, they import only each other, and no page or script of the site imports code from another server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DIR, FILES, localize, sha } from './vendor-firebase.mjs';

const PUBLIC = new URL('../../public/', import.meta.url);

test('the SDK files are the recorded ones, untouched', () => {
  const { version, sha256 } = JSON.parse(readFileSync(new URL('version.json', DIR), 'utf8'));
  assert.match(version, /^\d+\.\d+\.\d+$/);
  for (const f of FILES) assert.equal(sha(readFileSync(new URL(f, DIR), 'utf8')), sha256[f], `${f} changed by hand: run node tools/release/vendor-firebase.mjs ${version}`);
});

test('it is localized: its own import is the copy next to it, with no source map link', () => {
  assert.equal(localize('import{a}from"https://www.gstatic.com/firebasejs/1.2.3/firebase-app.js";x\n\n//# sourceMappingURL=a.js.map\n', '1.2.3'), 'import{a}from"./firebase-app.js";x\n\n');
});

test('nothing on the site imports code from another server', () => {
  const hits = readdirSync(PUBLIC, { recursive: true }).filter(f => /\.(js|html)$/.test(f)).flatMap(f => {
    const code = readFileSync(new URL(f, PUBLIC), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    return [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|<script\b[^>]*\bsrc=)["'](https?:\/\/[^"']+)["']/g)].map(m => `${f}: ${m[1]}`);
  });
  assert.deepEqual(hits, [], 'serve it from public/ instead');
});
