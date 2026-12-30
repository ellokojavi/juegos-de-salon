// Launched flags whose gate is still in the code: the list is true, and the ones over 30 days only shrink (D-651)
import assert from 'node:assert/strict';
import { asked, gates, overdue, launchedGates, siteFiles, debt, calledLab, nowForAll, gameDocs, GRACE } from './flag-gates.mjs';
import { snapshot } from './flags-snapshot.mjs';

assert.deepEqual(asked(`flag('a-b').then(x); flagGuess("c"); const PRIZE_FLAG = 'd'; const R = { flag: 'e' }; m.flag( 'f' )`), ['a-b', 'c', 'd', 'e', 'f']);
assert.deepEqual(asked(`hashtag('x'); go('profile'); flag(id)`), [], 'a word that happens to be a flag id is not a gate');
assert.deepEqual(gates([['p.js', `flag('a'); flag('a')`], ['q.js', `flag('a'); flag('zz')`]], ['a']), { a: ['p.js', 'q.js'] });
assert.deepEqual(launchedGates({ a: { state: 'all', at: Date.UTC(2026, 10, 1) }, b: { state: 'lab', at: 1 }, c: { state: 'all', at: 1 } }, { a: [], b: [] }), { a: '2026-11-01' });
assert.deepEqual(overdue({ new: '2026-12-01', old: '2026-11-01', edge: '2026-11-24' }, '2026-12-24'), ['old'], `${GRACE} days are allowed, ${GRACE + 1} are not`);

const d = debt(), held = gates(siteFiles()), snap = snapshot();
const fix = 'run: node tools/agents/flag-gates.mjs sync';
const gone = Object.keys(d.launched).filter(id => !held[id]);
assert.deepEqual(gone, [], `docs/flag-gates-debt.json: ${gone.join(', ')} no longer has a gate; ${fix}`);
const missing = Object.keys(held).filter(id => snap[id]?.state === 'all' && !d.launched[id]);
assert.deepEqual(missing, [], `docs/flag-gates-debt.json: ${missing.join(', ')} on for all with a gate, not listed; ${fix}`);
assert.deepEqual(d.entries, overdue(d.launched, d.asOf), `docs/flag-gates-debt.json: entries are the ones over ${GRACE} days on asOf; ${fix}`);
// A game's doc never calls the lab's what everyone has (2026-12-30: a session believed it and told the owner so)
const all = { a: '2026-12-01' };
assert.equal(nowForAll('**X (lab, `a`)** **In the lab, `a`** **In the lab (flag `a`, 2026):** (lab, `b`)', all), '**X (on for all since 2026-12-01, `a`)** **On for all since 2026-12-01, `a`** **On for all since 2026-12-01 (flag `a`, 2026):** (lab, `b`)');
for (const [f, text] of gameDocs()) assert.deepEqual(calledLab(text, d.launched).map(([, id]) => id), [], `${f} says «lab» of flags that are on for all; ${fix}`);
console.log(`✓ flag-gates: ${Object.keys(d.launched).length} launched with a gate, ${d.entries.length} over ${GRACE} days (rules.test.mjs refuses more)`);
