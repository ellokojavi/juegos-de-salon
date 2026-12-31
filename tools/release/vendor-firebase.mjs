#!/usr/bin/env node
/**
 * The Firebase SDK the site serves itself (`public/assets/js/vendor/firebase/`): Google's own browser
 * modules, so no page runs code from another server. Three files, and two edits to each: their import of
 * firebase-app points to the copy next to them, and the link to a source map we do not serve goes.
 *
 *   node tools/release/vendor-firebase.mjs <version>   downloads that version and records its hashes
 *   node tools/release/vendor-firebase.mjs check       are the files here Google's, with only those edits?
 *
 * `vendor-firebase.test.mjs` checks without the network that the files are the recorded ones.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const DIR = new URL('../../public/assets/js/vendor/firebase/', import.meta.url);
export const FILES = ['firebase-app.js', 'firebase-auth.js', 'firebase-database.js'];
const urlOf = (version, file) => `https://www.gstatic.com/firebasejs/${version}/${file}`;
export const sha = text => createHash('sha256').update(text).digest('hex');

/** Google's file as the site serves it. */
export const localize = (text, version) => text
  .replaceAll(urlOf(version, 'firebase-app.js'), './firebase-app.js')
  .replace(/\n\/\/# sourceMappingURL=\S+\s*$/, '\n');

async function download(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version || '')) throw new Error('usage: vendor-firebase.mjs <version> | check');
  const out = {};
  for (const f of FILES) {
    const r = await fetch(urlOf(version, f));
    if (!r.ok) throw new Error(`${urlOf(version, f)}: HTTP ${r.status}`);
    out[f] = localize(await r.text(), version);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2];
  if (arg === 'check') {
    const { version } = JSON.parse(readFileSync(new URL('version.json', DIR), 'utf8'));
    const theirs = await download(version), bad = FILES.filter(f => theirs[f] !== readFileSync(new URL(f, DIR), 'utf8'));
    console.log(bad.length ? `✗ not Google's ${version}: ${bad.join(', ')}` : `✓ the SDK here is Google's ${version}`);
    process.exit(bad.length ? 1 : 0);
  }
  const files = await download(arg);
  mkdirSync(DIR, { recursive: true });
  for (const [f, text] of Object.entries(files)) writeFileSync(new URL(f, DIR), text);
  writeFileSync(new URL('version.json', DIR), `${JSON.stringify({ version: arg, sha256: Object.fromEntries(FILES.map(f => [f, sha(files[f])])) }, null, 2)}\n`);
  console.log(`Firebase SDK ${arg}: ${FILES.join(', ')}`);
}
