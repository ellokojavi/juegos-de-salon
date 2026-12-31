// The production secrets belong to the `production` environment, which only main can use: a job that reads
// one names that environment, and no workflow that runs a PR's code reads any (docs/MERGING.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { events } from './actions-policy.mjs';

const DIR = new URL('../../.github/workflows/', import.meta.url);
/** Read by preview.yml, which runs on PRs: a key that writes only the previews repo, so it stays apart. */
const ELSEWHERE = ['PREVIEWS_DEPLOY_KEY'];

/** The jobs of a workflow: `{ name, text }`. */
export function jobsOf(yaml) {
  const body = yaml.slice(yaml.search(/^jobs:/m)).split('\n').slice(1), out = [];
  for (const l of body) { const m = l.match(/^  ([\w-]+):\s*(#.*)?$/); if (m) out.push({ name: m[1], text: '' }); else if (out.length) out.at(-1).text += `${l}\n`; }
  return out;
}
const secretsIn = text => [...text.matchAll(/secrets\.([A-Z_]+)/g)].map(m => m[1]).filter(s => !ELSEWHERE.includes(s));

test('every job that reads a production secret names the environment, and none runs on a PR', () => {
  let seen = 0;
  for (const f of readdirSync(DIR).filter(f => /\.ya?ml$/.test(f))) {
    const yaml = readFileSync(new URL(f, DIR), 'utf8');
    assert.doesNotMatch(yaml, /secrets: inherit/, `${f}: name each secret`);
    for (const j of jobsOf(yaml)) {
      if (!secretsIn(j.text).length) continue;
      seen++;
      assert.match(j.text, /^    environment: production\b/m, `${f}, job ${j.name}: add \`environment: production\``);
      assert.ok(!events(yaml).some(e => e === 'pull_request' || e === 'pull_request_target'), `${f} runs on PRs and reads ${secretsIn(j.text)}: move that step to a workflow_run workflow, as visual-refs-commit.yml`);
    }
    assert.equal(secretsIn(yaml.slice(0, yaml.search(/^jobs:/m))).length, 0, `${f}: a secret outside its job`);
  }
  assert.ok(seen >= 15, `found only ${seen} jobs: the reader of the workflows is broken`);
});
