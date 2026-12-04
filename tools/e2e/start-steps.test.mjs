// A game's start is written twice: conformance.mjs START (to save something to resume) and the paths of
// paths.mjs (the screens the language and look checks reach). A step added to one and not the other
// (#2112: «¿Cómo juegas?» before Derrape's race, answered in START only) left the languages check on the
// window, red on CI only. Here: a path that takes START's first step takes its next ones right after.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PATHS } from './paths.mjs';

const src = readFileSync(new URL('./conformance.mjs', import.meta.url), 'utf8');
const literal = src.match(/\nconst START = (\{[\s\S]*?\n\});/);
assert.ok(literal, 'conformance.mjs keeps its START table');
const START = new Function(`return ${literal[1]}`)();

const missing = [];
for (const [route, steps] of Object.entries(START)) {
  const id = route.replace(/^labs\//, ''), paths = PATHS[id];
  const after = steps.slice(1).filter(s => s !== '1');
  if (route === 'default' || !paths || !after.length) continue;
  for (const [name, path] of Object.entries(paths)) {
    const at = path.indexOf(steps[0]);
    if (at < 0) continue;
    const next = path.slice(at + 1).filter(s => s !== '1').slice(0, after.length);
    if (JSON.stringify(next) !== JSON.stringify(after)) missing.push(`${id}.${name}: after ${steps[0]} it should take ${after.join(', ')}`);
  }
}
assert.deepEqual(missing, [], 'paths.mjs: the start steps of conformance.mjs START, in order');
console.log('✓ start steps: every path that starts a game the way conformance.mjs does takes all its steps');
