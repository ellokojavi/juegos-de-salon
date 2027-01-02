#!/usr/bin/env node
/**
 * The repository's Actions policy (#2229, docs/LANES.md): since 2026-12-02 GitHub blocks
 * `pull_request_target` on a public repository with no policy of its own, and the policy that allows
 * it is an allowlist of events, so a workflow on an event it does not list fails to start, silently
 * (`startup_failure`, no log). `actions-policy.json` is the policy as it is on GitHub;
 * `actions-policy.test.mjs` fails when a workflow uses an event the file does not allow.
 *
 *   node tools/agents/actions-policy.mjs events   # the events the workflows use, and any the policy lacks
 *   node tools/agents/actions-policy.mjs diff     # the file against the policy on GitHub
 *   node tools/agents/actions-policy.mjs apply    # writes the file's policy to GitHub (an owner's token)
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const REPO = 'ellokojavi/juegos-de-salon';
const API = ['-H', 'X-GitHub-Api-Version: 2026-03-10'];
export const POLICY = join(ROOT, 'tools', 'agents', 'actions-policy.json');
const WORKFLOWS = join(ROOT, '.github', 'workflows');

/** The events a workflow file's `on:` names: the block form (`on:` then indented keys) or the inline one. */
export function events(yaml) {
  const inline = yaml.match(/^on:[ \t]*(\S.*)$/m);
  // `on: push` or `on: [push, pull_request]`, a trailing comment dropped
  if (inline) return inline[1].replace(/#.*$/, '').replace(/[[\]]/g, '').split(/[,\s]+/).filter(Boolean);
  const block = yaml.match(/^on:[ \t]*\n((?:[ \t]+.*\n|[ \t]*\n)*)/m);
  if (!block) return [];
  const indent = block[1].match(/^([ \t]+)\S/m)?.[1] ?? '  ';
  return [...block[1].matchAll(new RegExp(`^${indent}([a-z_]+):?`, 'gm'))].map(m => m[1]);
}

/** Every workflow file and its events. */
export const workflows = (dir = WORKFLOWS) => readdirSync(dir).filter(f => /\.ya?ml$/.test(f))
  .map(f => ({ file: f, events: events(readFileSync(join(dir, f), 'utf8')) }));

export const allowed = (policy = JSON.parse(readFileSync(POLICY, 'utf8'))) =>
  policy.rules.find(r => r.type === 'restrict_action_events')?.parameters.allowed_events ?? [];

/** The workflow events the policy does not allow: `[{ file, event }]`. */
export const missing = (wfs = workflows(), ok = allowed()) =>
  wfs.flatMap(w => w.events.filter(e => !ok.includes(e)).map(event => ({ file: w.file, event })));

const api = (...args) => execFileSync('gh', ['api', ...API, ...args], { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
const body = p => ({ name: p.name, enforcement: p.enforcement, conditions: p.conditions, rules: p.rules });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2];
  const file = JSON.parse(readFileSync(POLICY, 'utf8'));
  if (cmd === 'events') {
    for (const w of workflows()) console.log(`${w.file}: ${w.events.join(', ')}`);
    const m = missing();
    console.log(m.length ? `\nNot allowed by the policy: ${m.map(x => `${x.event} (${x.file})`).join(', ')}` : '\nThe policy allows every event.');
    process.exit(m.length ? 1 : 0);
  } else if (cmd === 'diff') {
    const live = JSON.parse(api(`repos/${REPO}/actions/policies/${file.id}`));
    const a = JSON.stringify(body(file)), b = JSON.stringify(body(live));
    console.log(a === b ? 'Same as GitHub.' : `Differs.\nfile:   ${a}\nGitHub: ${b}`);
    process.exit(a === b ? 0 : 1);
  } else if (cmd === 'apply') {
    execFileSync('gh', ['api', '-X', 'PUT', ...API, `repos/${REPO}/actions/policies/${file.id}`, '--input', '-'], { input: JSON.stringify(body(file)), stdio: ['pipe', 'inherit', 'inherit'] });
  } else {
    console.error('usage: actions-policy.mjs events | diff | apply');
    process.exit(2);
  }
}
