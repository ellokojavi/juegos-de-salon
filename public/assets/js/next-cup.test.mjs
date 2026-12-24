// The next cup of a group (next-cup.js, D-654): what each player sees of it, and when the home page looks for it
import assert from 'node:assert/strict';
import { nextState, whenText, endedCups, pendingNext, RECENT_DAYS, TEXT } from './next-cup.js';
import { IDIOMAS } from './i18n.js';

const DAY = 864e5, now = Date.parse('2027-01-02T15:00:00Z'), tz = 'America/Santiago';
const start = Date.parse('2027-01-03T03:00:00Z');   // midnight in Chile
const cup = (extra = {}, m = {}) => ({
  meta: { admin: 'aaaaaa', days: 3, tz, win: [null, ...[0, 1, 2].map(d => ({ a: start + d * DAY, b: start + (d + 2) * DAY }))], end: start + 4 * DAY, joinUntil: start + 2 * DAY, ...m },
  players: { aaaaaa: { name: 'Ana', j: 'jidana01' }, bbbbbb: { name: 'Beto' }, cccccc: { name: 'Caro', out: true } }, ...extra,
});
const next = { code: 'KQRST', by: 'bbbbbb', at: 1 };
const st = o => nextState({ next, cup: cup(), now, ...o });
assert.deepEqual(st(), { code: 'KQRST', name: 'Ana', n: 2, inside: false, open: true, start, tz, day: 0, days: 3 });
assert.equal(st({ next: null }), null, 'nobody set it up yet');
assert.equal(st({ cup: null }), null, 'it was deleted: the button is back');
assert.equal(st({ now: start + 5 * DAY }), null, 'it is over: another may follow');
assert.equal(st({ cup: cup({ fin: now - 1 }) }), null, 'or was ended early');
assert.ok(st({ mine: true }).inside && st({ jid: 'jidana01' }).inside && !st({ jid: 'other000' }).inside);
assert.equal(st({ cup: cup({ closed: true }) }).open, false);
assert.equal(st({ now: start + 2 * DAY }).open, false, 'sign-up is over');
assert.equal(st({ now: start + DAY + 1 }).day, 2);

assert.equal(whenText(st(), 'es', now), 'Parte mañana');
assert.equal(whenText(st(), 'es', start - 60000 * 60 * 20), 'Parte mañana');
assert.equal(whenText(st({ now: start + 1 }), 'en', start + 1), 'Day 1 of 3');
assert.match(whenText(st(), 'es', now - 3 * DAY), /^Parte el dom 3$/);
assert.equal(whenText({ ...st(), start: now + 36e5 }, 'pt', now), 'Começa hoje');

assert.equal(whenText(st(), 'en', now, true), 'Tomorrow', 'the home card\'s tab is narrow');
assert.equal(whenText(st(), 'es', now - 3 * DAY, true), 'dom 3');
assert.equal(whenText(st(), 'en', now - 3 * DAY), 'Starts Sun 3');
assert.equal(whenText(st(), 'pt', now - 3 * DAY), 'Começa dom 3');

// The home page: only a cup of this phone that ended lately
const store = o => { const m = new Map(Object.entries(o).map(([k, v]) => [`juegos-de-salon:${k}`, JSON.stringify(v)])); return { getItem: k => m.get(k) ?? null }; };
const mias = [{ code: 'LIVEE', fin: now + DAY }, { code: 'OLDDD', fin: now - (RECENT_DAYS + 1) * DAY }, { code: 'ABCDE', fin: now - DAY }, { code: 'EARLY', fin: now + 2 * DAY }];
assert.deepEqual(endedCups(store({ 'copa:mias': mias, 'copa:lista:EARLY': { fin: now - 1000 } }), now), ['EARLY', 'ABCDE']);
assert.deepEqual(endedCups(store({}), now), []);
const db = { 'torneos/ABCDE/next': next, ...Object.fromEntries(['meta', 'players', 'closed', 'fin'].map(k => [`torneos/KQRST/${k}`, cup()[k] ?? null])) };
const asked = [];
const fetchFn = async url => { const p = url.replace('https://db/', '').replace('.json', ''); asked.push(p); return { ok: true, json: async () => db[p] ?? null }; };
const look = s => pendingNext({ store: s, now, fetchFn, base: 'https://db' });
assert.equal((await look(store({ 'copa:mias': [mias[2]] })))?.code, 'KQRST');
assert.equal(await look(store({ 'copa:mias': [mias[2], { code: 'KQRST', fin: start + 4 * DAY }] })), null, 'this phone is in it');
assert.equal(await look(store({ 'copa:mias': [mias[2]], jugador: { jid: 'jidana01' } })), null, 'this player joined on another phone');
asked.length = 0;
assert.equal(await look(store({ 'copa:mias': [mias[0]] })), null);
assert.deepEqual(asked, [], 'no cup ended lately: nothing is asked');
assert.equal(await pendingNext({ store: store({ 'copa:mias': [mias[2]] }), now, fetchFn: async () => { throw new Error('offline'); }, base: 'x' }), null);
for (const l of IDIOMAS) assert.deepEqual(Object.keys(TEXT[l]).sort(), Object.keys(TEXT.es).sort(), `every text in ${l}`);
console.log('✓ next-cup.test.mjs');
