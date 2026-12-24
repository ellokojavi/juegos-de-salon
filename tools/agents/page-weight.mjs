/**
 * What each page a player opens downloads before it can be used, and its budget in docs/page-weight.json
 * (D-653): its HTML, its stylesheets, its scripts and everything they import statically, gzipped. What an
 * import() brings later is not counted, nor images, fonts, or what comes from another site (Firebase's library).
 *
 *   node tools/agents/page-weight.mjs                          (every page: KB now, its budget, what comes later)
 *   node tools/agents/page-weight.mjs <page>                   (its files, the heaviest first: `home`, `hangman/`…)
 *   node tools/agents/page-weight.mjs record <page…|over> "why"  (a budget up on purpose, or a new page's first one;
 *                                                               `over` is every page over its budget)
 *   node tools/agents/page-weight.mjs sync                     (budgets down to today's weight, where a page shrank;
 *                                                               and out the pages that are gone)
 *
 * page-weight.test.mjs fails when a page weighs ALLOWANCE more than its budget, and asks for `sync` when it weighs
 * that much less. The allowance is the larger of 4 KB and 1.5 %: of the 60 merges to the site before 2026-12-24 the
 * usual one added under 1 KB to a page and one passed it (Drift, +7.4 KB). It also covers what gzip changes from one
 * computer to another (well under 1 %). The files are read as git has them: the import map and the ?h= that
 * tools/release/set-version.py stamps on the published copy are taken out if they are there
 * (the map alone adds about 8 KB to every published page).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageFiles } from './import-graph.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = join(ROOT, 'public');
export const BUDGET = 'docs/page-weight.json';
const ALLOWANCE = { bytes: 4096, share: 0.015 };
export const allowance = bytes => Math.max(ALLOWANCE.bytes, Math.round(bytes * ALLOWANCE.share));
export const kb = bytes => `${(bytes / 1024).toFixed(1)} KB`;

/** The pages measured: the home page, every game open or coming (C-21) but those of the lab and La Bodega, and the player's own. */
export async function pages() {
  const { ALL_GAMES } = await import('../../public/assets/js/games.js');
  const games = ALL_GAMES.filter(g => g.path && !g.labs && !g.bodega && !g.path.startsWith('labs/')).map(g => g.path);
  return ['home', ...new Set(games), 'profile/', 'records/', 'today/'];
}

/** A file as git has it: without what the release stamps on the published copy. */
export const unstamped = (text, file) => (!/\.html$/.test(file) ? text : text
  .replace(/\s*<script type="importmap"[\s\S]*?<\/script>/, '').replace(/\n\s*<meta name="release-what"[^>]*>/, '')
  .replace(/(<meta name="release" content=")[^"]*/, '$1').replace(/\?h=[0-9a-f]{8}(?=")/g, '').replace(/v\d+\.\d+\.\d+ ·/g, 'v ·'));

const sizes = new Map();
/** The gzipped bytes of a site file, at a fixed level. */
function weigh(file) {
  if (!sizes.has(file)) sizes.set(file, gzipSync(unstamped(readFileSync(join(SITE, file), 'utf8'), file), { level: 9 }).length);
  return sizes.get(file);
}
const sum = files => files.reduce((n, f) => n + weigh(f), 0);

/** A page now: `{ bytes, files: { path: bytes }, later }` (`later`: the bytes its import() may bring). */
export function measure(page) {
  const { now, later } = pageFiles(SITE, page === 'home' ? '' : page);
  return { bytes: sum(now), files: Object.fromEntries(now.map(f => [f, weigh(f)])), later: sum(later) };
}
export async function measureAll() {
  return Object.fromEntries((await pages()).filter(p => existsSync(join(SITE, p === 'home' ? '' : p, 'index.html'))).map(p => [p, measure(p)]));
}

/* The budget file: `pages[page] = { bytes, why, like | files }` and the size of every file when it was last recorded.
   Most games share one shell, so a page with the same files as another says `like` it instead of listing them */
export const readBudget = () => JSON.parse(readFileSync(join(ROOT, BUDGET), 'utf8'));
const own = page => (page === 'home' ? 'index.html' : `${page}index.html`);
/** The files a page had when it was recorded, its own HTML included. */
export function recordedFiles(budget, page) {
  const p = budget.pages[page];
  return p ? [own(page), ...(p.files || budget.pages[p.like]?.files || [])] : [];
}

/** The budget with these pages set to what they weigh now. */
export function withPages(budget, now, list, why) {
  const files = Object.fromEntries(Object.keys(budget.pages).map(p => [p, recordedFiles(budget, p).slice(1)]));
  const next = { ...budget, files: { ...budget.files }, pages: { ...budget.pages } };
  for (const p of list) {
    next.pages[p] = { bytes: now[p].bytes, ...(why ? { why } : budget.pages[p]?.why ? { why: budget.pages[p].why } : {}) };
    files[p] = Object.keys(now[p].files).filter(f => f !== own(p)).sort();
    Object.assign(next.files, now[p].files);
  }
  return packed(next, files);
}

/** Lists written once: the first page with a set of files keeps it. Sizes of files no page has go. */
function packed(budget, files) {
  const out = { ...budget, pages: {} }, first = new Map(), used = new Set();
  for (const p of Object.keys(budget.pages).sort()) {
    const { bytes, why } = budget.pages[p], key = files[p].join('\n');
    out.pages[p] = { bytes, ...(why ? { why } : {}), ...(first.has(key) ? { like: first.get(key) } : { files: files[p] }) };
    if (!first.has(key)) first.set(key, p);
    for (const f of [own(p), ...files[p]]) used.add(f);
  }
  out.files = Object.fromEntries(Object.entries(budget.files).filter(([f]) => used.has(f)).sort(([a], [b]) => (a < b ? -1 : 1)));
  return out;
}

/** What the test says of every page: `over`, `under`, `missing` (no budget yet) and `gone`. */
export function compare(budget, now) {
  const out = { over: [], under: [], missing: [], gone: Object.keys(budget.pages).filter(p => !now[p]) };
  for (const [p, { bytes }] of Object.entries(now)) {
    const b = budget.pages[p]?.bytes;
    if (b === undefined) out.missing.push(p);
    else if (bytes > b + allowance(b)) out.over.push(p);
    else if (bytes < b - allowance(b)) out.under.push(p);
  }
  return out;
}

/** Why a page weighs more than recorded: the files that grew or came, the biggest first. */
export function growth(budget, page, { files }) {
  const had = new Set(recordedFiles(budget, page));
  return Object.entries(files).map(([f, n]) => ({ f, by: had.has(f) ? n - (budget.files[f] ?? n) : n, came: !had.has(f) }))
    .filter(x => x.by > 0).sort((a, b) => b.by - a.by || (a.f < b.f ? -1 : 1));
}

/** The failure in words: pages with the same cause are told together (26 games share La Copa's shell). */
export function explain(budget, now, over) {
  const groups = new Map();
  for (const p of over) {
    const list = growth(budget, p, now[p]).slice(0, 8).map(x => `    ${x.came ? 'new ' : ''}${x.f}: +${kb(x.by)}`).join('\n');
    if (!groups.has(list)) groups.set(list, []);
    groups.get(list).push(p);
  }
  return [...groups].map(([list, ps]) => {
    const b = budget.pages[ps[0]].bytes, n = now[ps[0]].bytes;
    return `${ps.join(', ')}: ${kb(n)}, over its budget of ${kb(b)} by ${kb(n - b)} (${kb(allowance(b))} allowed). Since it was recorded:\n${list}\n`
      + '  Load it later with import() where the player does not need it at once. If the page is worth the bytes:\n'
      + `  node tools/agents/page-weight.mjs record ${ps.length > 3 ? 'over' : ps.join(' ')} "why"`;
  }).join('\n');
}

const write = budget => {
  // One line a file and one a page's list, so two PRs seldom touch the same line
  const text = JSON.stringify(budget, null, 1).replace(/"files": \[[^\]]*\]/g, m => m.replace(/\n\s*/g, ' '));
  writeFileSync(join(ROOT, BUDGET), `${text}\n`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2), now = await measureAll();
  const budget = existsSync(join(ROOT, BUDGET)) ? readBudget() : { files: {}, pages: {} };
  if (cmd === 'record') {
    const why = args.pop(), list = args.length === 1 && args[0] === 'over' ? (c => [...c.over, ...c.missing])(compare(budget, now)) : args;
    const unknown = list.filter(p => !now[p]);
    if (!args.length || !why || now[why] || why === 'over' || unknown.length) {
      console.error(unknown.length ? `not a page: ${unknown.join(', ')} (one of: ${Object.keys(now).join(', ')})` : 'Usage: page-weight.mjs record <page…|over> "why it is worth the bytes"');
      process.exit(1);
    }
    write(withPages(budget, now, list, why));
    for (const p of list) console.log(`${p}: ${budget.pages[p] ? `${kb(budget.pages[p].bytes)} → ` : ''}${kb(now[p].bytes)}`);
  } else if (cmd === 'sync') {
    const { under, gone } = compare(budget, now);
    const left = { ...budget, pages: Object.fromEntries(Object.entries(budget.pages).filter(([p]) => !gone.includes(p))) };
    // A list another page points to (`like`) must not go with the page that held it
    const lists = Object.fromEntries(Object.keys(left.pages).map(p => [p, recordedFiles(budget, p).slice(1)]));
    write(withPages(packed(left, lists), now, under));
    console.log(under.length || gone.length ? `down: ${under.map(p => `${p} ${kb(budget.pages[p].bytes)} → ${kb(now[p].bytes)}`).join(', ') || 'none'}; gone: ${gone.join(', ') || 'none'}` : 'nothing to bring down');
  } else if (cmd && now[cmd]) {
    for (const [f, n] of Object.entries(now[cmd].files).sort((a, b) => b[1] - a[1])) console.log(`${kb(n).padStart(9)}  ${f}`);
    console.log(`${kb(now[cmd].bytes)} in ${Object.keys(now[cmd].files).length} files, and up to ${kb(now[cmd].later)} later`);
  } else if (cmd) { console.error(`not a page or a command: ${cmd}`); process.exit(1); }
  else for (const [p, m] of Object.entries(now).sort((a, b) => b[1].bytes - a[1].bytes)) console.log(`${kb(m.bytes).padStart(9)}  ${p.padEnd(16)} budget ${budget.pages[p] ? kb(budget.pages[p].bytes) : 'none'}, up to ${kb(m.later)} later`);
}
