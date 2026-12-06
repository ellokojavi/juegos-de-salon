// Every screen visual.mjs photographs has its reference, or its game is in VISUAL_SKIP with a reason.
// Caught here in `tests`, not as "❌ no reference" in end-to-end: Derrape's launch (#2174, #2175,
// 2026-12-06) made its intro a visual screen with no reference and went red twice (failure c397a61488).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { visualScreens } from './paths.mjs';

test('each visual screen has its reference in tools/e2e/visual/ref or a VISUAL_SKIP reason', () => {
  const missing = visualScreens()
    .map(s => `${s.part}-${s.screen}`)
    .filter(name => !existsSync(new URL(`./visual/ref/${name}.png`, import.meta.url)));
  assert.deepEqual(missing, [], `no reference for ${missing.join(', ')}: run node tools/e2e/visual.mjs --update --part <game> (or the "Visual references" workflow) and commit it, or add the game to VISUAL_SKIP in paths.mjs with why`);
});
