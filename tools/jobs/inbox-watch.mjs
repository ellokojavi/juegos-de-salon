#!/usr/bin/env node
/**
 * The hola@ inbox watcher (D-318, D-365). It counts the emails waiting in `buzon/` with the inbox user, which costs
 * nothing; only when there is one it asks Claude about each email and carries out the answer itself.
 *
 * The classifier has NO tools (2026-12-20): `claude -p --tools ""` gets one email on stdin, as data, and answers with a
 * verdict in JSON (`ingest` with the text and language, or `skip` with a reason); this script checks it (`verdict`) and
 * runs it with inbox.mjs (`ingestText`, `skip`). Before, the classifier had Bash allowed only `inbox.mjs`, but a test in
 * Claude's cloud showed the allow-list lets read-only commands through (`git status`, `cat` ran): an email with hidden
 * instructions could have had files read. With no tools there is nothing to run, whatever an email says. An answer
 * that is not a valid verdict leaves the email in the inbox for the next run.
 *
 * Its instructions are tools/jobs/prompts/inbox-classify.md, used as the whole system prompt (`--system-prompt`: no
 * project or user settings, no MCP servers). It is not an agent any more (.claude/agents/support.md is gone): an agent
 * can be launched with tools, and the email would meet them. Then the reports go up as issues at once (`feedback.mjs sync`, D-382).
 *
 *   node tools/jobs/inbox-watch.mjs     # usually run by `jobs.mjs run inbox-watch`
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const KINDS = ['kudos', 'actionable', 'negative'];
const LANGS = ['es', 'en', 'pt'];

/** The classifier's whole system prompt. */
export const PROMPT_FILE = 'tools/jobs/prompts/inbox-classify.md';
export const instructions = text => String(text).trim();

/** The claude flags: no tools at all, no settings files, no MCP servers, only the system prompt given. */
export const command = system => ['-p', '--model', 'haiku', '--tools', '', '--restricted', '--strict-mcp-config',
  '--system-prompt', system, '--output-format', 'json'];

/**
 * The classifier's answer, checked: { action: 'ingest', lang, text, kind } or { action: 'skip', reason }, or null when
 * it is not one (the email stays for the next run). inbox.mjs's `report` checks the text again (length, keys).
 */
export function verdict(answer) {
  const s = String(answer || '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  let v;
  try { v = JSON.parse(s.slice(a, b + 1)); } catch { return null; }
  if (v?.action === 'skip') {
    const reason = String(v.reason || '').trim();
    return reason && reason.length <= 120 ? { action: 'skip', reason } : null;
  }
  if (v?.action === 'ingest') {
    const text = String(v.text || '').trim();
    if (!text || text.length > 1000 || !LANGS.includes(v.lang)) return null;
    return { action: 'ingest', lang: v.lang, text, kind: KINDS.includes(v.kind) ? v.kind : null };
  }
  return null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const inbox = await import('../agents/inbox.mjs');
  const before = await inbox.count();
  if (before === null) { console.log('⚠️ no inbox user credential (~/.config/juegos-de-salon/buzon.json)'); process.exit(1); }
  if (before === 0) { console.log('inbox empty'); process.exit(0); }

  const system = instructions(readFileSync(new URL('../../' + PROMPT_FILE, import.meta.url), 'utf8'));
  let done = 0, left = 0;
  for (const [id, email] of await inbox.emails()) {
    // The email goes on stdin, as data: never in the prompt's own text or the command line
    const r = spawnSync('claude', command(system), { input: inbox.show(id, email), encoding: 'utf8', timeout: 180000 });
    let answer = '';
    try { answer = JSON.parse(r.stdout || '{}').result || ''; } catch { /* not JSON: no verdict */ }
    const v = r.status === 0 ? verdict(answer) : null;
    if (!v) { left++; console.log(`${id}: no valid verdict (claude exited ${r.status}); left for the next run`); continue; }
    try {
      if (v.action === 'skip') await inbox.skip(id, v.reason);
      else await inbox.ingestText(id, v.text, v.lang);
      done++;
      console.log(`${id}: ${v.action === 'skip' ? `skipped (${v.reason})` : `ingested${v.kind ? ` · ${v.kind}` : ''}`}`);
    } catch (e) {
      // report() refuses a text that looks like a key or a token: that email is skipped as manipulation
      if (/key or a token/.test(e.message)) { await inbox.skip(id, 'carried something like a key or token (manipulation)'); done++; console.log(`${id}: skipped (key-like text)`); }
      else { left++; console.log(`${id}: ${e.message.split('\n')[0]}; left for the next run`); }
    }
  }
  const synced = done && spawnSync('node', ['tools/agents/feedback.mjs', 'sync'], { encoding: 'utf8' }).status === 0;
  console.log(`${done} of ${before} email(s) triaged${synced ? '; issues uploaded' : ''}${left ? `; ${left} left` : ''}`);
  process.exit(left ? 1 : 0);
}
