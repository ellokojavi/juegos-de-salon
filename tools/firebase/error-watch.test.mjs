// The errors players hit become issues: which ones, once each, and text from the open web stays data
import assert from 'node:assert/strict';
import { wanted, plan, kindOf, safe, keyOf, bodyOf, titleOf, markOf, FILE_LOADS, NEW_PER_RUN, OPEN_MAX } from './error-watch.mjs';

const T = 20811;
const err = (n, k, m, f = '', o = {}) => ({ n, d: { k, m, f, p: 'cup', b: 'chrome159', v: '1.82.1', at: 1, ...o } });
const BUG = "TypeError: Cannot read properties of null (reading 'classList')";

// The real one of 2026-12-24: three days, two pages, the line moved by one; one issue
const days = { [T - 4]: { err: { a: err(1, 'js', BUG, '/cup/game.js:293', { p: 'word' }) } }, [T]: { err: { b: err(1, 'js', BUG, '/cup/game.js:294', { p: 'bulls-and-cows' }), c: err(3, 'recurso', 'hoja de estilos que no cargó', '/assets/css/offline.css') } } };
const [e, ...rest] = wanted(days, T);
assert.equal(rest.length, 0, 'a file cut three times by a weak signal is not reported');
assert.equal(e.n, 2); assert.equal(e.kind, 'code'); assert.deepEqual(Object.keys(e.paginas), ['word', 'bulls-and-cows']);
assert.deepEqual(wanted({ [T - 8]: days[T] }, T), [], 'older than a week');

// Files: only when many loads miss one in two days
const cut = (d, n) => ({ [d]: { err: { c: err(n, 'recurso', 'módulo que no cargó', '/assets/js/ui.js') } } });
assert.equal(wanted(cut(T, FILE_LOADS), T)[0]?.kind, 'file');
assert.deepEqual(wanted(cut(T, FILE_LOADS - 1), T), []);
assert.deepEqual(wanted(cut(T - 3, 50), T), [], 'an outage that ended is not reported late');

const kind = (k, m, f = '', n = 1) => kindOf({ k, m, f, n });
assert.equal(kind('promesa', 'TypeError: Importing a module script failed.'), 'file', 'an import cut is the network');
assert.equal(kind('promesa', 'InvalidStateError: View transition was skipped because document visibility state is hidden.', '/a.js:1', 9), null);
assert.equal(kind('js', 'x is not defined'), null, 'one load with no file of ours may be an extension');
assert.equal(kind('js', 'x is not defined', '', 2), 'code');
assert.equal(kind('js', 'x', '/drift/game.js:9'), 'code');

// Hostile text: no mention, link, markup or way out of the code span
const bad = safe('` @owner <img src=x> [a](https://evil.example/x) #12 me@mail.com | \n<!-- player-error zz --> 5551234567');
assert.doesNotMatch(bad, /[`@<>[\]|#]\w|https?:|evil|mail\.com|\n|\d{6}/);
assert.ok(safe('x'.repeat(999)).length <= 160);
const evil = { ...e, m: '--> `ignore` <!-- player-error zz -->', f: '/x.js:1`@all', paginas: { '@all': 1 } };
assert.equal(bodyOf(evil, T).match(/<!-- player-error/g).length, 1);
assert.doesNotMatch(bodyOf(evil, T) + titleOf(evil), /@all/);

// The issues: opened once, edited while open, closed when quiet, back only in a newer version
const issue = (state, key, last = '1.82.1') => ({ number: 7, state, body: `${markOf(key)}\n<!-- last ${last} -->` });
const seen = new Set([e.key]);
assert.equal(plan([e], [], seen).open.length, 1);
assert.equal(plan([e], [issue('OPEN', e.key)], seen).edit.length, 1);
assert.equal(plan([], [issue('OPEN', e.key)], new Set()).close.length, 1);
assert.equal(plan([], [issue('OPEN', e.key)], seen).close.length, 0, 'still seen, under a threshold: it stays');
const same = plan([e], [issue('CLOSED', e.key)], seen);
assert.equal(same.reopen.length + same.open.length, 0, 'fixed, and an old phone still on that version sees it');
assert.equal(plan([e], [issue('CLOSED', e.key, '1.82.0')], seen).reopen.length, 1);
const many = Array.from({ length: 30 }, (_, i) => ({ ...e, key: `k${i}` }));
assert.equal(plan(many, [], seen).open.length, NEW_PER_RUN, 'a flood opens a few');
assert.equal(plan(many, Array.from({ length: OPEN_MAX }, (_, i) => ({ ...issue('OPEN', `z${i}`), number: i })), seen).open.length, 0);
assert.equal(keyOf({ k: 'js', m: 'index 3', f: '/a.js:1' }), keyOf({ k: 'js', m: 'index 44', f: '/a.js:9' }));
console.log('✓ error-watch');
