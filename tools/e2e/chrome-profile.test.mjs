// Run: node tools/e2e/chrome-profile.test.mjs
// A closed Chrome's profile keeps its stored data and nothing else (D-636).
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { slim, isProfile, KEEP, CACHES } from './chrome-profile.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'chrome-profile-test-'));
const file = (p, text = 'x') => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); };
/** A profile as Chrome leaves it: stored data, caches, and the components it downloaded. */
const chromeProfile = dir => {
  file(join(dir, 'Local State'), '{}');
  file(join(dir, 'Last Version'));
  file(join(dir, 'DevToolsActivePort'), '51234\n');
  file(join(dir, 'Default/Local Storage/leveldb/000003.log'), 'stored');
  file(join(dir, 'Default/IndexedDB/x/1.blob'));
  file(join(dir, 'Default/Preferences'), '{}');
  for (const c of CACHES) file(join(dir, 'Default', c, 'data_0'));
  for (const c of ['optimization_guide_model_store/1/model.tflite', 'component_crx_cache/a.crx', 'WasmTtsEngine/20260105.1/voice.bin', 'GraphiteDawnCache/data_1', 'Some Component Of Next Year/1/a']) file(join(dir, c));
  return dir;
};

try {
  const out = join(tmp, 'game');
  const dir = chromeProfile(join(out, 'p'));
  file(join(out, 'cover-390.png'));
  assert.equal(isProfile(dir), true);
  assert.equal(isProfile(out), false, 'the output folder is not a profile');
  assert.equal(slim(dir, out), true);
  assert.deepEqual(readdirSync(dir).sort(), ['Default', 'Last Version', 'Local State'], 'only the keep-list stays, a component nobody named included');
  assert.equal(readFileSync(join(dir, 'Default/Local Storage/leveldb/000003.log'), 'utf8'), 'stored', 'stored data is kept');
  assert.ok(existsSync(join(dir, 'Default/IndexedDB/x/1.blob')) && existsSync(join(dir, 'Default/Preferences')));
  for (const c of CACHES) assert.equal(existsSync(join(dir, 'Default', c)), false, `Default/${c} is a cache`);
  assert.ok(existsSync(join(out, 'cover-390.png')), 'the screenshots beside the profile are never touched');
  assert.equal(slim(dir, out), true, 'slimming twice is fine');

  // Not a profile: nothing is deleted, whatever is inside
  const plain = join(tmp, 'plain');
  file(join(plain, 'notes.md'));
  file(join(plain, 'Default/keep.txt'));
  assert.equal(slim(plain), false);
  assert.ok(existsSync(join(plain, 'notes.md')));
  assert.equal(slim(join(tmp, 'missing')), false);
  assert.equal(slim(undefined), false);

  // A profile that is the output folder itself: its screenshots stay, only the caches go
  const same = chromeProfile(join(tmp, 'same'));
  file(join(same, 'cover-390.png'));
  assert.equal(slim(same, same + '/'), true);
  assert.ok(existsSync(join(same, 'cover-390.png')) && existsSync(join(same, 'component_crx_cache')));
  assert.equal(existsSync(join(same, 'Default/Cache')), false);

  for (const k of ['Default', 'Local State']) assert.ok(KEEP.includes(k), `${k} is what makes it a profile`);

  // cdp.mjs slims every profile it opens, when its Chrome exits and when the script ends
  const cdp = readFileSync(join(HERE, 'cdp.mjs'), 'utf8');
  assert.match(cdp, /profiles\.set\(chrome, \{ dir, out \}\)/, 'launch remembers the profile of each Chrome');
  assert.match(cdp, /chrome\.on\('exit', \(\) => \{[^}]*slimProfile\(chrome\)/, 'slimmed when its Chrome exits');
  assert.match(cdp, /const killAll = \(\) => \{[\s\S]*?slimProfile\(c\)[\s\S]*?\n\};/, 'and when the script ends, however it ends');
  console.log('✓ profile: a closed Chrome keeps its stored data only');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
