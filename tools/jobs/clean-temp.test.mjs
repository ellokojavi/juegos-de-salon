// Run: node tools/jobs/clean-temp.test.mjs
// The nightly cleaning of the temp folders (D-636): this repo's stale folders and stale Chrome profiles, nothing else.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, utimesSync, symlinkSync, rmSync, readdirSync, lstatSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { plan, prefixes, prefixOf, profilesIn, measure, DAYS } from './clean-temp.mjs';
import { jobs } from './jobs.mjs';

const base = mkdtempSync(join(tmpdir(), 'clean-temp-'));
const T = join(base, 'T'), TMP = join(base, 'tmp');
const DAY = 86400000, now = Date.now();
const file = p => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, 'x'.repeat(5000)); };
const profile = dir => { file(join(dir, 'Local State')); file(join(dir, 'Default/Preferences')); file(join(dir, 'component_crx_cache/a.crx')); };
/** Makes everything under `p` look written `days` ago. */
const age = (p, days) => {
  const t = new Date(now - days * DAY);
  const walk = q => { if (lstatSync(q).isDirectory()) for (const n of readdirSync(q)) walk(join(q, n)); utimesSync(q, t, t); };
  walk(p);
};

try {
  // The temp directory
  profile(join(T, 'game-Xy12Ab/p375')); file(join(T, 'game-Xy12Ab/cover-375.png')); age(join(T, 'game-Xy12Ab'), 5);       // ours, stale
  profile(join(T, 'game-Qw98Zx/p375')); age(join(T, 'game-Qw98Zx'), 5); file(join(T, 'game-Qw98Zx/now.png'));             // ours, one fresh file
  file(join(T, 'session-length-a1B2c3/x.json')); age(join(T, 'session-length-a1B2c3'), 3);                                  // a unit test's, stale
  file(join(T, 'com.apple.thing-Ab12Cd/x')); age(join(T, 'com.apple.thing-Ab12Cd'), 30);                                    // another program's
  file(join(T, 'cup-tables/notes.md')); age(join(T, 'cup-tables'), 30);                                                     // a name someone chose
  profile(join(T, 'playwright_chromiumdev_profile-Zz11Yy')); age(join(T, 'playwright_chromiumdev_profile-Zz11Yy'), 9);      // a profile, not ours by name
  // /tmp: names the agents choose
  profile(join(TMP, 'e2e-cup/p320')); profile(join(TMP, 'e2e-cup/deep/er/p390')); file(join(TMP, 'e2e-cup/cover-320.png')); file(join(TMP, 'e2e-cup/try.mjs')); age(join(TMP, 'e2e-cup'), 4);
  profile(join(TMP, 'today/p')); file(join(TMP, 'today/shot.png'));                                                         // fresh
  profile(join(TMP, 'too/deep/for/us/p')); age(join(TMP, 'too'), 9);                                                        // four levels down
  file(join(TMP, 'bare-plates-backup/a.png')); age(join(TMP, 'bare-plates-backup'), 40);                                    // no profile: not ours to judge
  profile(join(base, 'elsewhere/p')); age(join(base, 'elsewhere'), 9); symlinkSync(join(base, 'elsewhere'), join(TMP, 'link'));

  const ours = new Set(['game', 'session-length', 'cup']);
  const got = plan({ roots: [T, TMP], whole: T, ours, now }).map(t => `${t.kind} ${t.path.slice(base.length + 1)}`).sort();
  assert.deepEqual(got, [
    'folder T/game-Xy12Ab',
    'folder T/session-length-a1B2c3',
    'profile T/playwright_chromiumdev_profile-Zz11Yy',
    'profile tmp/e2e-cup/deep/er/p390',
    'profile tmp/e2e-cup/p320',
  ]);
  assert.ok(plan({ roots: [T, TMP], whole: T, ours, now }).every(t => t.bytes > 0), 'each one says its size');
  assert.deepEqual(plan({ roots: [T, TMP], whole: T, ours, now, days: 60 }), [], 'nothing is that old');
  assert.deepEqual(plan({ roots: [T], whole: T, ours, now, uid: 4242424 }), [], "another user's folders are not touched");
  assert.deepEqual(plan({ roots: [join(base, 'missing')], whole: T, ours, now }), []);

  assert.equal(prefixOf('game-Xy12Ab'), 'game');
  assert.equal(prefixOf('making-of-shots-0aB3dE'), 'making-of-shots');
  for (const n of ['cup-tables', 'game', 'game-Xy12', 'game-Xy12Ab7', 'usability-2026-12-04-screenshots']) assert.equal(prefixOf(n), null, n);
  assert.equal(profilesIn(join(TMP, 'e2e-cup')).length, 2);
  assert.ok(measure(join(TMP, 'e2e-cup')).bytes >= 5000 * 8);

  // The prefixes come from the repo itself: output() names a folder after its script, and each mkdtemp call names its own
  const p = prefixes();
  for (const name of ['game', 'venues', 'tournament', 'same-tree', 'session-length', 'weekly-report', 'making-of-shots', 'mq', 'launching', 'clean-temp', 'chrome-profile']) assert.ok(p.has(name), name);
  for (const name of ['com.apple', 'playwright_chromiumdev_profile', 'undefined', '']) assert.ok(!p.has(name), name);

  const job = jobs().find(j => j.id === 'clean-temp');
  assert.ok(job && job.where === 'mac' && job.at && job.command.includes('tools/jobs/clean-temp.mjs'), 'registered as a nightly job on the Mac mini');
  assert.equal(DAYS, 2);
  console.log('✓ clean-temp: stale folders of this repo and stale Chrome profiles, nothing else');
} finally {
  rmSync(base, { recursive: true, force: true });
}
