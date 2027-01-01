#!/usr/bin/env node
/**
 * The site's outside look, once a week (#2516, W13; .github/workflows/site-check.yml): what a stranger's
 * scanner sees of juegosdesalon.cl, checked against what we decided it should be. It only reads.
 *
 *   node tools/release/site-check.mjs            # each check, and exits 1 if one got worse
 *   node tools/release/site-check.mjs --alarm    # also keeps one issue open while something is wrong
 *
 * `site-check.json` lists the `gaps`: what is known to be missing, each with its item in the plan. A gap that
 * passes is reported too, so it leaves the list and can never come back unseen.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { connect } from 'node:tls';
import { fileURLToPath } from 'node:url';

const HOST = 'juegosdesalon.cl', SITE = `https://${HOST}`;
const DB = 'https://juegos-de-salon-default-rtdb.firebaseio.com';
const TITLE = 'Weekly site check: something got worse';
const DAY = 86400000;

/** Nobody without an account may list these. What is public on purpose (splash, controls, flags, podiums) is not here. */
export const PRIVATE = ['', 'rooms', 'stats', 'torneos', 'torneoKeys', 'torneoSeats', 'torneoIntentos', 'jugadores', 'jugadorKeys', 'jugadorSeats',
  'jugadorIntentos', 'feedback', 'feedbackContacto', 'buzon', 'push', 'pushCopa', 'pushDia', 'ownerPush', 'labsLlaves', 'testerNotes', 'wbrShared', 'archive'];
/** Files of the workshop or of a server that must never be served. */
export const HIDDEN = ['.git/config', '.env', 'package.json', 'database.rules.json', 'firebase/database.rules.json', 'CLAUDE.md', 'docs/', 'tools/'];
/** One page of each kind: the home, a game, La Copa and the owner's. */
const PAGES = ['', 'hangman/', 'cup/', 'panel/'];

/** What `main` asks before a merge (docs/LANES.md): GitHub's settings, which no PR shows. */
export const REQUIRED = ['tests', 'end-to-end', 'owner-approval'];
/** The required checks missing from `main`'s public summary (`GET /repos/…/branches/main`). */
export const notRequired = branch => REQUIRED.filter(c => !(branch?.protection?.enabled && branch.protection.required_status_checks?.contexts?.includes(c)));

/** `{ worse, fixed }` from the results `{ id, ok, saw }` and the known gaps `{ id: why }`. */
export const judge = (results, gaps) => ({ worse: results.filter(r => !r.ok && !gaps[r.id]), fixed: results.filter(r => r.ok && gaps[r.id]) });

/** A DMARC record's tags: `v=DMARC1; p=none` → { v, p }. */
export const tags = record => Object.fromEntries(String(record || '').replace(/"/g, '').split(';').map(t => t.trim().split('=').map(x => x.trim())).filter(t => t.length === 2));

/** Days from `now` to a security.txt's Expires, or -1 without one. */
export function expiresIn(text, now = Date.now()) {
  const at = Date.parse(/^Expires: (.+)$/m.exec(text)?.[1] || '');
  return Number.isNaN(at) ? -1 : Math.floor((at - now) / DAY);
}

/* ------------------------------------------------------------------ */

const wait = ms => new Promise(r => setTimeout(r, ms));
/** A request, tried four times: a network that blinks, or a server that asks to slow down (429), is not a finding. */
export async function get(url, { fetchFn = fetch, pause = 4000, headers } = {}) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetchFn(url, { redirect: 'manual', headers, signal: AbortSignal.timeout(20000) });
      if (r.status !== 429 && r.status < 500) return r;
      if (i === 4) throw new Error(`HTTP ${r.status} four times`);
    } catch (e) { if (i === 4) throw e; }
    await wait(pause * i);
  }
}
/** Which private nodes give a stranger their data: a 2xx. A refusal is 401 or 403; anything else could not be checked. */
export async function answering(nodes, options) {
  const open = [];
  for (const n of nodes) {
    const r = await get(`${DB}/${n}.json?shallow=true`, options);
    if (r.ok) open.push(n); else if (r.status !== 401 && r.status !== 403) throw new Error(`HTTP ${r.status}`);
    await wait(options?.pause ?? 400);
  }
  return open;
}
const dns = async (name, type) => ((await (await get(`https://dns.google/resolve?name=${name}&type=${type}`)).json()).Answer || []).map(a => a.data);
const certDays = () => new Promise((ok, no) => {
  const s = connect({ host: HOST, port: 443, servername: HOST, timeout: 20000 }, () => { ok(Math.floor((Date.parse(s.getPeerCertificate().valid_to) - Date.now()) / DAY)); s.end(); });
  s.on('error', no); s.on('timeout', () => s.destroy(new Error('no answer')));
});

const CHECKS = {
  merges: async () => {
    const token = process.env.GH_TOKEN, r = await get('https://api.github.com/repos/ellokojavi/juegos-de-salon/branches/main', { headers: token ? { authorization: `Bearer ${token}` } : {} });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const missing = notRequired(await r.json());
    return [!missing.length, missing.length ? `main no longer requires: ${missing.join(', ')}` : `main requires ${REQUIRED.join(', ')}`];
  },
  https: async () => { const to = await Promise.all([`http://${HOST}/`, `https://www.${HOST}/`].map(async u => (await get(u)).headers.get('location'))); return [to.every(l => l === `${SITE}/`), to.join(' ')]; },
  certificate: async () => { const d = await certDays(); return [d > 14, `${d} days left`]; },
  hsts: async () => { const h = (await get(`${SITE}/`)).headers.get('strict-transport-security'); return [!!h, h || 'none']; },
  policy: async () => { const without = []; for (const p of PAGES) if (!/http-equiv="Content-Security-Policy"/.test(await (await get(`${SITE}/${p}`)).text())) without.push(`/${p}`); return [!without.length, without.length ? `without it: ${without.join(' ')}` : 'on every page looked at']; },
  'security-txt': async () => { const r = await get(`${SITE}/.well-known/security.txt`), d = r.ok ? expiresIn(await r.text()) : -1; return [d > 30, r.ok ? `${d} days left` : `HTTP ${r.status}`]; },
  hidden: async () => { const seen = []; for (const f of HIDDEN) { const r = await get(`${SITE}/${f}`); if (r.status !== 404) seen.push(f); } return [!seen.length, seen.length ? `${seen.length} served` : `${HIDDEN.length} looked for, none served`]; },
  // How many, never which: this log and its issue are public
  database: async () => { const open = (await answering(PRIVATE)).length; return [!open, open ? `${open} answer a stranger: run it at home with --names` : `${PRIVATE.length} asked, all refuse`]; },
  dnssec: async () => { const ds = await dns(HOST, 'DS'); return [ds.length > 0, ds.length ? 'signed' : 'no DS record']; },
  caa: async () => { const c = await dns(HOST, 'CAA'); return [c.length > 0, c.join(' ') || 'none']; },
  spf: async () => { const s = (await dns(HOST, 'TXT')).find(t => /v=spf1/.test(t)); return [/[~-]all/.test(s || ''), s || 'none']; },
  'dmarc-reports': async () => { const t = tags((await dns(`_dmarc.${HOST}`, 'TXT'))[0]); return [!!t.rua, t.rua || 'nobody receives them']; },
  'dmarc-policy': async () => { const t = tags((await dns(`_dmarc.${HOST}`, 'TXT'))[0]); return [['quarantine', 'reject'].includes(t.p), `p=${t.p || 'missing'}`]; },
};
export const IDS = Object.keys(CHECKS);

function alarm(worse, fixed) {
  const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8' });
  const open = JSON.parse(gh('issue', 'list', '--state', 'open', '--author', 'app/github-actions', '--search', `"${TITLE}" in:title`, '--json', 'number,title')).find(i => i.title === TITLE);
  if (!worse.length && !fixed.length) { if (open) gh('issue', 'close', String(open.number), '--comment', 'All as it should be again.'); return; }
  const body = [...worse.map(r => `- ❌ **${r.id}**: ${r.saw}`), ...fixed.map(r => `- ✅ **${r.id}** is solved (${r.saw}): take it out of \`gaps\` in \`tools/release/site-check.json\``),
    '', 'Written by `tools/release/site-check.mjs` every week; it closes itself when nothing is left. The plan is #2516.'].join('\n');
  if (open) gh('issue', 'edit', String(open.number), '--body', body); else gh('issue', 'create', '--title', TITLE, '--body', body);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--names')) {
    console.log((await answering(PRIVATE)).map(n => `/${n}`).join('\n') || 'none answers a stranger');
    process.exit(0);
  }
  const { gaps } = JSON.parse(readFileSync(new URL('site-check.json', import.meta.url), 'utf8')), results = [];
  for (const [id, run] of Object.entries(CHECKS)) {
    try { const [ok, saw] = await run(); results.push({ id, ok, saw }); } catch (e) { results.push({ id, ok: false, saw: `could not be checked: ${e.message}` }); }
  }
  const { worse, fixed } = judge(results, gaps);
  for (const r of results) console.log(`${r.ok ? '✓' : gaps[r.id] ? '·' : '✗'} ${r.id}: ${r.saw}${!r.ok && gaps[r.id] ? `  (known: ${gaps[r.id]})` : ''}`);
  for (const r of fixed) console.log(`→ ${r.id} is solved: take it out of gaps in site-check.json`);
  if (process.argv.includes('--alarm')) alarm(worse, fixed);
  process.exit(worse.length ? 1 : 0);
}
