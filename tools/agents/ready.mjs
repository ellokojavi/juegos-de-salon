// Is this branch ready to push? Every check a push needs, at once, and which file makes the PR test the
// whole site (D-660). PR #2476 took an hour for 23 minutes of work: its checks were found one after another,
// a rule in base.css asked for every script, and the push waited 35 minutes for the review agents.
//
//   node tools/agents/ready.mjs          # everything (commit first); a pass is remembered for the push guard
//   node tools/agents/ready.mjs scope    # only the test scope, also with work not committed: run it while building
//   node tools/agents/ready.mjs clock [minutes]   # in the background, when the review agents start: it ends when
//                                          their time is up, which wakes the session to close with what there is
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 });

/** How long the review agents get, together: about what `end-to-end` takes on GitHub meanwhile. */
export const REVIEW_MINUTES = 10;

/** `git diff`'s text for one file as GitHub gives a patch: from its first hunk, with no newline at the end. */
export function patchOf(diff) {
  const i = diff.search(/^@@ /m);
  return i < 0 ? '' : diff.slice(i).replace(/\n$/, '');
}

/** The changed site files that a third of the pages or more load whole, widest first: [{ file, pages }]. */
export function wide(files, graph, loads) {
  const pages = Object.values(graph);
  return files.filter(f => f.startsWith('public/') && !f.includes('#uses='))
    .map(f => ({ file: f, pages: pages.filter(c => loads(c, f.slice('public/'.length))).length }))
    .filter(w => w.pages * 3 >= pages.length).sort((a, b) => b.pages - a.pages);
}

const stampFile = root => execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-path', 'ready-stamp'], { cwd: root, encoding: 'utf8' }).trim();
const treeOf = root => execFileSync('git', ['rev-parse', 'HEAD^{tree}'], { cwd: root, encoding: 'utf8' }).trim();
/** Whether `ready.mjs` passed on exactly what HEAD holds in this worktree. */
export function isReady(root) {
  try { return readFileSync(stampFile(root), 'utf8').trim() === treeOf(root); } catch { return false; }
}

/** The PR's test scope as GitHub will read it (since-passed.mjs), from the working tree. */
async function scope() {
  const [{ narrowAll }, { noticeable }, { chosenJobs }, { siteGraph, loads }] = await Promise.all([
    import('../e2e/since-passed.mjs'), import('../e2e/inert.mjs'), import('../e2e/ci.mjs'), import('../e2e/affected.mjs')]);
  const base = git('merge-base', 'origin/main', 'HEAD').trim();
  const status = git('diff', '--name-status', '--no-renames', base).split('\n').filter(Boolean).map(l => l.split('\t'));
  const fresh = git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean);
  const list = [...status.map(([s, filename]) => ({ filename, status: s === 'M' ? 'modified' : 'added', patch: patchOf(git('diff', '-U3', base, '--', filename)) })),
    ...fresh.map(filename => ({ filename, status: 'added', patch: '' }))];
  const at = f => { try { return readFileSync(ROOT + f, 'utf8'); } catch { return null; } };
  const files = narrowAll(noticeable(list), new Map(list.map(p => [p.filename, p])), at);
  return { files, jobs: chosenJobs(files).length, all: chosenJobs().length, wide: wide(files, siteGraph(), loads) };
}

function tellScope({ jobs, all, wide: w }) {
  console.log(`Test scope: ${jobs} of ${all} end-to-end jobs`);
  for (const { file, pages } of w) console.log(`  ⚠ ${file} is loaded whole by ${pages} pages: if the change is for a few, move it to a file only they load (docs/TEST-SCOPE.md)`);
}

/** Runs a command; resolves { name, ok, out, s }. */
const task = (name, cmd, args, env = {}) => new Promise(done => {
  const t = Date.now(); let out = '';
  const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...env } });
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
  p.on('error', e => done({ name, ok: false, out: e.message, s: 0 }));
  p.on('close', code => done({ name, ok: code === 0, out, s: Math.round((Date.now() - t) / 1000) }));
});

const freePort = () => new Promise(done => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => done(port)); }); });

/** The touched covers measured on a server of this worktree. */
async function covers() {
  const { landings, unmeasured, readStamp } = await import('../e2e/landing-stamp.mjs');
  const files = git('diff', '--name-only', 'origin/main...HEAD').split('\n').filter(Boolean);
  const ids = unmeasured(files, await landings(), readStamp()).map(l => l.id);
  if (!ids.length) return { name: 'covers', ok: true, out: '', s: 0 };
  const port = await freePort();
  const server = spawn('python3', ['-m', 'http.server', String(port), '-d', 'public'], { cwd: ROOT, stdio: 'ignore' });
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(`http://localhost:${port}/`); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    return await task(`covers (${ids.join(', ')})`, 'node', ['tools/e2e/landing-fold.mjs', '--only', ids.join(',')], { SITE: `http://localhost:${port}` });
  } finally { server.kill(); }
}

/** The lines of a failed run worth reading. */
export const telling = out => {
  const lines = out.split('\n');
  const red = lines.filter(l => /✗|❌|^FAILED|AssertionError|^\+ {1,3}\S/.test(l));
  return (red.length ? red : lines.filter(l => l.trim())).slice(-25);
};

async function all() {
  if (git('status', '--porcelain').trim()) { console.error('Commit first: the check is for what the push will carry (ready.mjs scope reads work not committed).'); process.exit(1); }
  const [s, tests, measured] = await Promise.all([scope(), task('unit tests', 'node', ['tools/release/run-tests.mjs']), covers()]);
  tellScope(s);
  // After the covers, whose stamp it reads
  const { problems } = await import('./push-guard.mjs');
  const found = problems(ROOT);
  const results = [tests, measured, { name: 'push guard', ok: !found.length, out: found.map(f => `✗ ${f}`).join('\n'), s: 0 }];
  for (const r of results) {
    console.log(`${r.ok ? '✓' : '✗'} ${r.name}${r.s ? ` · ${r.s} s` : ''}`);
    if (!r.ok) console.log(telling(r.out).map(l => `    ${l}`).join('\n'));
  }
  if (results.some(r => !r.ok)) { console.log('\nNot ready: fix all of the above together, then run it once more.'); process.exit(1); }
  writeFileSync(stampFile(ROOT), treeOf(ROOT) + '\n');
  console.log(`\n✓ Ready. Push and open the PR now, before the review agents (D-660). Then start the agents its lane asks for, all in one message, and node tools/agents/ready.mjs clock in the background.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'scope') tellScope(await scope());
  else if (cmd === 'clock') {
    const m = Number(arg) || REVIEW_MINUTES;
    await new Promise(r => setTimeout(r, m * 60000));
    console.log(`⏰ ${m} minutes: ask every review agent still working to hand back what it has now, and go on without what it did not reach (D-660).`);
  } else await all();
}
