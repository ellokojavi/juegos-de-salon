// Drift: the storm gauge (storm.js; the owner, 2026-12-07, for all the same day): drifting, the gauge's canvas
// charges; a turbo fired pops its name crackling (`.dr-boom--zap`); the 🔧 panel offers
// the bar's length and keeps it. Raced by the autopilot through the page's own loop, at 390 and 320 px,
// with a shot of the charge (D-570). It asserts on the page's state, never on pixels.
//   node tools/e2e/drift/storm.mjs
import { output } from '../output.mjs';
import { launch } from '../cdp.mjs';
// The bar's size comes from storm.js itself, so a new default never leaves this script behind (46 % stayed here on 2026-12-08)
import { gaugeBox, STORM_SHARE, STORM_THICK } from '../../../public/drift/storm.js';

const SITE = process.env.SITE || 'http://localhost:8765';
const OUT = output();
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) failures++; };
for (const width of [390, 320]) {
  const b = await launch({ port: 0, dir: OUT + '/storm-' + width, out: OUT, width, height: 760, clock: '2026-12-02' });
  await b.go(SITE + '/drift/?x');
  await b.evaluate(`localStorage.clear(); localStorage.setItem('juegos-de-salon:drift:orient', '{"pick":"portrait"}'); 1`);
  await b.go(SITE + '/drift/?x');
  await b.evaluate("document.getElementById('btn-play').click(); 1");
  ok(await b.until("document.querySelector('#screen-play.active') && window.__drift.S.live", 8000), `${width}: the stage opens`);
  await b.evaluate('window.__drift.autopilot(true); window.__drift.g.mode = "play"; 1');
  // (driven in real frames: a slow runner takes a while to reach a bend)
  ok(await b.until('window.__drift.g.driftLevel >= 1', 60000), `${width}: the autopilot drifts and charges a level`);
  ok(await b.until("!document.getElementById('storm').hidden && document.getElementById('storm').dataset.charge === 'charging' && !document.getElementById('turbo')", 2000), `${width}: drifting, the storm gauge charges (and the old pills are gone)`);
  await b.shot(`storm-charge-${width}`);
  ok(await b.until("!!document.querySelector('.dr-boom--zap')", 60000), `${width}: a turbo fired pops its name crackling («${await b.evaluate("document.querySelector('.dr-boom')?.textContent || ''")}»)`);
  // The widest name, level 3's, at its biggest (×1.15 its scale, the pop's peak) stays inside the screen
  // (U-10: it ran off at 390 and 320 px while being tuned), and is never smaller than today's (the owner wants it bigger)
  const peak = JSON.parse(await b.evaluate(`(() => {
    const at = zap => { const d = document.createElement('div'); d.className = 'dr-boom dr-boom--3' + (zap ? ' dr-boom--zap' : ''); d.style.animation = 'none'; d.textContent = window.__drift.T?.turbo3 || '¡Mega turbo!'; document.getElementById('stage').append(d);
      const w = Math.round(d.offsetWidth * parseFloat(getComputedStyle(d).getPropertyValue('--k')) * 1.15); d.remove(); return w; };
    return JSON.stringify({ zap: at(true), today: at(false), vw: innerWidth });
  })()`));
  ok(peak.zap <= peak.vw && peak.zap >= peak.today, `${width}: «¡Mega turbo!» crackling at its peak fits the screen and is not smaller than today's (${peak.zap} px, today ${peak.today}, screen ${peak.vw})`);
  // The bar is a share of the width (the owner, 2026-12-07: «proporcional al ancho»), its default from storm.js
  const size = () => b.evaluate('(b => b ? JSON.stringify({ len: Math.round(b.right - b.left - 14), thick: Math.round(b.bottom - b.top - 14) }) : "null")(window.__drift.stormBox)').then(JSON.parse);
  const want = gaugeBox({ W: await b.evaluate('innerWidth'), H: await b.evaluate('innerHeight') });
  let got = await size();
  ok(got?.len === want.length && got?.thick === want.thick, `${width}: the bar is ${want.length}×${want.thick} px, ${STORM_SHARE} % of the width and ${STORM_THICK} px thick (${got?.len}×${got?.thick})`);
  // The 🔧 panel: the bar's length and thickness, kept on this phone, and the bar redrawn with them
  const slider = re => `[...document.querySelectorAll('#tuning-layer input[type=range]')].find(i => ${re}.test(i.getAttribute('aria-label')))`;
  const set = (re, v) => b.evaluate(`(i => { i.value = ${v}; i.dispatchEvent(new Event('input', { bubbles: true })); })(${slider(re)}); 1`);
  await b.evaluate("document.getElementById('btn-tune').click(); 1");
  ok(await b.until(`!!${slider('/Largo de la barra de turbo/')} && !!${slider('/Grosor de la barra de turbo/')}`, 3000), `${width}: the 🔧 panel offers «Largo» and «Grosor de la barra de turbo»`);
  await set('/Largo de la barra de turbo/', 60);
  await set('/Grosor de la barra de turbo/', 20);
  ok(await b.evaluate("(v => v.stormShare === 60 && v.stormThick === 20)(JSON.parse(localStorage.getItem('juegos-de-salon:drift:tuning')).view)"), `${width}: the length and thickness picked are kept`);
  await b.evaluate("document.getElementById('btn-tune-close').click(); window.__drift.autopilot(true); 1");
  const big = gaugeBox({ W: await b.evaluate('innerWidth'), H: await b.evaluate('innerHeight'), share: 60, thick: 20 });
  ok(await b.until(`(b => b && Math.round(b.right - b.left - 14) === ${big.length} && Math.round(b.bottom - b.top - 14) === 20)(window.__drift.stormBox)`, 8000), `${width}: closed, the bar is redrawn ${big.length}×20 px (${JSON.stringify(await size())})`);
  await b.close();
}
console.log(failures ? `✗ ${failures} failed` : '✓ storm: the gauge charges, strikes and takes its length and thickness from the 🔧 panel');
process.exit(failures ? 1 : 0);
