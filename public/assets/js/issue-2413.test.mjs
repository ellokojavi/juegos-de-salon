// #2413: with the Christmas skin on, a player's phone flickered until the game could not be seen. The snow
// swayed with `margin-left`, so the whole page was laid out again on every frame, and each drop carried a
// `filter` of its own. A skin runs on every page, all the time, over the games: it moves only with what the
// phone's graphics chip does alone, and nothing that falls or floats carries a filter.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const ASSETS = new URL('../', import.meta.url);
const SHEETS = ['css/season.css', ...readdirSync(new URL('season/', ASSETS)).filter(f => f.endsWith('.css')).map(f => `season/${f}`)];
const CHEAP = new Set(['transform', 'translate', 'rotate', 'scale', 'opacity']);

const problems = [];
let frames = 0;
for (const sheet of SHEETS) {
  const css = readFileSync(new URL(sheet, ASSETS), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, name, body] of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) {
    frames++;
    for (const [, block] of body.matchAll(/\{([^{}]*)\}/g)) for (const [, prop] of block.matchAll(/(?:^|;)\s*([\w-]+)\s*:/g)) {
      if (!CHEAP.has(prop)) problems.push(`${sheet}: @keyframes ${name} animates \`${prop}\`: use translate, rotate, scale or opacity`);
    }
  }
  if (/(?:^|[;{\s])(?:-webkit-)?(?:backdrop-)?filter\s*:/.test(css)) problems.push(`${sheet}: a \`filter\` on something that never stops moving: draw a glow with text-shadow or box-shadow`);
}
assert.ok(frames > 10, 'the season keyframes should be found');
assert.deepEqual([...new Set(problems)], [], `a skin must stay cheap on a phone (docs/SEASONS.md):\n${problems.join('\n')}`);
console.log(`✓ skins move without relayout or filters (${frames} animations, ${SHEETS.length} sheets)`);
