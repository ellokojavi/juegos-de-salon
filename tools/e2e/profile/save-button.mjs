// 🏅 The big «Crear perfil y subir mi tiempo» under a result played with no profile (lab flag `save-score-button`):
// Reinas given up to its result: the house engine's result (cup/game.js), as every game built on it; the
// games in their own folder go through `avisoPartida`/`finDePartida` → `ofrecerContar`, the same button. Flag
// held off: the one sign-in line, no button. On: the big cyan button (puntaje) instead, full width, its text whole,
// one yellow button still, and a tap opens the sign-in form with the PIN field. Then Derrape's result (a ?test run
// never reaches the board) with the button put in its #save-slot: above «Jugar otra vez», which stays above the fold.
// Spanish at 390 px and Portuguese, the longest texts, at 320 px (Derrape there); English is measured by the lint's budget. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch } from '../cdp.mjs';
import { doubleTap } from '../double-tap.mjs';

const OUT = output('/tmp/profile-save-button');
const SITE = process.env.SITE || 'http://localhost:8765';
const FLAG = 'save-score-button';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const TEXT = { es: '🏅 Crear perfil y subir mi puntaje', en: '🏅 Make a profile and post my score', pt: '🏅 Criar perfil e enviar minha pontuação' };
const TIME = { es: '🏅 Crear perfil y subir mi tiempo', en: '🏅 Make a profile and post my time', pt: '🏅 Criar perfil e enviar meu tempo' };
const MEASURE = `(()=>{const b=document.getElementById('rk-guardar');if(!b)return 'null';const r=b.getBoundingClientRect();
  return JSON.stringify({txt:b.textContent.trim(),w:r.width,l:r.left,rr:innerWidth-r.right,top:r.top,bottom:r.bottom,cyan:b.classList.contains('btn--cyan'),
  over:b.scrollWidth>b.clientWidth+1,yellow:[...document.querySelectorAll('.btn--yellow')].filter(x=>x.offsetParent).length,hscroll:document.documentElement.scrollWidth>innerWidth})})()`;

for (const [lang, width] of [['es', 390], ['pt', 320]]) {
  const b = await launch({ dir: `${OUT}/p-${lang}`, out: OUT, width, height: 812 });
  const ev = e => b.evaluate(e);
  const toResult = async () => {
    await b.open(`${SITE}/queens/?test&lang=${lang}`, 2500);
    await ev(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', '${lang}'); 1`);
    await b.open(`${SITE}/queens/?test&lang=${lang}`, 2500);
    ok(await b.until(`!!document.getElementById('btn-empezar')`, 8000), `${lang}: the cover`);
    await ev(`document.getElementById('btn-empezar').click(); 1`);
    ok(await b.until(`!!document.getElementById('btn-rendirse')`, 9000), `${lang}: the board`);
    await ev(`window.confirm = () => true; document.getElementById('btn-rendirse').click(); 1`);
    ok(await b.until(`!!document.getElementById('btn-fin')`, 5000), `${lang}: given up`);
    await ev(`document.getElementById('btn-fin').click(); 1`);
    ok(await b.until(`window.__copa?.estado.pantalla === 'resultado'`, 6000), `${lang}: the result`);
  };
  try {
    await toResult();
    ok(await b.until(`!!document.querySelector('.rk-invita--destacada')`, 6000), `${lang}: flag off, the one sign-in card`);
    await new Promise(r => setTimeout(r, 1200));
    ok(!(await ev(`!!document.getElementById('rk-guardar')`)), `${lang}: flag off, no big button`);

    b.flags({ [FLAG]: 'lab' });
    await toResult();
    ok(await b.until(`!!document.getElementById('rk-guardar')`, 6000), `${lang}: flag on, the big button`);
    const r = JSON.parse(await ev(MEASURE));
    console.log(`  ${lang} ${width}px: «${r.txt}» ${Math.round(r.w)} px wide, margins ${Math.round(r.l)}/${Math.round(r.rr)}`);
    ok(r.txt === TEXT[lang], `${lang}: it says «${TEXT[lang]}» (${r.txt})`);
    ok(r.cyan && r.yellow <= 1, `${lang}: cyan, still one yellow button (C-19)`);
    ok(!r.over && !r.hscroll, `${lang}: its text whole, no sideways scroll at ${width} px`);
    ok(Math.abs(r.l - r.rr) <= 1, `${lang}: even margins`);
    await ev(`document.getElementById('rk-guardar').scrollIntoView({block:'center'}); 1`);
    await b.shot(`queens-${lang}-${width}`);
    await ev(`document.getElementById('rk-guardar').click(); 1`);
    ok(await b.until(`!!document.querySelector('.rk-guardar details[open] #rk-pin')`, 3000), `${lang}: a tap opens the sign-in form, open, with its PIN`);
    await b.shot(`queens-form-${lang}-${width}`);

    // Derrape's result: the button in its slot, above «Jugar otra vez» (at 320 px, where the fold is tightest)
    if (width === 320) {
    await b.open(`${SITE}/drift/?test&lang=${lang}`, 3000);
    await ev(`localStorage.setItem('juegos-de-salon:drift:orient', '{"pick":"portrait"}'); 1`);
    await b.open(`${SITE}/drift/?test&lang=${lang}`, 3000);
    ok(await b.until(`!!window.__drift`, 10000), `${lang}: Derrape's cover`);
    await b.until(`!!document.getElementById('btn-play')?.offsetParent`, 8000); await doubleTap(b, '#btn-play');
    ok(await b.until(`window.__drift.S?.live`, 20000), `${lang}: Derrape's race`);
    await ev(`window.__drift.autopilot(true); 1`);
    ok(await b.until(`document.querySelector('#screen-result.active')`, 60000), `${lang}: Derrape's result`);
    await ev(`import('/assets/js/ranking.js').then(m => { const s = document.getElementById('save-slot'); s.replaceChildren(m.botonGuardar({ que: 'time' })); s.hidden = false; }); 1`);
    ok(await b.until(`!!document.getElementById('rk-guardar')`, 3000), `${lang}: the button in Derrape's slot`);
    await new Promise(r => setTimeout(r, 600));
    const d = JSON.parse(await ev(`(()=>{const m=${MEASURE};const a=document.getElementById('btn-again').getBoundingClientRect();return JSON.stringify({...JSON.parse(m),againTop:a.top,againBottom:a.bottom,ih:innerHeight})})()`));
    ok(d.txt === TIME[lang], `${lang}: Derrape's says «${TIME[lang]}»`);
    ok(d.bottom <= d.againTop, `${lang}: above «Jugar otra vez» (gap ${Math.round(d.againTop - d.bottom)} px)`);
    ok(d.againBottom <= d.ih, `${lang}: «Jugar otra vez» still above the fold (${Math.round(d.againBottom)} of ${d.ih})`);
    ok(!d.over && !d.hscroll && Math.abs(d.l - d.rr) <= 1, `${lang}: whole, even margins, no sideways scroll`);
    await b.shot(`drift-${lang}-${width}`);
    }
    ok(!b.errors.length, `${lang}: no console errors` + (b.errors.length ? ': ' + b.errors[0].slice(0, 160) : ''));
  } catch (e) { ok(false, `${lang}: ${e.message}`); }
  await b.close?.();
}
console.log(failures ? `\n✗ ${failures} failed` : '\n✓ all passed');
process.exit(failures ? 1 : 0);
