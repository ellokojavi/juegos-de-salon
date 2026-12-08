// Drift: the storm gauge (storm.js; the owner, 2026-12-07, for all the same day): drifting, the gauge's canvas
// charges; a turbo fired pops its name crackling (`.dr-boom--zap`); the 🔧 panel offers
// the bar's length and keeps it. Raced by the autopilot through the page's own loop, at 390 and 320 px,
// with a shot of the charge (D-570). It asserts on the page's state, never on pixels.
//   node tools/e2e/drift/storm.mjs
import { output } from '../output.mjs';
import { launch } from '../cdp.mjs';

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
  // The bar is a share of the width (the owner, 2026-12-07: «proporcional al ancho»): 46 %, at least 120 px
  const len = await b.evaluate("(w => Math.max(120, Math.round(w * 0.46)))(innerWidth)");
  ok(await b.evaluate(`(b => b && Math.round(b.right - b.left - 14) === ${len})(window.__drift.stormBox)`), `${width}: the bar is ${len} px, 46 % of the width (${await b.evaluate('(b => b && Math.round(b.right - b.left - 14))(window.__drift.stormBox)')})`);
  // The 🔧 panel: the bar's length, kept on this phone
  await b.evaluate("document.getElementById('btn-tune').click(); 1");
  ok(await b.until("[...document.querySelectorAll('#tuning-layer input[type=range]')].some(i => /barra de turbo/.test(i.getAttribute('aria-label')))", 3000), `${width}: the 🔧 panel offers «Largo de la barra de turbo»`);
  await b.evaluate("(i => { i.value = 60; i.dispatchEvent(new Event('input', { bubbles: true })); })([...document.querySelectorAll('#tuning-layer input[type=range]')].find(i => /barra de turbo/.test(i.getAttribute('aria-label')))); 1");
  ok(await b.evaluate("JSON.parse(localStorage.getItem('juegos-de-salon:drift:tuning')).view.stormShare === 60"), `${width}: the length picked is kept`);
  await b.close();
}
console.log(failures ? `✗ ${failures} failed` : '✓ storm: the gauge charges, strikes and takes its length from the 🔧 panel');
process.exit(failures ? 1 : 0);
