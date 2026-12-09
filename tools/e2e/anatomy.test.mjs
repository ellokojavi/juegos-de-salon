// node tools/e2e/anatomy.test.mjs — the anatomy of a cover and of a result (C-22, D-639): the rules the page
// check names are the canon's, the ratchet's verdict is right, and docs/anatomy-debt.json is an honest debt
// (real games, real rules, nothing parked, no empty entry).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COVER, RESULT, coverAnatomyOff, resultAnatomyOff, judge, report, anatomyDebt, measuresCover } from './anatomy.mjs';
import { PATHS, routeOf } from './paths.mjs';

const read = f => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');

// Every rule the check can name is in the canon, and the canon names no rule the check lacks
const canon = read('docs/canons/C-22.md');
const [coverPart, resultPart] = canon.split('### The result');
const named = part => new Set([...part.matchAll(/\(`([a-z-]+)`\)/g)].map(m => m[1]));
for (const [rules, part, what] of [[COVER, coverPart, 'cover'], [RESULT, resultPart.split('### How it is kept')[0], 'result']]) {
  for (const id of Object.keys(rules)) assert.ok(named(part).has(id), `C-22.md does not name the ${what} rule «${id}» as (\`${id}\`)`);
  for (const id of named(part)) assert.ok(id in rules, `C-22.md names the ${what} rule «${id}», which anatomy.mjs does not measure`);
}

// The page expressions name only rules of their own list
for (const [expr, rules] of [[coverAnatomyOff, COVER], [resultAnatomyOff, RESULT]])
  for (const [, id] of expr.matchAll(/off\.push\('([a-z-]+)'\)/g)) assert.ok(id in rules, `the page check pushes «${id}», which is not in its list`);
for (const [expr, rules, what] of [[coverAnatomyOff, COVER, 'cover'], [resultAnatomyOff, RESULT, 'result']])
  for (const id of Object.keys(rules)) assert.ok(expr.includes(`off.push('${id}')`), `the ${what} rule «${id}» is never measured`);

// Which covers are measured: a game's, not a hub's, not a parked lab game's
assert.ok(measuresCover('reinas', 'queens/') && measuresCover('photon', 'labs/photon/'));
assert.ok(!measuresCover('copa', 'cup/') && !measuresCover('today', 'today/') && !measuresCover('julepe', 'labs/julep/'));

// The ratchet: a new break fails, an owed one does not, and a paid debt must be removed
assert.deepEqual(judge(['icon', 'tagline'], ['tagline']), { fail: ['icon'], paid: [] });
assert.deepEqual(judge([], ['tagline']), { fail: [], paid: ['tagline'] });
assert.equal(report('cover', 'x', [], []).failures, 0);
assert.equal(report('cover', 'x', ['tagline'], ['tagline']).failures, 0, 'an owed rule does not fail');
assert.equal(report('cover', 'x', ['icon'], ['tagline']).failures, 2, 'a new break fails, and so does the paid debt');
assert.match(report('result', 'x', ['order']).lines[0], /^✗ x · result anatomy \(C-22\): order/);

// The debt: real games with that screen, real rules, none parked, none empty
const debt = anatomyDebt();
for (const [kind, rules] of [['cover', COVER], ['result', RESULT]]) {
  for (const [game, owed] of Object.entries(debt[kind])) {
    assert.ok(PATHS[game], `docs/anatomy-debt.json: ${kind}.${game} is not a game of tools/e2e/paths.mjs`);
    if (kind === 'cover') assert.ok(PATHS[game].intro, `docs/anatomy-debt.json: cover.${game} has no intro in paths.mjs, so nothing measures it`);
    const route = routeOf(game);
    assert.ok(measuresCover(game, route), `docs/anatomy-debt.json: ${kind}.${game} is a hub or parked in La Bodega: nothing measures it, remove it`);
    assert.ok(Array.isArray(owed) && owed.length, `docs/anatomy-debt.json: ${kind}.${game} owes nothing, remove it`);
    for (const r of owed) assert.ok(r in rules, `docs/anatomy-debt.json: ${kind}.${game} owes «${r}», which is not a ${kind} rule`);
    assert.equal(new Set(owed).size, owed.length, `docs/anatomy-debt.json: ${kind}.${game} repeats a rule`);
  }
}
// Frozen (D-639): the games with a debt when the canon came in (2026-12-08); no other game joins
const FROZEN = {
  cover: ['agentes', 'anio', 'blackjack', 'conexiones', 'cosmic-marble', 'cryptic', 'desenredo', 'donde', 'labs/artifacts', 'labs/dominorama',
    'labs/exploding-numbers', 'labs/memory', 'letras', 'loteo', 'photon', 'pintaminas', 'puentes', 'reinas', 'rutas', 'stack', 'stick', 'sudoku',
    'tango', 'twins', 'wobbles', 'zip'],
  result: ['blackjack', 'labs/artifacts', 'photon'],
};
for (const kind of ['cover', 'result']) for (const game of Object.keys(debt[kind]))
  assert.ok(FROZEN[kind].includes(game), `docs/anatomy-debt.json: ${kind}.${game} is new debt; a game is born with the canon's anatomy (C-22)`);

const count = k => Object.values(debt[k]).reduce((n, l) => n + l.length, 0);
console.log(`✓ anatomy (C-22): ${Object.keys(COVER).length} cover rules, ${Object.keys(RESULT).length} result rules; debt: ${count('cover')} on ${Object.keys(debt.cover).length} covers, ${count('result')} on ${Object.keys(debt.result).length} results`);
