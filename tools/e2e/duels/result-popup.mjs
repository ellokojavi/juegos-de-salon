// The home page's pop-up for duels that ended while the player was away (lab flag rivals, assets/js/duel-result.js),
// with real duels of the test store and a signed-in player: one won (🏆), one lost (💀), and five at once (a row
// each, as many as fit). At 390×844 and 320×568: opened by the home page itself, a card and not the whole screen, no
// sideways scroll, the buttons inside and 44 px, closed by ✕, Esc, a tap outside and «Seguir», once per duel, never
// for one I finished myself nor with «Avisos de duelos» off. Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
import { measureMargins } from '../margins-common.mjs';
import { mkdirSync } from 'node:fs';

const OUT = output('/tmp/duels-result-popup');
mkdirSync(OUT, { recursive: true });
const SITE = process.env.SITE || 'http://localhost:8765';
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) process.exitCode = 1; };

// Each duel: whether I win it; `mine`: I play its last round
const CASES = [
  { id: 'won', duels: [{ win: 1 }], close: `document.querySelector('.dr-x').click()` },
  { id: 'lost', duels: [{ win: 0 }], close: `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))` },
  { id: 'several', duels: [{ win: 1 }, { win: 0, g: 'sudoku' }, { win: 1, g: 'zip' }, { win: 1 }, { win: 0 }], close: `document.querySelector('.dr-capa').click()` },
  { id: 'mine', duels: [{ win: 1, mine: 1 }], none: 'a duel I finished myself is not told' },
  { id: 'off', duels: [{ win: 1 }], off: 1, none: 'with «Avisos de duelos» off it never opens' },
];

// Both sizes side by side, each in its own browser
await Promise.all([[390, 844], [320, 568]].map(async ([width, height]) => {
  const b = await launch({ dir: `${OUT}/profile-${width}`, out: OUT, width, height, clock: true });
  b.flags({ rivals: 'all' });
  const ev = expr => b.evaluate(expr);
  try {
    for (const c of CASES) {
      await b.go(`${SITE}/queens/`, 300);
      // The home page's own one reload a session (a launch flag that changed) is out of the way of the measures
      await ev(`localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem('juegos-de-salon:lanza-recarga', '1'); 1`);
      const set = await ev(`import('/assets/js/jugador.js').then(async ({ jugador }) => {
        const J = await jugador(), c = ${JSON.stringify(c)};
        await J.crear('Josefina Antonia', '2222'); const rival = J.yo(); J.salir();
        await J.crear('Javi', '1111');
        const D = await J.duelos(), play = async (id, s) => { for (const k of [0, 1]) { await D.empezar(id, k); await D.anotar(id, k, { s, ms: 60000 }); } };
        const ids = [];
        for (const x of c.duels) { const d = await D.retar({ b: rival.jid, bn: rival.n, g: x.g || 'reinas', f: 'bo3' }); ids.push(d.id); if (!x.mine) await play(d.id, x.win ? 90 : 40); }
        J.salir(); await J.entrar('Josefina Antonia', '2222');
        await new Promise(r => setTimeout(r, 20));
        for (const [k, x] of c.duels.entries()) await play(ids[k], 60);
        J.salir(); await J.entrar('Javi', '1111');
        await new Promise(r => setTimeout(r, 20));
        for (const [k, x] of c.duels.entries()) if (x.mine) await play(ids[k], x.win ? 90 : 40);
        if (c.off) localStorage.setItem('juegos-de-salon:duel-alerts', 'off');
        return 'set';
      }).catch(e => 'error: ' + e)`);
      ok(set === 'set', `${width} ${c.id}: the duels are set up (${set})`);
      await b.go(`${SITE}/`, 1000);
      if (c.none) { await sleep(3000); ok(!(await ev(`!!document.querySelector('.dr-capa')`)), `${width} ${c.id}: ${c.none}`); continue; }
      const shown = await b.until(`!!document.querySelector('.dr-capa .dr-pie .btn')`, 9000);
      ok(shown, `${width} ${c.id}: the home page opens it`);
      if (!shown) continue;
      ok(await ev(`[...document.querySelectorAll('#duel-end-css, #duel-result-css, link[data-duels]')].every(x => x.sheet)`), `${width} ${c.id}: drawn with its styles already there`);
      await sleep(1000);
      const m = JSON.parse(await ev(`JSON.stringify((() => {
        const card = document.querySelector('.dr-card'), r = card.getBoundingClientRect();
        const ins = x => { const q = x.getBoundingClientRect(); return q.left >= r.left - 1 && q.right <= r.right + 1; };
        const x = document.querySelector('.dr-x').getBoundingClientRect();
        const over = [...card.querySelectorAll('.de-titulo, .dr-sub')].filter(n => { const g = document.createRange(); g.selectNodeContents(n); return [...g.getClientRects()].some(q => q.right > x.left && q.left < x.right && q.top < x.bottom && q.bottom > x.top); }).length;
        return { scroll: document.documentElement.scrollWidth > innerWidth, margin: r.left >= 15 && innerWidth - r.right >= 15 && r.top >= 15 && innerHeight - r.bottom >= 15, h: Math.round(r.height), inner: card.scrollHeight - card.clientHeight,
          btns: [...card.querySelectorAll('button, .dr-pie a')].every(n => n.getBoundingClientRect().height >= 44), pie: card.querySelector('.dr-pie').getBoundingClientRect().bottom <= r.bottom,
          inside: [...card.querySelectorAll('.dl-cara, .dl-lado b, .dr-fila, .de-titulo')].every(ins), over, rows: card.querySelectorAll('.dr-fila').length, hidden: (l => l ? l.scrollHeight - l.clientHeight : 0)(card.querySelector('.dr-lista')), more: card.querySelector('.dr-lista + .dr-sub')?.textContent || '', title: card.querySelector('.de-titulo').innerText };
      })())`));
      await b.shot(`${c.id}-${width}`);
      console.log(`  ${width} ${c.id}: ${m.title.replace('\n', ' ')} · card ${m.h}/${height} px, hidden inside ${m.inner} px`);
      ok(!m.scroll && m.inside, `${width} ${c.id}: no sideways scroll, everything inside the card`);
      ok(m.margin, `${width} ${c.id}: a card with the page around it, not the whole screen`);
      ok(m.btns && m.pie && m.inner <= 1, `${width} ${c.id}: every button is 44 px tall and in sight`);
      ok(!m.over, `${width} ${c.id}: ✕ covers no text`);
      if (c.id === 'several') ok(m.rows === (height < 640 ? 3 : 4) && m.hidden <= 1 && m.more.includes(String(5 - m.rows)), `${width} several: ${m.rows} rows of five duels in full, and «${m.more}»`);
      const off = JSON.parse(await ev(measureMargins)).filter(x => /\.(dr|de|dl)-/.test(String(x)));
      ok(!off.length, `${width} ${c.id}: even margins, nothing covers the next block${off.length ? ` (${off.slice(0, 3).join('; ')})` : ''}`);
      if (c.id === 'lost') {
        await b.go(`${SITE}/`, 1000);
        ok(await b.until(`!!document.querySelector('.dr-capa .dr-pie .btn')`, 9000), `${width} lost: a page loaded again before it was closed shows it again`);
      }
      await ev(`${c.close}; 1`);
      ok(!(await ev(`!!document.querySelector('.dr-capa') || document.body.style.overflow === 'hidden'`)), `${width} ${c.id}: it closes and gives the page back`);
      await b.go(`${SITE}/`, 4000);
      ok(!(await ev(`!!document.querySelector('.dr-capa')`)), `${width} ${c.id}: and it does not come back`);
      if (c.id === 'won') {
        await ev(`localStorage.removeItem('juegos-de-salon:duels-results-seen'); 1`);
        await b.go(`${SITE}/`, 1000);
        await b.until(`!!document.querySelector('#dr-main')`, 9000);
        await ev(`document.querySelector('#dr-main').click(); 1`);
        ok(await b.until(`/Josefina/.test(document.getElementById('dl-hoja')?.textContent || '')`, 6000), `${width} won: ⚔️ Rematch opens the new duel against the same rival`);
      }
    }
  } finally { await b.close(); }
}));
