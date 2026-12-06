// Drift (lab): the venues (the owner, 2026-12-04): each of the eight settings' circuits (Mercer Island's the island's) picked from the 🔧
// panel's list (`view.stage`), raced by the autopilot through the page's own loop, shot from the race camera
// at the start and on the run (D-570). It asserts the circuit raced is the one picked, in its setting, with its
// own road (profiles.js width), never on pixels. By default (CI) one width and one shot each, ~30 s: the
// end-to-end groups sat 3 s under their alarm on 2026-12-04, and the full set of shots is for a person's eyes.
//   node tools/e2e/drift/venues.mjs [--shots] [--only v03] [--at 5,16] [--widths 390,320]
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { doubleTap } from '../double-tap.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
// The eight: one circuit of each rally setting (meadow, forest, plain), the four venues and Mercer Island
const ALL = { c01: 'meadow', c02: 'forest', c03: 'plain', v01: 'desert', v02: 'lakes', v03: 'city', v04: 'woods', mercer: 'island' };
const WIDTH = { desert: 14, lakes: 12, city: 11, woods: 9.5, island: 10.5, meadow: 12, forest: 12, plain: 12 };
const shots = process.argv.includes('--shots');
const only = arg('--only'), at = (arg('--at') || (shots ? '5,16' : '2')).split(',').map(Number);
const widths = (arg('--widths') || (shots ? '390,320' : '390')).split(',').map(Number);
for (const width of widths) {
  const b = await launch({ port: 0, dir: OUT + '/venues-' + width, out: OUT, width, height: 760, clock: '2026-12-02' });
  for (const [id, setting] of Object.entries(ALL)) {
    if (only && !only.split(',').includes(id)) continue;
    await b.go(SITE + '/drift/');
    await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:tuning', JSON.stringify({ v: 7, tuning: {}, view: { stage: '${id}' } })); localStorage.setItem('juegos-de-salon:drift:orient', 'portrait'); 1`);
    await b.go(SITE + '/drift/');
    await b.evaluate("document.querySelectorAll('.splash-close, [data-close]').forEach(x => x.click()); 1");
    await doubleTap(b, '#btn-play');
    ok(await b.until("document.querySelector('#screen-play.active') && !!window.__drift.g", 4000), `${width} ${id}: «Jugar» opens the stage`);
    ok(await b.evaluate(`window.__drift.g.track.id === '${id}' && window.__drift.g.track.setting === '${setting}' && window.__drift.g.track.pts[0].w === ${WIDTH[setting]}`), `${width} ${id}: the ${setting} circuit, its road ${WIDTH[setting]} m wide`);
    ok(await b.evaluate('window.__drift.g.track.crowds.length > 0 && window.__drift.heardCrowds === (window.__drift.crowdLab ? window.__drift.g.track.crowds.length : 0)'), `${width} ${id}: the race's sound hears its crowds, only with the lab's drift-crowd`);
    // (quick, for CI: the stage as it opens, on the line; with --shots it is raced)
    if (!shots) { await b.shot(`${id}-${setting}-start-${width}`); continue; }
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
console.log(failures ? `✗ ${failures} failed` : '✓ venues: the eight settings raced and shot');
process.exit(failures ? 1 : 0);
