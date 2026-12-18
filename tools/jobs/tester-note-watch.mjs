#!/usr/bin/env node
/**
 * The tester notes' watcher (the owner, 2026-12-18: «que mire frecuentemente el tab de feedback para solucionar el
 * problema», option A of three), a `mac` job in tools/jobs/jobs.json, every 5 minutes. It asks
 * `tester-notes.mjs pending`, which costs nothing (no Claude), and only when a note from the «T» tab's
 * «📝 Nota de prueba» waits, it runs one headless Claude session through claude-task.mjs with
 * tools/jobs/prompts/tester-note.md: it claims the oldest note, fixes it in its own PR with auto-merge, and marks
 * the note done (or failed, with why). The PR's `Ver en:` line sends the owner's «✅ en vivo» notification when it
 * goes live (release.mjs, D-504). It runs here because the notes are read with the Firebase admin key, which
 * lives on this machine. One note per session: the next run takes the next one.
 *
 *   node tools/jobs/tester-note-watch.mjs     # usually run by `jobs.mjs run tester-note-watch`
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const PROMPT_FILE = 'tools/jobs/prompts/tester-note.md';

const node = (...args) => spawnSync('node', args, { encoding: 'utf8' });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pending = node('tools/agents/tester-notes.mjs', 'pending');
  if (pending.status === 3) { console.log('no notes waiting'); process.exit(0); }
  if (pending.status !== 0) { console.log(`❌ pending: ${(pending.stderr || pending.stdout).trim().slice(0, 300)}`); process.exit(1); }

  const r = node('tools/jobs/claude-task.mjs', PROMPT_FILE);
  console.log((r.stdout || '').trim());
  process.exit(r.status === 0 ? 0 : 1);
}
