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
    await b.evaluate(`localStorage.setItem('juegos-de-salon:drift:orient', '{"pick":"portrait"}'); 1`);
    await b.go(SITE + '/drift/');
    await b.evaluate("document.querySelectorAll('.splash-close, [data-close]').forEach(x => x.click()); 1");
    await doubleTap(b, '#btn-play');
    // (another circuit is tried only inside a race, as the panel's chip does: the cover is always the week's)
    ok(await b.until("document.querySelector('#screen-play.active') && !!window.__drift.g", 4000) && await b.evaluate(`window.__drift.tryStage('${id}'); 1`) && await b.until(`window.__drift.g?.track.id === '${id}'`, 4000), `${width} ${id}: «Jugar» opens the stage, and the panel's pick races ${id}`);
    ok(await b.evaluate(`window.__drift.g.track.id === '${id}' && window.__drift.g.track.setting === '${setting}' && window.__drift.g.track.pts[0].w === ${WIDTH[setting]}`), `${width} ${id}: the ${setting} circuit, its road ${WIDTH[setting]} m wide`);
    ok(await b.evaluate('window.__drift.g.track.crowds.length > 0 && window.__drift.heardCrowds === (window.__drift.crowdLab ? window.__drift.g.track.crowds.length : 0)'), `${width} ${id}: the race's sound hears its crowds, only with the lab's drift-crowd`);
    ok(await b.evaluate("window.__drift.g.track.fanGroups.some(q => q.n < 15) && window.__drift.g.track.fanGroups.every(q => (q.clip >= 2) === (q.n < 15))"), `${width} ${id}: the handfuls of fans sing the few voices, the bigger groups the clapping (lab drift-handfuls)`);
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
  // A circuit tried in a race is let go on the cover, and never kept (the owner, 2026-12-10: the cover is always the week's)
  if (!only) {
    const week = `import('/drift/tracks.js').then(T => T.courseName(T.courseFor(Date.now())))`, name = () => b.evaluate("document.getElementById('week-name').textContent");
    await b.go(SITE + '/drift/');
    await b.evaluate("document.querySelectorAll('.splash-close, [data-close]').forEach(x => x.click()); 1");
    await doubleTap(b, '#btn-play');
    await b.until("document.querySelector('#screen-play.active') && !!window.__drift.g", 4000);
    await b.evaluate("window.__drift.tryStage('v03'); 1"); await b.until("window.__drift.g?.track.id === 'v03'", 4000);
    await b.evaluate("window.__drift.pause(); 1"); await sleep(200);
    await b.evaluate("document.getElementById('btn-leave').click(); 1");
    const want = (await b.evaluate(week)).toLowerCase();
    ok(await b.until("document.querySelector('#screen-intro.active')", 4000) && (await name()).toLowerCase() === want, `${width}: back on the cover after trying Barrio Neón, the cover is the week's («${await name()}»)`);
    await b.go(SITE + '/drift/');
    ok((await name()).toLowerCase() === want && !/v03/.test(await b.evaluate("localStorage.getItem('juegos-de-salon:drift:tuning') || ''")), `${width}: reloaded, the week's still: the circuit tried is not kept`);
  }
  // The recorded boxer engine (boxer.js) plays only with its flag, and the old engine without it
  if (!only) {
    for (const [state, on] of [['off', false], ['all', true]]) {
      b.flags({ 'drift-boxer': state });
      await b.go(SITE + '/drift/');
      await b.evaluate("document.querySelectorAll('.splash-close, [data-close]').forEach(x => x.click()); 1");
      await doubleTap(b, '#btn-play');
      await b.until('window.__drift.audio.hz > 0', 8000);
      ok(on ? await b.until('window.__drift.audio.boxer === true', 8000) : await b.evaluate('window.__drift.audio.boxer === false'), `${width}: drift-boxer ${state}: the ${on ? 'recorded boxer' : 'old engine'} plays (${await b.evaluate('JSON.stringify(window.__drift.audio)')})`);
    }
  }
  // The realistic light (realism.js) draws only with its flag, at each level of quality, by day and at night
  if (!only) {
    const bad = /WebGL|GL_INVALID|shader/i;
    for (const [state, q] of [['off', 2], ['all', 0], ['all', 1], ['all', 2]]) {
      b.flags({ 'drift-realism': state }); b.logs.length = 0;
      await b.go(SITE + '/drift/?realism=' + q);
      await b.evaluate("document.querySelectorAll('.splash-close, [data-close]').forEach(x => x.click()); 1");
      await doubleTap(b, '#btn-play');
      await b.until("document.querySelector('#screen-play.active') && !!window.__drift.g", 4000);
      if (state === 'off') { ok(await b.evaluate('window.__drift.world.real === null'), `${width}: drift-realism off: the race has the light it always had`); continue; }
      await b.evaluate("window.__drift.tryStage('v03'); 1"); await b.until("window.__drift.g?.track.id === 'v03'", 4000);
      // (realism.js may arrive after the race opened, on a slow runner: the race takes it while its clock waits, #2467)
      await b.until(`window.__drift.world?.real${q === 2 ? '?.post' : ''}`, 20000);
      const real = await b.evaluate('window.__drift.world.real'), glErr = await b.evaluate("(() => { const c = document.getElementById('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'); return gl.getError(); })()");
      ok(real?.tier === q && real.post === (q === 2) && !glErr && !b.logs.some(l => bad.test(l)), `${width}: drift-realism at level ${q}: the city at night is drawn${q === 2 ? ', its lights glowing' : ''}, with no error of the graphics (${JSON.stringify(real)}, ${glErr})`);
      await b.shot(`realism-${q}-${width}`);
    }
    // The pits' people and the marshal on the crowd's bodies (pit-people.js): only with their flag, on top of the realistic light
    for (const state of ['off', 'all']) {
      b.flags({ 'drift-realism': 'all', 'drift-pit-crew': state }); b.logs.length = 0;
      await b.go(SITE + '/drift/?realism=1');
      await b.evaluate("document.querySelectorAll('.splash-close, [data-close]').forEach(x => x.click()); 1");
      await doubleTap(b, '#btn-play');
      await b.until("document.querySelector('#screen-play.active') && !!window.__drift.g", 4000);
      await b.evaluate("window.__drift.tryStage('c01'); 1"); await b.until("window.__drift.g?.track.id === 'c01' && !!window.__drift.world?.real?.people", 20000);
      const team = await b.evaluate('window.__drift.world.real.people.team ?? null');
      ok((state === 'all' ? team > 0 : team === null) && !b.logs.some(l => bad.test(l)), `${width}: drift-pit-crew ${state}: ${state === 'all' ? `${team} of the pits' people near, on the crowd's bodies` : 'the old ones stand'}, with no error of the graphics`);
      await b.shot(`pit-crew-${state}-${width}`);
    }
    b.flags({ 'drift-realism': 'off', 'drift-pit-crew': 'off' });
  }
  await b.close();
}
console.log(failures ? `✗ ${failures} failed` : '✓ venues: the eight settings raced and shot');
process.exit(failures ? 1 : 0);
