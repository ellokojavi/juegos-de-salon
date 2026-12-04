// Drift (lab): the venues (the owner, 2026-12-04): each of the seven settings' circuits picked from the 🔧
// panel's list (`view.stage`), raced by the autopilot through the page's own loop, shot from the race camera
// at the start, in a bend and on the run, at 390 and 320 px (D-570). It asserts the circuit raced is the one
// picked, in its setting, with its own road (profiles.js width), never on pixels.
//   node tools/e2e/drift/venues.mjs [--only v03] [--at 6,14,24]
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { doubleTap } from '../double-tap.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
// The seven: one circuit of each rally setting (meadow, forest, plain) and the four venues
const ALL = { c01: 'meadow', c02: 'forest', c03: 'plain', v01: 'desert', v02: 'lakes', v03: 'city', v04: 'woods' };
const WIDTH = { desert: 14, lakes: 12, city: 11, woods: 9.5, meadow: 12, forest: 12, plain: 12 };
const only = arg('--only'), at = (arg('--at') || '5,16').split(',').map(Number);
const widths = (arg('--widths') || '390,320').split(',').map(Number);
for (const width of widths) {
  const b = await launch({ port: 0, dir: OUT + '/venues-' + width, out: OUT, width, height: 760, clock: '2026-12-02' });
  for (const [id, setting] of Object.entries(ALL)) {
    if (only && !only.split(',').includes(id)) continue;
    await b.go(SITE + '/labs/drift/');
    await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 7, tuning: {}, view: { stage: '${id}' } })); localStorage.setItem('juegos-de-salon:drift:orient', 'portrait'); 1`);
    await b.go(SITE + '/labs/drift/');
    await b.evaluate("document.querySelectorAll('.splash-close, [data-close]').forEach(x => x.click()); 1");
    await doubleTap(b, '#btn-play');
    ok(await b.until("document.querySelector('#screen-play.active') && !!window.__drift.g", 4000), `${width} ${id}: «Jugar» opens the stage`);
    ok(await b.evaluate(`window.__drift.g.track.id === '${id}' && window.__drift.g.track.setting === '${setting}' && window.__drift.g.track.pts[0].w === ${WIDTH[setting]}`), `${width} ${id}: the ${setting} circuit, its road ${WIDTH[setting]} m wide`);
    await b.until("window.__drift.S.live", 6000);
    await b.evaluate('window.__drift.autopilot(true); 1');
    let t0 = 0;
    for (const s of at) {
      await sleep((s - t0) * 1000); t0 = s;
      await b.shot(`${id}-${setting}-${s}s-${width}`);
    }
  }
  await b.close();
}
console.log(failures ? `✗ ${failures} failed` : '✓ venues: the seven settings raced and shot');
process.exit(failures ? 1 : 0);
