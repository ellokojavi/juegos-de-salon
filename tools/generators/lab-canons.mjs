/**
 * What a lab game lacks of its canons (D-579), from what it is made of, so public/labs/canons.test.mjs
 * checks the repo's lab games and tools/generators/new-game.test.mjs the generator's game with the
 * same rule. Subjects: manifest, cover-measured, exits, rankings, dialogs, signals, footer, spec, e2e, result-anatomy (docs/ADD-GAME.md).
 *   manifest  its game.json, or null       game      all its code (game.js, its modules, inline scripts)
 *   inPaths   it has a cover in tools/e2e/paths.mjs (an `intro`)
 *   hasSpec   docs/games/<folder>.md exists   e2e  the file names in tools/e2e/<folder>/
 *   scripts   the text of those e2e scripts: one of them checks the result's anatomy (checkResult, C-22)
 */
import { readFileSync } from 'node:fs';
import { excuses } from './conformance.mjs';

/**
 * The lab folders parked in La Bodega, from the text of public/labs/index.html: linked from the #bodega group
 * and from no active one. Parked work is not maintained (the owner, 2026-11-17): outside the gates and the debts.
 */
export function parkedLabGames(labsHtml) {
  const a = labsHtml.indexOf('<section class="grupo" id="bodega">');
  const bodega = a < 0 ? '' : labsHtml.slice(a, labsHtml.indexOf('</main>', a));
  const hrefs = html => [...html.matchAll(/href="([a-z0-9-]+)\/"/g)].map(x => x[1]);
  const active = hrefs(labsHtml.replace(bodega, ''));
  return [...new Set(hrefs(bodega))].filter(g => !active.includes(g));
}

/** The parked lab folders of this repo, read from its /labs/ page. */
export const parkedInRepo = () => parkedLabGames(readFileSync(new URL('../../public/labs/index.html', import.meta.url), 'utf8'));

export function labCanonGaps({ manifest: m, game = '', inPaths = false, hasSpec = false, e2e = [], scripts = '' }) {
  const ok = (canon, subject, pass) => pass || (m && excuses(m, canon, subject));
  const out = [];
  if (!m) out.push('manifest');
  if (!ok('C-17', 'cover', inPaths)) out.push('cover-measured');
  if (!ok('C-19', 'fin.js', /\bsalidasFin\(/.test(game))) out.push('exits');
  if (!ok('C-19', 'rankings', /\b(finDePartida|bloqueTabla|avisoPartida|bloqueRanking|bloqueVictorias)\(/.test(game))) out.push('rankings');
  if (!ok('C-8', 'cover-dialogs', /\bcoverWithDialogs\b/.test(game))) out.push('dialogs');
  if (!ok('C-7', 'trackStart', /\btrackStart\(/.test(game) && /\btrackFinish\(/.test(game))) out.push('signals');
  // The cover ends with the site footer and keeps a way to leave feedback (C-17): the general inbox, or, with
  // `inbox: false`, the game's own comment among its options
  const footer = /\b(footerInto|mountFooter)\(/.test(game) && (!/inbox:\s*false/.test(game) || /options:\s*\[/.test(game));
  if (!ok('C-17', 'footer', footer)) out.push('footer');
  if (!hasSpec) out.push('spec');
  if (!ok('C-12', 'e2e', e2e.includes('languages.mjs') && e2e.some(f => f !== 'languages.mjs' && f.endsWith('.mjs')))) out.push('e2e');
  // Its play script measures the result it reaches against the canon's anatomy (C-22), on the page as it renders.
  // No canonExceptions entry excuses it: a game that skipped the measure was how a cover that did nothing passed
  if (!/\bcheckResult\(/.test(scripts)) out.push('result-anatomy');
  return out;
}
