/**
 * What a script's Chrome profile keeps once its Chrome has closed (D-636).
 *
 * Every Chrome that `launch` opens downloads the browser's own components into its profile on the
 * first run (the optimization models, the component and extension caches, a text-to-speech engine,
 * the certificate lists: 100 to 200 MB) and fills the page caches. Nothing read them again, and
 * nothing deleted them: in five weeks the Mac mini's temp folders held 77 GB of them and its disk
 * was full (2026-12-04). So when a Chrome closes, its profile is slimmed to what a later run with
 * the same profile reads: the stored data in `Default/` (localStorage, IndexedDB, cookies), minus
 * the caches `launch` already deletes before reusing a profile.
 *
 * A keep-list, not a list of what to delete: the next Chrome version's new component is removed
 * without anyone adding its name here.
 */
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** What stays at the profile's top level. Everything else there Chrome downloads or writes again. */
export const KEEP = ['Default', 'Local State', 'Last Version', 'First Run'];
/** The caches inside `Default/`: copies of the pages, never the player's stored data. */
export const CACHES = ['Cache', 'Code Cache', 'Service Worker', 'GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache'];

/** Is this folder a Chrome profile (a `--user-data-dir`)? */
export const isProfile = dir => existsSync(join(dir, 'Local State')) && existsSync(join(dir, 'Default'));

const remove = p => { try { rmSync(p, { recursive: true, force: true }); } catch (_) { /* a helper process still writing: the daily clean-temp job takes it */ } };

/**
 * Slims the profile in `dir`; `out` is the script's output folder. Returns whether it did.
 * A profile that is the output folder itself would hold the screenshots too: only its caches go.
 */
export function slim(dir, out = null) {
  if (!dir || !isProfile(dir)) return false;
  if (!out || resolve(dir) !== resolve(out)) {
    for (const name of readdirSync(dir)) if (!KEEP.includes(name)) remove(join(dir, name));
  }
  for (const name of CACHES) remove(join(dir, 'Default', name));
  return true;
}
