// 📅 Uno al día's ticket under the result of a game whose exits share a row with another button: Generala's
// «Cambiar de modo» beside «Volver al menú» (Dudo's result has the same row). On 2026-12-22 the ticket went inside
// half of that row, squeezed to a column, and stretched the other button to its height: queens/today-card.mjs could
// not see it, since Reinas has no such row. Spanish at 390 px, Portuguese at 320 px. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { PATHS } from '../paths.mjs';

const OUT = output('/tmp/generala-today-card');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };

for (const [lang, width] of [['es', 390], ['pt', 320]]) {
  const b = await launch({ dir: `${OUT}/p-${lang}`, out: OUT, width, height: 812, clock: true });
  try {
    b.flags({ 'solo-result-today-card': 'all', 'solo-result-compact': 'all' });
    await b.open(`${SITE}/generala/?test&lang=${lang}`, 1500);
    await b.evaluate(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', '${lang}'); 1`);
    await b.open(`${SITE}/generala/?test&lang=${lang}`, 1500);
    for (const step of PATHS.generala.final) { await b.evaluate(`(()=>{ ${step} ; return 1})()`); await sleep(600); }
    ok(await b.until(`!!document.querySelector('#screen-result.active .uad-fin')`, 12000), `${lang}: the result, with the ticket`);
    await sleep(800);
    const r = JSON.parse(await b.evaluate(`(()=>{const t=document.querySelector('.uad-fin'),x=document.getElementById('fin-salidas'),row=x.parentElement;
      const rt=t.getBoundingClientRect(),rr=row.getBoundingClientRect(),hs=[...row.querySelectorAll('.btn')].map(k=>Math.round(k.getBoundingClientRect().height));
      return JSON.stringify({n:hs.length,hs,tw:Math.round(rt.width),rw:Math.round(rr.width),gap:Math.round(rt.top-rr.bottom),hscroll:document.documentElement.scrollWidth>innerWidth})})()`));
    console.log(`  ${lang} ${width}px: buttons ${r.hs.join('/')} px tall, ticket ${r.tw} of ${r.rw} px wide, ${r.gap} px under the row`);
    ok(r.n === 2 && r.hs.every(h => h >= 44 && h <= 80), `${lang}: both buttons of the row keep a button's height`);
    ok(Math.abs(r.tw - r.rw) <= 1, `${lang}: the ticket takes the whole width`);
    ok(r.gap >= 8 && r.gap <= 16, `${lang}: under the row, at the stack's own gap (${r.gap} px)`);
    ok(!r.hscroll, `${lang}: no sideways scroll`);
    await b.shot(`generala-ticket-${lang}-${width}`);
  } catch (e) { ok(false, `${lang}: ${e.message}`); }
  await b.close?.();
}
process.exit(failures ? 1 : 0);
