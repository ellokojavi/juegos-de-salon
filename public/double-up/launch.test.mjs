// The launch splash says again the game's tile colours, scoped to itself (its sheet opens over the home page): they must
// stay the game's. And its texts come in the three languages.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const game = read('./style.css'), launch = read('./launch.css');
const token = (css, k) => css.match(new RegExp(`--${k}:\\s*([^;]+);`))?.[1].trim();
for (const k of [...[...Array(11)].map((_, i) => `tile-${2 ** (i + 1)}`), 'tile-lip', 'tile-shine', 'tile-ink-light', 'tile-ink-dark', 'cell']) {
  assert.ok(token(launch, k), `launch.css has no --${k}`);
  assert.equal(token(launch, k), token(game, k), `--${k}: launch.css and style.css say different colours`);
}
const loose = launch.replace(/\/\*[\s\S]*?\*\//g, '').match(/(^|\})\s*(\.(?!dl)[a-z-]+|:root|body|html)\b/g);
assert.equal(loose, null, `launch.css dresses the home page behind it: ${loose}`);

const src = read('./launch.js').split('export const TEXT')[1].split('\n};')[0];
const count = l => (src.match(new RegExp(`\\b${l}: `, 'g')) || []).length;
assert.ok(count('es') > 5 && count('es') === count('en') && count('es') === count('pt'), 'every line in es, en and pt');
const { showLaunch, T } = await import('./launch.js');
assert.ok(typeof showLaunch === 'function' && Object.values(T).every(ms => typeof ms === 'number'), 'it loads, and every beat is a number (the scripts shorten them)');
// Closed mid-way, a phase returns nothing: the chain stops instead of handing undefined to the next one (#2475,
// "Cannot destructure property 'core' of 'undefined'" on the home page).
const chain = read('./launch.js').match(/\(async \(\) => \{ raf = [^\n]*/)[0];
for (const phase of ['snowball', 'screenBoard']) assert.match(chain, new RegExp(`await ${phase}\\([^)]*\\); if \\(dead`), `after ${phase}() the splash checks it was not closed`);
console.log('✓ Doblete\'s launch splash: the game\'s colours, its own classes, three languages');
