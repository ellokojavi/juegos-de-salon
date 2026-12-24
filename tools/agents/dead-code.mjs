/**
 * Dead code only goes down (D-656): exports of the site's JavaScript that nothing uses, and
 * site files nothing loads. What is left on purpose sits in docs/dead-code-debt.json with its reason.
 *
 *   node tools/agents/dead-code.mjs          (the dead exports and orphan files not in the list; exit 0)
 *   node tools/agents/dead-code.mjs --all    (the listed ones too)
 *
 * An export is dead when nothing names it outside its own declaration: not its module, not a file that imports
 * the module, not a test or a tool. Used only by a test is fine (pure functions are exported for their test), and
 * so is used only inside its module. It reads names, not scopes, and prefers missing a dead export to a false
 * alarm: a name in a trailing comment or a string counts as a use, and a module someone takes whole (`import * as
 * X`, `export *`, import() kept in a variable, a path written in a string or built with `${}`) has its names
 * looked for in the whole repo. Other people's libraries (public/assets/vendor/) and the games parked in La Bodega (public/labs/index.html, #bodega-juegos) are left
 * out: we do not maintain them. What they use still counts as used.
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DEBT = 'docs/dead-code-debt.json';
export const readDebt = () => JSON.parse(readFileSync(join(ROOT, DEBT), 'utf8')).entries;

const isTest = f => /\.test\.m?js$/.test(f);
const isSiteCode = f => /^public\/.*\.m?js$/.test(f) && !isTest(f) && !f.startsWith('public/assets/vendor/');
const NAME = '[A-Za-z_$][\\w$]*';

/** Without its comments: whole-line `//` ones and blocks that open a line. The rest stay, and count as uses. */
export const strip = src => src.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, '').replace(/^[ \t]*\/\/.*$/gm, '');

/** The names a `const` declares, from just after the keyword: `a = 1, b = 2;` or `{ a, b: c } = x`. */
function declared(code, from) {
  const names = [];
  let depth = 0, want = true;
  if (/^\s*[{[]/.test(code.slice(from, from + 20))) {
    const body = code.slice(from).match(/^\s*[{[]([^\]}]*)[\]}]/)?.[1] || '';
    return [...body.matchAll(new RegExp(`(?:${NAME}\\s*:\\s*)?(${NAME})\\s*(?:=[^,]*)?(?:,|$)`, 'g'))].map(m => m[1]);
  }
  for (let i = from; i < code.length; i++) {
    const c = code[i];
    if (want) {
      const m = code.slice(i, i + 80).match(new RegExp(`^\\s*(${NAME})`));
      if (!m) break;
      names.push(m[1]); i += m[0].length - 1; want = false;
    } else if (c === '\'' || c === '"' || c === '`') {
      // A string: skipped whole, so what it holds is not read as code
      for (i++; i < code.length && code[i] !== c; i++) if (code[i] === '\\') i++;
    } else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (--depth < 0) break; }
    else if (depth === 0 && c === ',') want = true;
    // The statement ends at its `;`, or at a line that starts another one
    else if (depth === 0 && (c === ';' || (c === '\n' && /^\s*(export|import|const|let|function|class|async)\b/.test(code.slice(i + 1, i + 40))))) break;
  }
  return names;
}

/** What a module exports: [{ name, own }], `own` the name it has inside (another one with `as`). A default is left out. */
export function exportsOf(code) {
  const out = [];
  for (const m of code.matchAll(/^[ \t]*export\s+(?:async\s+)?(function\s*\*?|class|const|let|var)(?=[\s{[])/gm)) {
    const at = m.index + m[0].length;
    const names = /^(function|class)/.test(m[1]) ? [code.slice(at).match(new RegExp(`^\\s*(${NAME})`))?.[1]] : declared(code, at);
    out.push(...names.filter(Boolean).map(name => ({ name, own: name })));
  }
  for (const m of code.matchAll(/^[ \t]*export\s*\{([^}]*)\}/gm)) {
    for (const part of m[1].split(',')) {
      const p = part.replace(/\/\/.*$/gm, '').trim().match(new RegExp(`^(${NAME})(?:\\s+as\\s+(${NAME}))?$`));
      if (p && (p[2] || p[1]) !== 'default') out.push({ name: p[2] || p[1], own: p[1] });
    }
  }
  for (const m of code.matchAll(new RegExp(`^[ \\t]*export\\s*\\*\\s*as\\s+(${NAME})`, 'gm'))) out.push({ name: m[1], own: m[1] });
  return out;
}

const mentions = (code, name) => code.split(new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`)).length - 1;

/** The paths a file names, resolved to repo files: { target, whole } (`whole`: not a plain list of names). */
export function linksOf(file, code, all) {
  const out = [], dir = posix.dirname(file);
  const resolve = spec => {
    const path = spec.replace(/[?#].*$/, '');
    return [posix.join(dir, path), posix.join('public', path), posix.join(path), path.replace(/^.*?(public|tools)\//, '$1/')].find(p => all.has(p));
  };
  const plain = new Set();
  // import { a, b as c } from './x.js'; export { a } from './x.js'; import './x.js'
  for (const m of code.matchAll(/(?:^|[;>\n])\s*(?:import|export)\s*(?:(\{[^}]*\})\s*from\s*)?(['"])([^'"\n]+)\2/g)) {
    const target = resolve(m[3]);
    if (target) { out.push({ target, whole: false }); plain.add(m.index + m[0].length); }
  }
  // import('./x.js').then(({ a }) => …), const { a } = await import('./x.js'), (await import('./x.js')).a: the
  // names are written in this file too, but the module may also be kept whole, so only the first two are plain
  for (const m of code.matchAll(/(?:(\{[^{}]*\})\s*=\s*await\s+)?\bimport\(\s*(['"])([^'"\n]+)\2\s*\)(\s*\.then\(\s*(?:async\s*)?\(\s*\{)?/g)) {
    const target = resolve(m[3]);
    if (!target || !(m[1] || m[4])) continue;
    out.push({ target, whole: false }); plain.add(m.index + m[0].length); plain.add(code.indexOf(m[2] + m[3] + m[2], m.index) + m[3].length + 2);
  }
  // Any other path to a script: a namespace, a list of modules, a <script src>
  for (const m of code.matchAll(/(['"`])([^'"`\n]*?\.m?js)(?:\?[^'"`\n]*)?\1/g)) {
    if (plain.has(m.index + m[0].length)) continue;
    if (m[2].includes('${')) {
      const end = m[2].slice(m[2].lastIndexOf('}') + 1);
      for (const f of all) if (isSiteCode(f) && f.endsWith(end || '.js')) out.push({ target: f, whole: true });
    } else { const target = resolve(m[2]); if (target) out.push({ target, whole: true }); }
  }
  return out;
}

/** The dead exports and the orphan files of a set of sources, a Map of repo path → text. */
export function analyse(sources, { parked = [], loaded = [] } = {}) {
  const code = new Map([...sources].map(([f, s]) => [f, /\.m?js$/.test(f) ? strip(s) : s]));
  const all = new Set(code.keys()), words = new Map();
  const names = f => { if (!words.has(f)) words.set(f, new Set(code.get(f).match(/[\w$]+/g))); return words.get(f); };
  const users = new Map(), whole = new Set(), loads = new Set(loaded);
  for (const [f, c] of code) for (const { target, whole: w } of linksOf(f, c, all)) {
    if (target === f) continue;
    if (!users.has(target)) users.set(target, new Set());
    users.get(target).add(f);
    if (w) whole.add(target);
    if (f.startsWith('public/') && !isTest(f)) loads.add(target);
  }
  const here = f => isSiteCode(f) && !parked.some(d => f.startsWith(d));
  const dead = [];
  for (const f of [...all].filter(here).sort()) {
    const mine = code.get(f), from = whole.has(f) ? [...all].filter(o => o !== f) : [...(users.get(f) || [])];
    for (const { name, own } of exportsOf(mine)) {
      // In its own module: more than the declaration (and, renamed, more than the export list)
      const listed = new RegExp(`^[ \\t]*export\\s*\\{[^}]*\\}(\\s*from[^\\n]*)?`, 'gm');
      const inside = mentions(mine.replace(listed, ''), own);
      const alias = new RegExp(`^[ \\t]*export\\s*\\{[^}]*(?<![\\w$])${own.replace(/\$/g, '\\$')}(?![\\w$])`, 'm').test(mine);
      const needs = alias && inside === 0 ? 0 : 1;   // a re-export declares nothing here
      if (inside > needs) continue;
      if (from.some(o => names(o).has(name))) continue;
      dead.push(`${f} ${name}`);
    }
  }
  const orphans = [...all].filter(here).filter(f => !loads.has(f)).sort();
  return { dead, orphans };
}

const git = (...a) => execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', ...a], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
/** The lab games parked in La Bodega, by the cards of its list. */
export function parkedFolders(html) {
  const a = html.indexOf('id="bodega-juegos"'), b = html.indexOf('id="bodega-mejoras"');
  return [...new Set([...html.slice(a, b).matchAll(/href="(?:\.\/|\/labs\/)?([\w-]+)\//g)].map(m => `public/labs/${m[1]}/`))];
}

export function repo() {
  const files = git('*.js', '*.mjs', '*.html', '*.py', '*.yml', '.claude/*').filter(f => !f.startsWith('docs/'));
  const sources = new Map();
  for (const f of files) try { sources.set(f, readFileSync(join(ROOT, f), 'utf8')); } catch { /* deleted, not yet committed */ }
  return analyse(sources, { parked: parkedFolders(sources.get('public/labs/index.html')) });
}

/** What the list and the repo do not agree on: `added` (new dead code), `stale` (used again, or gone), `unreasoned`. */
export function gate({ dead, orphans }, entries) {
  const now = [...dead, ...orphans], listed = entries.map(e => e.what);
  return { added: now.filter(x => !listed.includes(x)), stale: listed.filter(x => !now.includes(x)), unreasoned: entries.filter(e => !e.reason).map(e => e.what) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = repo(), g = gate(found, readDebt());
  const show = process.argv.includes('--all') ? [...found.dead, ...found.orphans] : g.added;
  for (const x of show) console.log(x + (found.orphans.includes(x) ? '  (nothing loads this file)' : ''));
  console.log(`${found.dead.length} dead exports, ${found.orphans.length} files nothing loads; ${readDebt().length} listed in ${DEBT}${g.stale.length ? `; no longer dead, remove from the list: ${g.stale.join(', ')}` : ''}`);
}
