// 📣 Campaigns in the panel (D-454): the switches, where each one stands, overlaps and order.
import assert from 'node:assert/strict';
import { switches, archive, status, overlaps, move, toRemote, span, dayPlus, campaignStats, supportStats } from './campaigns.js';
import { fromRemote } from '../assets/js/splash.js';

const campaigns = { a: {}, b: {}, c: {} };
const today = '2026-10-26';

// Before the panel ever saved: ACTIVE's, in its order, and the rest off
const first = switches({ remote: null, active: [{ id: 'b', until: '2026-10-28' }], campaigns });
assert.deepEqual(first.map(s => [s.id, s.on, s.until]), [['b', true, '2026-10-28'], ['a', false, null], ['c', false, null]]);
// After: Firebase's
const saved = switches({ remote: { c: { on: true, order: 0 }, a: { on: true, order: 1, from: '2026-11-01' } }, campaigns });
assert.deepEqual(saved.map(s => s.id), ['c', 'a', 'b']);

assert.equal(status({ on: false }, today), 'off');
assert.equal(status({ on: true }, today), 'live');
assert.equal(status({ on: true, from: '2026-10-27' }, today), 'scheduled');
assert.equal(status({ on: true, until: '2026-10-25' }, today), 'ended');
assert.equal(status({ on: true, from: today, until: today }, today), 'live', 'both days inclusive');

// Overlaps: the days two are on together, in the queue's order
const rows = [{ id: 'a', on: true, until: '2026-10-28' }, { id: 'b', on: true, from: '2026-10-27', until: '2026-10-30' }, { id: 'c', on: false }];
assert.deepEqual(overlaps(rows, today, 10), [{ from: '2026-10-27', to: '2026-10-28', ids: ['a', 'b'] }]);
assert.deepEqual(overlaps([rows[0]], today, 10), []);

// Order
assert.deepEqual(move(rows, 'b', -1).map(s => [s.id, s.order]), [['b', 0], ['a', 1], ['c', 2]]);
assert.deepEqual(move(rows, 'a', -1).map(s => s.id), ['a', 'b', 'c'], 'the first cannot go up');

// What is saved is what the home page reads back, in the same order
const remote = toRemote(move(rows, 'b', -1), 1);
assert.deepEqual(remote.b, { on: true, order: 0, at: 1, from: '2026-10-27', until: '2026-10-30' });
assert.deepEqual(fromRemote(remote), [{ id: 'b', from: '2026-10-27', until: '2026-10-30' }, { id: 'a', until: '2026-10-28' }]);

// The strip
assert.deepEqual(span(rows[1], today, 30), { start: 1, end: 4, open: false });
assert.deepEqual(span({ on: true }, today, 30), { start: 0, end: 29, open: true });
assert.equal(span({ on: true, until: '2026-10-01' }, today, 30), null);
assert.equal(dayPlus('2026-10-31', 1), '2026-11-01');


// How a campaign did (D-461): exposure counts only the days it was shown, so switching it off and
// on again leaves a gap the index skips
const D = 20000;
const days = {
  [D - 1]: { vistas: { inicio: 50 } },                                   // before it started
  [D]: { vistas: { inicio: 100 }, splash: { x: { shown: 40, reach: 30, play: 9, close: 20, t0: 10, t1: 12, t2: 7, start: 8, finish: 5 } } },
  [D + 1]: { vistas: { inicio: 80 }, splash: { x: { shown: 20, reach: 10, play: 3, close: 12, t0: 5, t1: 8, t2: 2 } } },
  [D + 2]: { vistas: { inicio: 90 } },                                   // switched off
  [D + 3]: { vistas: { inicio: 70 }, splash: { x: { shown: 10, reach: 4, play: 1, close: 8, t1: 9 } } },
  [D + 4]: { vistas: { inicio: 60 }, splash: { x: { shown: 6, reach: 2, close: 5, t0: 5 } }, y: 1 },
  [D + 5]: { vistas: { inicio: 60 } },                                   // over
};
const x = campaignStats(days, 'x', { from: D - 1, to: D + 5 });
assert.deepEqual(x.series.map(r => [r.day - D, r.n, r.off]), [[0, 1, false], [1, 2, false], [2, null, true], [3, 3, false], [4, 4, false]], 'trimmed to its days, the gap kept and not counted');
assert.equal(x.exposed, 4);
assert.deepEqual([x.shown, x.reach, x.play, x.close, x.rest], [76, 46, 13, 45, 18]);
assert.equal(x.ctr, 13 / 46);
assert.deepEqual([x.start, x.finish], [8, 5]);
assert.equal(x.startRate, 8 / 13);
assert.equal(x.finishRate, 5 / 13);
assert.equal(x.conversion, 5 / 46);
assert.equal(x.coverage, 76 / 310, 'home views of the days it was shown only');
assert.equal(x.stay3, (29 + 9) / (20 + 29 + 9));
assert.equal(x.stay10, 9 / 58);
assert.equal(x.early, 44 / 3);
assert.equal(x.late, 2);
assert.equal(x.halfDays, 1, '30 of 46 on its first day');
assert.equal(x.clipped, false);
assert.equal(campaignStats(days, 'x', { from: D + 1, to: D + 5 }).clipped, true, 'already showing when the range starts');
assert.equal(campaignStats(days, 'none', { from: D - 1, to: D + 5 }), null, 'never shown: nothing to say');
assert.equal(campaignStats({}, 'x', { from: D, to: D }), null);

console.log('campaigns ✓');

// ☕ Buy me a coffee as a campaign: its funnel from the first day with anything counted
const sd = { 10: {}, 11: { support: { shown: 4, open: 2 } }, 12: { support: { open: 3, pay: 2, thanks: 1 } } };
const sup = supportStats(sd, { from: 10, to: 12 });
assert.deepEqual([sup.days, sup.shown, sup.open, sup.pay, sup.thanks], [2, 4, 5, 2, 1]);
assert.equal(sup.openRate, 5 / 4, 'the footer opens it too, so opens can pass invitations');
assert.equal(sup.payRate, 2 / 5);
assert.equal(sup.thanksRate, 1 / 2);
assert.equal(supportStats({ 10: {} }, { from: 10, to: 12 }), null, 'nothing counted: no block');

// 🎨 Skins (D-477): yearly by its own days, moved to dates, or off
{
  const { skinRows, skinToRemote } = await import('./campaigns.js');
  const templates = { halloween: { from: '10-26', to: '10-31' }, nye: { from: '12-31', to: '01-01' } };
  const [h, n] = skinRows({ remote: null, templates, today: '2026-10-27' });
  assert.deepEqual([h.mode, h.status, h.days], ['yearly', 'live', { from: '2026-10-26', to: '2026-10-31' }]);
  assert.deepEqual([n.status, n.days], ['scheduled', { from: '2026-12-31', to: '2027-01-01' }], 'a run across New Year');
  assert.deepEqual(skinRows({ remote: null, templates, today: '2026-11-01' })[0].days, { from: '2027-10-26', to: '2027-10-31' }, 'past: next year');
  assert.equal(skinRows({ remote: null, templates, today: '2027-01-01' })[1].status, 'live', 'on its New Year day');
  const moved = skinRows({ remote: { halloween: { mode: 'dates', from: '2026-11-01', until: '2026-11-02' } }, templates, today: '2026-10-27' })[0];
  assert.deepEqual([moved.status, moved.days], ['scheduled', { from: '2026-11-01', to: '2026-11-02' }]);
  assert.equal(skinRows({ remote: { halloween: { mode: 'off' } }, templates, today: '2026-10-27' })[0].status, 'off');
  assert.deepEqual(skinToRemote({ mode: 'off', from: '2026-11-01' }, 5), { mode: 'off', at: 5 }, 'off keeps no days');
  assert.deepEqual(skinToRemote({ mode: 'dates', from: '2026-11-01', until: null }, 5), { mode: 'dates', at: 5, from: '2026-11-01' });
}

// The owner's label (only in the panel) survives a save and is never sent empty
{
  const { cleanLabel } = await import('./campaigns.js');
  assert.equal(cleanLabel('  Halloween   2026 '), 'Halloween 2026');
  assert.equal(cleanLabel('   '), null);
  assert.equal(cleanLabel('x'.repeat(80)).length, 60);
  const r = switches({ remote: { c: { on: true, order: 0, label: 'Mine' } }, campaigns });
  assert.equal(r.find(s => s.id === 'c').label, 'Mine');
  const out = toRemote(r, 1);
  assert.equal(out.c.label, 'Mine');
  assert.equal('label' in out.a, false);
}

// Archive: switched off, sent to the end, kept on save and read back; unarchive brings it back off
const arch = archive(rows, 'a');
assert.deepEqual(arch.map(s => [s.id, s.on, !!s.archived, s.order]), [['b', true, false, 0], ['c', false, false, 1], ['a', false, true, 2]]);
const back = switches({ remote: toRemote(arch, 1), campaigns });
assert.deepEqual(back.map(s => [s.id, s.archived]), [['b', false], ['c', false], ['a', true]]);
assert.equal(fromRemote(toRemote(arch, 1)).some(c => c.id === 'a'), false, 'an archived campaign is not shown');
assert.deepEqual(archive(arch, 'a', false).find(s => s.id === 'a'), { ...arch[2], archived: false, order: 2 });

// Exact moments (date and time from the panel's picker): checked, compared to the minute
{
  const { checkPick, status: st, toLocalInput, dayOf } = await import('./campaigns.js');
  const now = Date.parse('2026-11-07T12:00:00Z');
  const ok = checkPick({}, 'until', '2026-11-08T23:59', now);
  assert.ok(ok.value && ok.value.endsWith('Z'), 'a valid end is saved as an ISO moment');
  assert.match(checkPick({}, 'until', '2026-11-01T10:00', now).error, /past/, 'an end already past is refused');
  assert.match(checkPick({ from: '2026-11-10' }, 'until', '2026-11-09T10:00', now).error, /after the start/, 'an end before the start is refused');
  assert.match(checkPick({ until: '2026-11-09T08:00:00Z' }, 'from', '2026-11-10T00:00', now).error, /after the start/, 'a start after the end is refused');
  assert.match(checkPick({}, 'from', 'nonsense', now).error, /not valid/);
  assert.deepEqual(checkPick({}, 'until', '', now), { value: null }, 'an empty pick clears it');
  const s = { on: true, until: '2026-11-09T08:00:00Z' };
  assert.equal(st(s, dayOf(s.until), Date.parse('2026-11-09T07:59:00Z')), 'live');
  assert.equal(st(s, dayOf(s.until), Date.parse('2026-11-09T08:01:00Z')), 'ended');
  assert.equal(toLocalInput('2026-11-08', true), '2026-11-08T23:59');
  assert.match(toLocalInput('2026-11-09T08:00:00Z'), /^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
}
console.log('✓ campaigns: exact moments');

// The welcome's id here is the one the home page counts it under (D-642)
{
  const { WELCOME_CAMPAIGN } = await import('./campaigns.js');
  const home = await import('../assets/js/home-windows.js');
  assert.equal(WELCOME_CAMPAIGN, home.WELCOME_CAMPAIGN);
  const { CAMPAIGNS } = await import('../assets/js/splash.js');
  assert.ok(!CAMPAIGNS[WELCOME_CAMPAIGN], 'no splash campaign takes the welcome\'s id');
}

// 👋 The welcome's account (D-645): the funnel of the new phones reached, where they leave, how they choose, and hints only with enough data
{
  const { welcomeStats, MIN_WELCOMED } = await import('./campaigns.js');
  assert.equal(welcomeStats({}, { from: 1, to: 3 }), null, 'nothing counted: no account');
  const day = (reach, w = {}, c = {}) => ({ splash: { welcome: { reach, shown: reach, ...c } }, welcome: w });
  const few = welcomeStats({ 1: day(10, { browse: 6, skip: 4, card: 2, dice: 1, look3: 3 }, { start: 3, finish: 2 }) }, { from: 1, to: 1 });
  assert.equal(few.enough, false);
  assert.deepEqual(few.hints, [], 'too few new players: no hint');
  assert.equal(few.funnel[1][3], 0.6, 'went on to the games, of the phones reached');
  const many = welcomeStats({
    1: day(30, { browse: 12, skip: 18, leave: 6, card: 4, dice: 6, look1: 2, look2: 4, look3: 10, rows: { dexterity: 5, logic: 2 }, games: { stick: 3, tango: 1 }, back: 3, next: 2 }, { start: 8, finish: 3, t0: 20, t1: 6, t2: 4 }),
    2: day(10, {}, {}),
  }, { from: 1, to: 2 });
  assert.equal(many.reach, 40);
  assert.equal(many.enough, true);
  assert.equal(many.chose, 10);
  assert.equal(many.diceShare, 0.6);
  assert.deepEqual(many.rows[0], ['dexterity', 5], 'rows, most used first');
  assert.deepEqual(many.games[0], ['stick', 3]);
  assert.equal(many.looks[2].rate, 10 / 16);
  assert.ok(many.hints.some(h => /introduction: try a shorter/.test(h)), 'closed on the introduction');
  assert.ok(many.hints.some(h => /6 cards or more/.test(h)), 'looked at many cards');
  assert.ok(many.hints.some(h => /🎲: letting the dice/.test(h)), 'the dice chose most');
  assert.ok(many.hints.some(h => /within 3 s/.test(h)), 'left the introduction fast');
  assert.equal(MIN_WELCOMED, 30);
}
