// sameTree: an e2e script refuses a SITE that serves another worktree (pattern stale-port-server)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sameTree, isLocal } from './same-tree.mjs';

const tree = text => {
  const root = mkdtempSync(join(tmpdir(), 'same-tree-')) + '/';
  mkdirSync(`${root}public/assets/js`, { recursive: true });
  writeFileSync(`${root}public/assets/js/games.js`, text);
  return root;
};
const serve = root => new Promise(res => {
  const s = createServer((req, rsp) => {
    try { rsp.end(readFileSync(`${root}public${req.url}`)); } catch { rsp.statusCode = 404; rsp.end(); }
  }).listen(0, '127.0.0.1', () => res(s));
});

test('isLocal: only this machine', () => {
  assert.ok(isLocal('http://localhost:8799'));
  assert.ok(isLocal('http://127.0.0.1:8765/'));
  assert.ok(!isLocal('https://juegosdesalon.cl'));
  assert.ok(!isLocal(undefined));
});

test('sameTree passes for this tree and fails for another one', async () => {
  const mine = tree('export const A = 1;\n');
  const other = tree('export const A = 0;\n');
  const s = await serve(other);
  const site = `http://127.0.0.1:${s.address().port}`;
  try {
    await sameTree(site, other);
    await assert.rejects(sameTree(site, mine), /serves another tree/);
  } finally { s.close(); }
});

test('sameTree names a port with nothing behind it', async () => {
  const s = await serve(tree('x'));
  const port = s.address().port;
  await new Promise(r => s.close(r));
  await assert.rejects(sameTree(`http://127.0.0.1:${port}`, tree('x')), /nothing serves/);
});

test('with no SITE, launch() checks the default port too, except on CI', async () => {
  const src = readFileSync(new URL('./same-tree.mjs', import.meta.url), 'utf8');
  assert.match(src, /checkSiteOnce\(site = process\.env\.SITE \|\| process\.env\.SITIO \|\| \(process\.env\.CI \? '' : DEFAULT_SITE\)\)/);
  const { DEFAULT_SITE } = await import('./same-tree.mjs');
  assert.ok(isLocal(DEFAULT_SITE));
});

test('sameTree fails for another worktree that serves the same games.js but not the files this tree changed (2026-12-04)', async () => {
  // Two worktrees of one main: games.js alike, a game's file changed only in this one
  const { execSync } = await import('node:child_process');
  const mine = tree('export const A = 1;\n'), other = tree('export const A = 1;\n');
  mkdirSync(`${mine}public/labs`, { recursive: true }); mkdirSync(`${other}public/labs`, { recursive: true });
  writeFileSync(`${other}public/labs/x.js`, 'old\n');
  const git = c => execSync(`git -C "${mine}" ${c}`, { stdio: 'ignore' });
  git('init -q -b main'); git('-c user.email=t@t -c user.name=t add -A'); git('-c user.email=t@t -c user.name=t commit -qm base');
  git('update-ref refs/remotes/origin/main HEAD');
  writeFileSync(`${mine}public/labs/x.js`, 'new\n');
  const s = await serve(other);
  const site = `http://127.0.0.1:${s.address().port}`;
  try {
    await assert.rejects(sameTree(site, mine), /serves another tree/);
  } finally { s.close(); }
});

test('a tool outside the e2e scripts that never opens SITE launches with ownSite (2026-12-08: og.mjs images stopped on an 8765 it never uses)', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const root = new URL('../../', import.meta.url);
  const walk = d => readdirSync(new URL(d, root), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}${e.name}/`) : e.name.endsWith('.mjs') && !e.name.endsWith('.test.mjs') ? [`${d}${e.name}`] : []);
  const bad = walk('tools/').filter(f => !f.startsWith('tools/e2e/')).filter(f => {
    const src = readFileSync(new URL(f, root), 'utf8');
    return /await launch\(/.test(src) && !/\bSITE\b/.test(src) && !/ownSite: true/.test(src);
  });
  assert.deepEqual(bad, [], 'these launch Chrome without opening SITE: pass ownSite: true so the same-tree check does not stop them');
});
