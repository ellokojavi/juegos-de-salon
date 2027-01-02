// node public/assets/js/result-once.test.mjs — what a result says about the ranking, true and once (C-19). The owner's phone,
// 2026-12-24: «¡Tu mejor puntaje!» over «¡Récord nuevo!», and under them a ranking still showing the score just beaten.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const files = execFileSync('git', ['grep', '-l', 'avisoPartida(', '--', 'public/*.js'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n')
  .filter(f => f !== 'public/assets/js/ranking.js' && f !== 'public/assets/js/games.js');

/** The arguments of each `avisoPartida({ … })` in a source, braces matched. */
export function calls(source) {
  const out = [];
  for (const m of source.matchAll(/\bavisoPartida\(\{/g)) {
    let i = m.index + m[0].length, depth = 1;
    for (; depth && i < source.length; i++) depth += source[i] === '{' ? 1 : source[i] === '}' ? -1 : 0;
    out.push(source.slice(m.index, i));
  }
  return out;
}
assert.equal(calls("avisoPartida({ a: { b: 1 }, alAnotar: () => { x(); } }); avisoPartida({ c })").length, 2);

const stale = [], twice = [];
for (const f of files) {
  const s = readFileSync(ROOT + f, 'utf8');
  if (calls(s).some(c => !/\balAnotar\b/.test(c))) stale.push(f);
  // A game that keeps its own record on the phone says it only to whoever has no profile
  if (/\bT\.(?:newBest|newRecord)\b/.test(s) && !/\bleerYo\(\)/.test(s)) twice.push(f);
}
assert.ok(files.length > 10, `found the results that rank (${files.length})`);
assert.deepEqual(stale, [], `${stale.join(', ')}: avisoPartida without alAnotar leaves the ranking under it as it was before this game: pass alAnotar: () => table.recargar()`);
assert.deepEqual(twice, [], `${twice.join(', ')}: says its own new record and avisoPartida says it again to a signed-in player: show it only when !leerYo() (C-19)`);
console.log(`✓ result-once: ${files.length} results that rank read their table again and say the record once`);
