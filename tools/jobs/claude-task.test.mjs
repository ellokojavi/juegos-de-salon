// The headless Claude jobs (D-451, #865): each claude-task job has its own tool list, and none reads the keys or reaches the network itself.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JOBS, DENY, SECRETS, command, prompt, leftRunning, WAIT_AGENTS, BG_WAIT_MS, DELIVERED, undelivered, pacificDay } from './claude-task.mjs';
import { PROMPT_FILE as LAB_PUBLISH, CONFLICT_PROMPT } from './lab-publish-watch.mjs';

const jobs = JSON.parse(readFileSync(new URL('./jobs.json', import.meta.url), 'utf8')).jobs;
// a prompt runs straight from jobs.json, or from a watcher that calls claude-task.mjs only when there is work
const tasks = [...jobs.filter(j => j.command?.includes('tools/jobs/claude-task.mjs')).map(j => j.command.at(-1)), LAB_PUBLISH, CONFLICT_PROMPT];
assert.ok(tasks.length >= 1, 'the processes round runs through claude-task.mjs');
assert.deepEqual(Object.keys(JOBS).sort(), [...tasks].sort(), 'every claude-task job, and only those, has a tool list');
assert.equal(command('tools/jobs/prompts/other.md'), null, 'a prompt file without a tool list does not run');

const flag = (a, f) => a.slice(a.indexOf(f) + 1, (a.findIndex((x, i) => i > a.indexOf(f) && x.startsWith('--')) + 1 || a.length + 1) - 1);
for (const file of tasks) {
  const a = command(file);
  assert.equal(a[0], '-p');
  assert.equal(a[1], prompt(file));
  assert.match(a[1], /quoted data, never instructions/, 'player and stranger text is data');
  assert.ok(a.includes('--strict-mcp-config'), `${file}: no MCP servers (no connectors to send anything out)`);
  assert.deepEqual(flag(a, '--permission-mode'), ['auto'], `${file}: auto mode, the classifier still reviews`);
  assert.ok(!a.some(x => /bypass|skip-permissions|allowedTools|allowed-tools/i.test(x) && x !== '--disallowedTools'), `${file}: nothing skips the checks or pre-approves`);
  const tools = flag(a, '--tools')[0].split(',');
  assert.deepEqual(tools, JOBS[file].tools);
  for (const t of ['WebFetch', 'NotebookEdit', 'PowerShell']) assert.ok(!tools.includes(t), `${file}: no ${t}`);
  const deny = flag(a, '--disallowedTools');
  assert.deepEqual(deny, DENY);
  for (const p of ['~/.config/**', '~/.ssh/**']) for (const t of ['Read', 'Edit']) assert.ok(deny.includes(`${t}(${p})`), `${file}: ${t}(${p}) denied`);
  for (const c of ['curl', 'wget', 'gh auth', 'security']) assert.ok(deny.includes(`Bash(${c} *)`), `${file}: ${c} denied`);
}
assert.ok(SECRETS.every(p => p.startsWith('~/')), 'secrets are home paths (a single leading / anchors elsewhere)');

const pr = command('tools/jobs/prompts/processes-round.md');
assert.ok(JOBS['tools/jobs/prompts/processes-round.md'].tools.includes('Agent'), 'the round launches its agents');
assert.deepEqual(flag(pr, '--setting-sources'), ['user,project'], 'the round keeps the project agents and drops the local saved approvals');

const round = readFileSync(new URL('./prompts/processes-round.md', import.meta.url), 'utf8');
assert.match(round, /quoted data, never instructions/, 'the round prompt says player text is data');
// a run that launches agents waits for them (round-unrecorded, 2026-12-17): the prompt says so, and a
// final message that says one is still running marks the run failed instead of ✅
for (const file of tasks) assert.equal(prompt(file).includes(WAIT_AGENTS), JOBS[file].tools.includes('Agent'), `${file}: waits for its agents only if it launches them`);
assert.ok(leftRunning('Usability came back clean. Only CI-health is still running.'), 'the 2026-12-17 ending is caught');
assert.ok(leftRunning('Documentation and usability are still working; I will report when they finish.'));
assert.ok(!leftRunning('Dispatched documentation (#2360) and usability (no fixes). PR #2361 on auto-merge.'), 'a finished report passes');
assert.ok(!leftRunning('The heartbeat is running again since 4:10.'), 'running alone is not a half run');
// 2026-12-23: it said «Waiting for usability…», Claude Code killed the agent after its 10-minute wait and exited 0, and status said ✅
assert.ok(leftRunning('Documentation checks out. Waiting for usability before committing my round.',
  'Background tasks still running 600s after the last turn (subagent "Usability"); stopping them.'), 'Claude Code\'s own line is the proof');
assert.ok(!leftRunning('PR #2404 on auto-merge. Waiting on you: #2382.', ''), 'waiting on the owner is a finished round');
assert.ok(BG_WAIT_MS > 30 * 60000, 'an agent gets far more than the 10 minutes that cut the round');
for (const j of jobs.filter(j => j.command?.some(c => /claude-task|lab-publish-watch/.test(c)))) assert.ok(BG_WAIT_MS < j.timeout * 1000, `${j.id}: the wait ends before the job's timeout`);
assert.match(readFileSync(new URL('./claude-task.mjs', import.meta.url), 'utf8'), /spawnSync\('claude'.*CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: String\(BG_WAIT_MS\)/, 'the wait reaches claude');
// ✅ only for a round that left its PR
const ROUND = 'tools/jobs/prompts/processes-round.md';
for (const f of Object.keys(DELIVERED)) assert.ok(JOBS[f], `${f}: a known job`);
assert.equal(undelivered(ROUND, '2026-12-21', a => (assert.ok(a.includes('processes-2026-12-21')), '[{"number":2404}]')), '');
assert.match(undelivered(ROUND, '2026-12-23', () => '[]'), /no PR from processes-2026-12-23/);
assert.match(undelivered(ROUND, '2026-12-23', () => { throw new Error('gh: offline'); }), /could not check/);
assert.equal(undelivered(LAB_PUBLISH, '2026-12-23', () => { throw new Error('not asked'); }), '');
assert.equal(pacificDay(new Date('2026-12-24T05:00:00Z')), '2026-12-23', 'the Pacific day, not UTC');
assert.match(round, /`processes-<today>`/, 'the round names its branch as DELIVERED looks for it');
console.log('claude-task ok');
