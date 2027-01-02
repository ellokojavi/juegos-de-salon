#!/usr/bin/env node
/**
 * Empties the temp folders of what this repo's scripts left there (D-636), every night on the Mac mini.
 *
 * The end-to-end scripts, the generators and the unit tests write to the temp directory and to
 * `/tmp`: an output folder a run (`game-Xy12Ab/`, `/tmp/e2e-cup/`) with its screenshots and one
 * Chrome profile a phone. `cdp.mjs` slims each profile when its Chrome closes, but a script killed
 * with `kill -9` skips that, and the folders themselves stay: macOS only empties `/tmp` on a
 * restart, and the Mac mini does not restart. On 2026-12-04 they were 77 GB and its disk was full.
 *
 * What goes, once nothing inside has been written for DAYS days (2):
 *
 * - in the temp directory, **a folder this repo made**: named `<prefix>-XXXXXX` (mkdtemp), its
 *   prefix a script of this repo (`output()` names the folder after the script) or a prefix a
 *   `mkdtemp` call in this repo uses. The whole folder.
 * - in the temp directory and in `/tmp`, **the Chrome profiles** inside any other folder (up to
 *   three levels down). Only the profiles: an agent's screenshots, scripts and notes beside them
 *   are its own and stay; `/tmp` loses them on the next restart.
 *
 * Never a symlink, a folder of another user, or anything fresh: a run in progress writes to its
 * folder, so it is not stale.
 *
 *   node tools/jobs/clean-temp.mjs            # removes, and says how much
 *   node tools/jobs/clean-temp.mjs --show     # only says what it would remove
 *   node tools/jobs/clean-temp.mjs --days 7   # another age
 */
import { readdirSync, lstatSync, rmSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isProfile } from '../e2e/chrome-profile.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const DAYS = 2;
const attempt = f => { try { return f(); } catch (_) { return null; } };
const list = d => attempt(() => readdirSync(d)) || [];
const isDir = p => { const s = attempt(() => lstatSync(p)); return !!s && s.isDirectory(); };

/** The prefixes of the temp folders this repo makes: every script's name, and every mkdtemp prefix in its code. */
export function prefixes(root = ROOT) {
  const out = new Set();
  const walk = d => {
    for (const n of list(d)) {
      if (n === 'node_modules' || n.startsWith('.')) continue;
      const p = join(d, n);
      if (isDir(p)) { walk(p); continue; }
      if (!/\.(mjs|py)$/.test(n)) continue;
      out.add(basename(n).replace(/(\.test)?\.(mjs|py)$/, ''));
      const text = attempt(() => readFileSync(p, 'utf8')) || '';
      for (const m of text.matchAll(/mkdtemp(?:Sync)?\([^\n]*?['"`/]([A-Za-z0-9][A-Za-z0-9._-]*)-['"`]/g)) out.add(m[1]);
    }
  };
  for (const d of ['tools', 'marketing']) walk(join(root, d));
  return out;
}

/**
 * `game-Xy12Ab` → `game`, or null when the name is not mkdtemp's: six letters and digits, not all
 * lower case (`cup-tables` is a name someone chose; one mkdtemp name in 185 is left for looking like one).
 */
export const prefixOf = name => { const m = /^(.+)-([A-Za-z0-9]{6})$/.exec(name); return m && /[A-Z0-9]/.test(m[2]) ? m[1] : null; };

/** The size on disk and the newest write of everything under `p` (not following symlinks). */
export function measure(p) {
  let bytes = 0, newest = 0;
  const walk = q => {
    const s = attempt(() => lstatSync(q));
    if (!s) return;
    if (s.mtimeMs > newest) newest = s.mtimeMs;
    if (s.isDirectory()) for (const n of list(q)) walk(join(q, n));
    else bytes += (s.blocks ?? Math.ceil(s.size / 512)) * 512;
  };
  walk(p);
  return { bytes, newest };
}

/** The Chrome profiles under `dir`, up to `depth` levels down (a profile is not looked into). */
export function profilesIn(dir, depth = 3) {
  if (isProfile(dir)) return [dir];
  if (depth === 0) return [];
  return list(dir).map(n => join(dir, n)).filter(isDir).flatMap(p => profilesIn(p, depth - 1));
}

/**
 * What to remove from the temp folders `roots` (`whole`: the root where this repo's own folders
 * are removed whole). → [{ path, kind: 'folder' | 'profile', bytes }]
 */
export function plan({ roots, whole, ours = prefixes(), days = DAYS, now = Date.now(), uid = process.getuid?.() }) {
  const limit = now - days * 86400000;
  const out = [];
  for (const root of roots) {
    for (const name of list(root)) {
      const path = join(root, name);
      const s = attempt(() => lstatSync(path));
      if (!s || !s.isDirectory() || (uid != null && s.uid !== uid)) continue;
      const mine = root === whole && ours.has(prefixOf(name));
      const found = mine ? [] : profilesIn(path);
      if (!mine && !found.length) continue;
      const all = measure(path);
      if (all.newest > limit) continue;
      if (mine) out.push({ path, kind: 'folder', bytes: all.bytes });
      else for (const p of found) out.push({ path: p, kind: 'profile', bytes: measure(p).bytes });
    }
  }
  return out;
}

const real = p => attempt(() => realpathSync(p)) || p;

function main(args) {
  const show = args.includes('--show');
  const days = Number(args[args.indexOf('--days') + 1]) > 0 && args.includes('--days') ? Number(args[args.indexOf('--days') + 1]) : DAYS;
  const whole = real(tmpdir());
  const roots = [...new Set([whole, real('/tmp')])];
  const todo = plan({ roots, whole, days });
  let bytes = 0, failed = 0;
  for (const t of todo) {
    if (show) console.log(`${t.kind}\t${Math.round(t.bytes / 1048576)} MB\t${t.path}`);
    else if (attempt(() => { rmSync(t.path, { recursive: true, force: true }); return true; })) bytes += t.bytes;
    else failed++;
    if (show) bytes += t.bytes;
  }
  const n = kind => todo.filter(t => t.kind === kind).length;
  console.log(`clean-temp: ${show ? 'would remove' : 'removed'} ${n('folder')} folders and ${n('profile')} Chrome profiles not written for ${days} days, ${(bytes / 1073741824).toFixed(1)} GB${failed ? `; ${failed} could not be removed` : ''}`);
  return failed ? 1 : 0;
}

if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) process.exit(main(process.argv.slice(2)));
