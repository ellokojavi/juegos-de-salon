// The two-tap confirm (confirm-tap.js): a first tap arms, a second confirms, the arm lapses after
// CONFIRM_MS, arming another key disarms the first, and no game keeps its own copy of the machine
// (R-6: it was copied in 14 games, lab ones included, and each fix reached only one of them).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createConfirm, CONFIRM_MS } from './confirm-tap.js';

function fakeTimers() {
  let t = 0, id = 0;
  const due = new Map();
  return {
    setTimeout(f, ms) { due.set(++id, { f, at: t + ms }); return id; },
    clearTimeout(i) { due.delete(i); },
    advance(ms) {
      t += ms;
      for (const [i, d] of [...due]) if (d.at <= t) { due.delete(i); d.f(); }
    },
    pending: () => due.size,
  };
}

assert.equal(CONFIRM_MS, 3000);

// First tap arms, second confirms
{
  const timers = fakeTimers();
  const c = createConfirm({ timers });
  assert.equal(c.armed, null);
  assert.equal(c.tap(), false);
  assert.equal(c.is(), true);
  assert.equal(c.tap(), true);
  assert.equal(c.armed, null);
  assert.equal(timers.pending(), 0, 'confirming clears the lapse');
}

// The arm lapses on its own and says so once
{
  const timers = fakeTimers();
  const lapsed = [];
  const c = createConfirm({ timers, onLapse: k => lapsed.push(k) });
  c.tap('hint');
  timers.advance(CONFIRM_MS - 1);
  assert.equal(c.is('hint'), true);
  timers.advance(1);
  assert.equal(c.armed, null);
  assert.deepEqual(lapsed, ['hint']);
  assert.equal(c.tap('hint'), false, 'after a lapse the next tap arms again');
}

// Re-arming restarts the wait; disarming is silent
{
  const timers = fakeTimers();
  const lapsed = [];
  const c = createConfirm({ timers, onLapse: k => lapsed.push(k) });
  c.arm();
  timers.advance(2000);
  c.arm();
  timers.advance(2000);
  assert.equal(c.is(), true, 're-arming restarted the 3 s');
  assert.equal(c.disarm(), true);
  assert.equal(c.disarm(), false);
  timers.advance(CONFIRM_MS);
  assert.deepEqual(lapsed, [], 'a disarm never lapses later');
}

// One arm, two keys: arming the other key disarms the first, and its tap does not confirm
{
  const timers = fakeTimers();
  const c = createConfirm({ timers });
  c.tap('hint');
  assert.equal(c.tap('giveUp'), false);
  assert.equal(c.is('hint'), false);
  assert.equal(c.is('giveUp'), true);
  assert.equal(timers.pending(), 1, 'one wait at a time');
  assert.equal(c.tap('giveUp'), true);
}

// No game keeps its own copy of the machine: a hand-made 3 s confirm wait belongs here
{
  const root = new URL('../../', import.meta.url).pathname;
  const files = [];
  const walk = d => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) { if (n !== 'vendor') walk(p); } else if (n.endsWith('.js')) files.push(p); } };
  walk(root);
  // A hand-made wait, or a button drawn armed (the `.armado` class) by a file that does not use createConfirm
  const copies = files.filter(f => {
    const src = readFileSync(f, 'utf8');
    return /CONFIRMAR_MS\s*=|armadoTimer/.test(src) || (/['" ]armado['"]/.test(src) && !src.includes('confirm-tap.js'));
  })
    .map(f => relative(root, f));
  assert.deepEqual(copies, [], `use createConfirm (assets/js/confirm-tap.js) instead of a hand-made confirm in: ${copies.join(', ')}`);
}

console.log('confirm-tap: ok');
