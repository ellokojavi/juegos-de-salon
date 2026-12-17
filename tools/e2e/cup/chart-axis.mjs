// The "Day-by-day positions" chart's day axis: on a 14-day cup (`long` demo) the labels never touch,
// naming every other day plus the first and the last; a 7-day cup (`podium`) names all seven. At 390 and 320 px.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
const OUT = output('/tmp/cup-chart-axis');
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const WANT = { long: 'D1 D3 D5 D7 D9 D11 D14', podium: 'D1 D2 D3 D4 D5 D6 D7' };

for (const width of [390, 320]) for (const demo of Object.keys(WANT)) {
  const b = await launch({ dir: `${OUT}/p-${width}-${demo}`, out: OUT, width, height: 800 });
  await b.go(`${SITE}/cup/?test&demo=${demo}&lang=es`, 2500);
  for (let t = 0; t < 60 && !(await b.evaluate(`!!document.querySelector('svg.grafico')`)); t++) await sleep(100);
  const r = await b.evaluate(`(() => {
    const g = document.querySelector('svg.grafico'); g.scrollIntoView({ block: 'center' });
    const ts = [...g.querySelectorAll('.g-eje')].filter(t => /^D\\d/.test(t.textContent));
    const box = ts.map(t => t.getBoundingClientRect());
    return { labels: ts.map(t => t.textContent).join(' '), touching: box.some((r, i) => i && r.left < box[i - 1].right + 2) };
  })()`);
  ok(r.labels === WANT[demo] && !r.touching, `${width} px, ${demo}: the day axis reads ${r.labels}, no label touching the next`);
  await sleep(300); await b.shot(`axis-${demo}-${width}`);
  b.close();
}
if (failures) process.exit(1);
