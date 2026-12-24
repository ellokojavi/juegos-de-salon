/**
 * What a page of the site brings with it, read from its files: the modules reached by static imports, and
 * apart the ones an import() brings later. Used by page-weight.mjs and public/home-preload.test.mjs.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

// The static imports only: a dynamic import() is loaded later on purpose
const STATIC = /(?:^|\n|;)\s*(?:import|export)\s(?:[^;'"()]*?from\s*)?['"](\.[^'"?]+\.m?js)['"]/g;
const LAZY = /\bimport\(\s*['"](\.[^'"?]+\.m?js)['"]\s*\)/g;
const read = new Map();
const source = f => { if (!read.has(f)) read.set(f, readFileSync(f, 'utf8')); return read.get(f); };

/** The modules a text (a module, or the inline scripts of a page in folder `dir`) imports: `{ now, later }`, absolute paths. */
export function importsIn(text, dir) {
  const pick = re => [...text.matchAll(re)].map(m => resolve(dir, m[1]));
  return { now: pick(STATIC), later: pick(LAZY) };
}

/** Every module reached from `roots` by static imports, relative to `site`, in the order they are found. */
export function graph(site, roots, { lazy = false } = {}) {
  const seen = new Set(), queue = roots.map(r => resolve(site, r));
  while (queue.length) {
    const f = queue.shift();
    if (seen.has(f) || !existsSync(f)) continue;
    seen.add(f);
    const { now, later } = importsIn(source(f), dirname(f));
    queue.push(...now, ...(lazy ? later : []));
  }
  return [...seen].map(f => relative(site, f));
}

/**
 * What the page at `path` (`hangman/`, '' the home page) loads before it can be used: `now`, its HTML, stylesheets,
 * scripts and their static imports; `later`, what the import() in them bring when they are asked for.
 */
export function pageFiles(site, path) {
  const file = join(path, 'index.html'), html = source(join(site, file)), dir = join(site, path);
  const urls = re => [...html.matchAll(re)].map(m => m[1].replace(/\?.*/, '')).filter(u => !/^([a-z]+:|\/\/)/.test(u))
    .map(u => relative(site, u.startsWith('/') ? join(site, u) : resolve(dir, u)));
  const tag = (name, attr) => new RegExp(`<${name}\\b(?=[^>]*\\b${attr})[^>]*\\b(?:href|src)="([^"]+)"`, 'g');
  const inline = [...html.matchAll(/<script\b(?![^>]*\bsrc=)(?![^>]*json)[^>]*>([\s\S]*?)<\/script>/g)].map(m => importsIn(m[1], dir));
  const roots = [...urls(tag('script', 'src=')), ...urls(tag('link', 'rel="modulepreload"')), ...inline.flatMap(i => i.now).map(f => relative(site, f))];
  const now = [file, ...urls(tag('link', 'rel="stylesheet"')), ...graph(site, roots)];
  const later = graph(site, [...roots, ...inline.flatMap(i => i.later).map(f => relative(site, f))], { lazy: true });
  return { now: [...new Set(now)], later: later.filter(f => !now.includes(f)) };
}
