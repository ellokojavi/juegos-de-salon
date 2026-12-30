#!/usr/bin/env node
/**
 * Launched experiments whose gate is still in the code (📈, docs/flag-gates-debt.json). The owner launches a
 * feature by flipping its flag to *all*, with no PR (D-498), and "a later PR removes the gate" had no one to
 * write it: on 2026-12-24, 47 of them had been on for everyone for over 30 days (D-651). Every gate left is two versions of
 * a screen to keep, one of them seen by nobody. The backlog agent removes the oldest each week.
 *
 *   node tools/agents/flag-gates.mjs check   # the overdue gates, oldest first, with the files that hold them
 *   node tools/agents/flag-gates.mjs sync    # after removing a gate or launching a flag: brings the list and the games' docs up to date
 *   node tools/agents/flag-gates.mjs age     # the weekly cleanup only: also counts the days up to today
 *
 * No test looks at today's date, or every open PR would go red one morning with nobody touching anything: the days
 * count up to `asOf`, which only `age` moves, so the cleanup PR is the one that has to pay for the gates that came
 * of age, and rules.test.mjs refuses a count above the last one recorded.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FLAGS } from '../../public/assets/js/flag-list.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const DEBT = join(ROOT, 'docs/flag-gates-debt.json');
const REMOTE = 'https://juegos-de-salon-default-rtdb.firebaseio.com/flags.json';
/** Days a launched flag keeps its gate as an off switch before it is debt. */
export const GRACE = 30;

/** The flags a source asks for: `flag('x')`, `flagGuess('x')`, `X_FLAG = 'x'` and `flag: 'x'`. */
export const asked = source => [...source.matchAll(/(?:\bflag(?:Guess)?\(\s*|\b\w*FLAG\w*\s*=\s*|\bflag:\s*)(['"])([a-z0-9-]+)\1/g)].map(m => m[2]);

/** Each flag of `ids` still asked for in the site's code: { id: [files] }. */
export function gates(files, ids = Object.keys(FLAGS)) {
  const out = {};
  for (const [file, source] of files) for (const id of new Set(asked(source))) if (ids.includes(id)) (out[id] ||= []).push(file);
  return out;
}
const SKIP = /\.test\.m?js$|^public\/assets\/js\/(?:flags|flag-list)\.js$/;
export const siteFiles = () => execFileSync('git', ['ls-files', 'public/*.js', 'public/*.mjs', 'public/*.html'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 })
  .trim().split('\n').filter(f => !SKIP.test(f)).flatMap(f => { try { return [[f, readFileSync(join(ROOT, f), 'utf8')]]; } catch { return []; } });

const days = (from, to) => Math.floor((Date.parse(to) - Date.parse(from)) / 864e5);
/** The gates past their grace on `asOf`, oldest first. */
export const overdue = (launched, asOf) => Object.keys(launched).filter(id => days(launched[id], asOf) > GRACE)
  .sort((a, b) => launched[a].localeCompare(launched[b]) || a.localeCompare(b));

/** The day each launched flag with a gate went live, sorted by id; `flags` is Firebase's, `at` in ms. */
export const launchedGates = (flags, held) => Object.fromEntries(Object.keys(held).sort().filter(id => flags[id]?.state === 'all')
  .map(id => [id, new Date(Number(flags[id].at) || 0).toISOString().slice(0, 10)]));

/**
 * What a game's doc still calls the lab's once its flag is on for all: [the words, the flag]. On 2026-12-30 a session told the
 * owner that Derrape's realistic light, on for everyone for three days, was in Labs, and its doc said the same of five flags.
 */
const LAB = /\((?:in the )?lab, `([a-z0-9-]+)`\)|\*\*In the lab \(flag `([a-z0-9-]+)`|\*\*In the lab, `([a-z0-9-]+)`/g;
export const calledLab = (text, launched) => [...text.matchAll(LAB)].map(m => [m[0], m[1] || m[2] || m[3]]).filter(([, id]) => launched[id]);
/** The same text, those flags on for all since their day. */
export const nowForAll = (text, launched) => calledLab(text, launched).reduce((t, [words, id]) => t.replace(words,
  words.startsWith('(') ? `(on for all since ${launched[id]}, \`${id}\`)` : words.includes('(flag') ? `**On for all since ${launched[id]} (flag \`${id}\`` : `**On for all since ${launched[id]}, \`${id}\``), text);
export const gameDocs = () => execFileSync('git', ['ls-files', 'docs/games/*.md'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').map(f => [f, readFileSync(join(ROOT, f), 'utf8')]);

export const debt = () => JSON.parse(readFileSync(DEBT, 'utf8'));
/** Rewrites the list from the code and `flags`, and the games' docs that call a launched flag the lab's; `asOf` moves only when given. */
export function sync(flags, asOf) {
  const d = debt(), launched = launchedGates(flags, gates(siteFiles()));
  const next = { about: d.about, asOf: asOf || d.asOf, launched, entries: overdue(launched, asOf || d.asOf) };
  writeFileSync(DEBT, JSON.stringify(next, null, 2) + '\n');
  for (const [f, text] of gameDocs()) { const said = nowForAll(text, launched); if (said !== text) writeFileSync(join(ROOT, f), said); }
  return next;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2], today = new Date().toISOString().slice(0, 10);
  if (!['check', 'sync', 'age'].includes(cmd)) { console.error('Usage: flag-gates.mjs check | sync | age'); process.exit(2); }
  const flags = await (await fetch(REMOTE)).json();
  if (cmd !== 'check') { const d = sync(flags, cmd === 'age' ? today : undefined); console.log(`${Object.keys(d.launched).length} launched flag(s) with a gate, ${d.entries.length} over ${GRACE} days as of ${d.asOf}`); }
  else {
    const held = gates(siteFiles()), launched = launchedGates(flags, held), late = overdue(launched, today);
    console.log(`${late.length} launched flag(s) over ${GRACE} days still have their gate (of ${Object.keys(launched).length} launched with one):`);
    for (const id of late) console.log(`- ${id} · ${launched[id]} · ${held[id].join(', ')}`);
  }
}
