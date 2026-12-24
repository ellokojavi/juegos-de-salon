#!/usr/bin/env node
/**
 * Google Search Console with the project's service account (the owner turned its two APIs on, 2026-12-24): what people
 * search when they find the site, with nobody opening the console.
 *
 *   node tools/release/search-console.mjs setup            # proves the site is ours, adds it and sends the sitemap; safe to repeat
 *   node tools/release/search-console.mjs report [days]    # searches, pages and countries of the last days (28); read-only
 *   node tools/release/search-console.mjs owner <email>    # that Google account sees the site in its own console too
 *
 * The proof is `public/google3dec70392641ce00.html`: Google reads it again now and then, so it is never removed.
 * Its data comes about three days late and leaves out searches too rare to show.
 */
import { token, readKey, fail } from '../firebase/firebase-admin.mjs';

export const SITE = 'https://juegosdesalon.cl/';
const SCOPES = 'https://www.googleapis.com/auth/webmasters https://www.googleapis.com/auth/siteverification';
const CONSOLE = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}`;
const VERIFY = 'https://www.googleapis.com/siteVerification/v1/webResource';

/** The first and last day of a report of `days`, ending three days ago, when Google's data is whole. Pure. */
export function range(days, now = Date.now()) {
  const day = ms => new Date(ms).toISOString().slice(0, 10), end = now - 3 * 864e5;
  return { startDate: day(end - (days - 1) * 864e5), endDate: day(end) };
}
/** One row as a line: what, times seen, taps, how often it is tapped and its usual place. Pure. */
export const line = ({ keys, impressions, clicks, ctr, position }) => `${keys.join(' ').slice(0, 52).padEnd(54)}${String(impressions).padStart(7)}${String(clicks).padStart(7)}${`${(100 * ctr).toFixed(0)}%`.padStart(6)}${position.toFixed(1).padStart(7)}`;

async function main([cmd, arg]) {
  const t = await token(readKey(), SCOPES);
  const call = async (method, url, body) => {
    const r = await fetch(url, { method, headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    const text = await r.text();
    if (!r.ok) fail(`Google said ${r.status} to ${method} ${new URL(url).pathname}: ${text.replace(/\s+/g, ' ').slice(0, 300)}`);
    return text ? JSON.parse(text) : {};
  };
  const resource = `${VERIFY}/${encodeURIComponent(SITE)}`;
  if (cmd === 'setup') {
    await call('POST', `${VERIFY}?verificationMethod=FILE`, { site: { type: 'SITE', identifier: SITE } });
    await call('PUT', CONSOLE);
    await call('PUT', `${CONSOLE}/sitemaps/${encodeURIComponent(`${SITE}sitemap.xml`)}`);
    const { sitemap = [] } = await call('GET', `${CONSOLE}/sitemaps`);
    console.log(`${SITE} is ours and in the console; ${sitemap.map(m => `${m.path} sent ${m.lastSubmitted}, ${m.errors} errors`).join('; ')}`);
  } else if (cmd === 'owner' && /^[^@\s]+@[^@\s]+$/.test(arg || '')) {
    const now = await call('GET', resource);
    const { owners } = await call('PUT', resource, { ...now, owners: [...new Set([...now.owners, arg])] });
    console.log(`owners: ${owners.length}, ${owners.includes(arg) ? 'theirs among them' : 'NOT theirs'}`);
  } else if (cmd === 'report') {
    const days = Number(arg) || 28, dates = range(days);
    console.log(`Google searches, ${dates.startDate} to ${dates.endDate}`);
    for (const dim of ['query', 'page', 'country']) {
      const { rows = [] } = await call('POST', `${CONSOLE}/searchAnalytics/query`, { ...dates, dimensions: [dim], rowLimit: 25 });
      console.log(`\n${dim.padEnd(54)}   seen   taps  rate  place`);
      console.log(rows.length ? rows.map(line).join('\n') : '(nothing yet)');
    }
  } else fail('Usage: node tools/release/search-console.mjs setup | report [days] | owner <email>', 2);
}
if (process.argv[1]?.endsWith('search-console.mjs')) await main(process.argv.slice(2));
