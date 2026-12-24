// Ejecutar: node public/assets/js/uno-al-dia-avisos.test.mjs
// Los avisos de Uno al día en el celular (D-230): lo que le cuenta al aviso (su último día, su racha,
// su semana).
import assert from 'node:assert/strict';

const m = new Map();
globalThis.localStorage = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
const { datosAviso } = await import('./uno-al-dia-avisos.js');
const { anotar, numDia } = await import('./uno-al-dia.js');

assert.deepEqual(datosAviso(), {}, 'sin jugar, nada que contar');
for (const f of ['2026-10-05', '2026-10-06', '2026-10-07']) anotar(f, { j: 'reinas', s: 50, ms: 1 });
assert.deepEqual(datosAviso(), { u: numDia('2026-10-07'), c: 3, k: 0, m: 3, sp: 's2026-41', sn: 3 });

// El recordatorio de cada día es el aviso diario: no hay recordatorio en el calendario del celular
const m2 = await import('./uno-al-dia-avisos.js');
assert.equal(m2.ics, undefined);

// The app icon carries no number (D-657): nothing on the site puts one there
const { readFileSync } = await import('node:fs');
const { execFileSync } = await import('node:child_process');
const site = new URL('../../', import.meta.url);
const badges = execFileSync('git', ['ls-files', '-z', '*.js', '*.html'], { cwd: site, encoding: 'utf8', maxBuffer: 1e8 }).split('\0')
  .filter(f => { try { return f && readFileSync(new URL(f, site), 'utf8').includes('setApp' + 'Badge'); } catch { return false; } });
assert.deepEqual(badges, [], 'a number on the app icon reads as an unread message');

console.log('uno-al-dia-avisos: ok');
