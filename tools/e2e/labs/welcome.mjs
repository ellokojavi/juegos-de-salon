// The first-visit welcome's prototype (/labs/welcome/, the owner 2026-12-11): the window opens over the home
// page, says what the site is, asks who plays and what kind of game, and the dice lands on ONE game with
// Play; «Otra opción» rolls another, ‹ Atrás goes back, ✕ closes. Measured at 390, 502 (the owner's phone)
// and 320 px: the window fits the screen without scrolling inside, and no option is under 44 px.
// Its second variant (`?variant=carousel`): a row of cards to swipe, each a game's clip with its name and Play; only the
// card in the middle plays, the last card leads to the whole list.
// Prints ✗ if anything fails.
import { output } from '../output.mjs';
import { launch, sleep } from '../cdp.mjs';
const OUT = output('/tmp/labs-welcome');
const b = await launch({ dir: `${OUT}/p`, out: OUT, width: 390, height: 760 });
const ev = e => b.evaluate(e);
const SITE = process.env.SITE || 'http://localhost:8765';
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) failures++; };
const click = sel => ev(`document.querySelector(${JSON.stringify(sel)}).click()`);
const fits = async (w, what) => {
  const m = JSON.parse(await ev(`(() => { const s = document.querySelector('.welcome'), r = s.getBoundingClientRect();
    const small = [...s.querySelectorAll('button, a')].filter(n => n.offsetParent && n.getBoundingClientRect().height < 44).map(n => n.textContent.trim());
    return JSON.stringify({ top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight, scrolls: s.scrollHeight > s.clientHeight + 1, wide: document.documentElement.scrollWidth > innerWidth, small }); })()`));
  ok(!m.scrolls && m.top >= 0 && m.bottom <= m.h && !m.wide, `${w} px, ${what}: the window fits the screen (${m.top}–${m.bottom} of ${m.h})`);
  ok(!m.small.length, `${w} px, ${what}: nothing to tap under 44 px${m.small.length ? ` (${m.small.join(', ')})` : ''}`);
};

for (const [w, h] of [[390, 760], [502, 1010], [320, 568]]) {
  await b.resize(w, h);
  await b.go(`${SITE}/labs/welcome/`, 800);
  ok(await b.until(`document.querySelectorAll('.welcome .welcome-opcion').length === 2`, 8000), `${w} px: the welcome opens with its two answers`);
  await b.settle();
  const lead = await ev(`document.querySelector('.welcome .splash-lead').textContent`);
  ok(/más de \d+ juegos cortos/.test(lead) && /Gratis/.test(lead), `it says what the site is (${JSON.stringify(lead)})`);
  await fits(w, 'the welcome');
  await b.shot(`welcome-1-hello-${w}`);

  // With someone: only the kinds that have a game for two or more, and back
  await click('.welcome-opcion:nth-child(2)');
  await b.settle();
  const group = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('.welcome-opcion')].map(n => n.textContent))`));
  ok(group.length >= 3 && !group.some(t => /Pulso/.test(t)) && /Sorpréndeme/.test(group.at(-1)), `with someone, no kind without a game (${group.join(' · ')})`);
  if (w === 390) await b.shot(`welcome-2-kind-group-${w}`);
  await click('.welcome .splash-luego');
  await b.settle();
  ok(await ev(`document.querySelectorAll('.welcome-opcion').length === 2`), '‹ Atrás goes back to the first question');

  // Alone: every kind, then the dice
  await click('.welcome-opcion:nth-child(1)');
  await b.settle();
  const solo = await ev(`document.querySelectorAll('.welcome-opcion').length`);
  ok(solo >= 5, `alone, the kinds and «Sorpréndeme» (${solo} answers)`);
  await fits(w, 'the kinds');
  await b.shot(`welcome-2-kind-${w}`);
  await click('.welcome-opcion:nth-child(2)');
  await sleep(700);
  ok(await ev(`!!document.querySelector('.welcome-dado') && !document.querySelector('.welcome-resultado.listo')`), 'the dice rolls before the game shows');
  ok(await b.until(`document.querySelector('.welcome-resultado.listo')`, 5000), 'the dice stops on a game');
  await b.settle(1200);
  const first = await ev(`document.querySelector('.welcome-nombre').textContent`);
  const href = await ev(`document.querySelector('.welcome-resultado a.btn').getAttribute('href')`);
  ok(first && /^\.\.\/\.\.\/[a-z-]+\/$/.test(href), `one game with its Play (${first} → ${href})`);
  await fits(w, 'the game');
  await b.shot(`welcome-4-game-${w}`);
  await click('.welcome-otra');
  ok(await b.until(`document.querySelector('.welcome-resultado.listo')`, 5000), '«Otra opción» rolls again');
  const second = await ev(`document.querySelector('.welcome-nombre').textContent`);
  ok(second && second !== first, `and lands on another game (${second})`);
  await click('.welcome .splash-x');
  ok(await b.until(`!document.querySelector('.splash-capa') && !document.getElementById('barra').hidden`, 2000), '✕ closes it and gives the page back');
}

// The carousel: the cards, the one on stage playing, a swipe to the next, and the window inside the screen
for (const [w, h] of [[390, 760], [502, 1010], [320, 568]]) {
  await b.resize(w, h);
  await b.go(`${SITE}/labs/welcome/?variant=carousel`, 800);
  ok(await b.until(`document.querySelectorAll('.vitrina-carta').length > 10`, 8000), `${w} px: the carousel opens with its cards`);
  await b.settle();
  const m = JSON.parse(await ev(`(() => { const v = document.querySelector('.vitrina'), r = v.getBoundingClientRect(), c = document.querySelector('.vitrina-carta.activa').getBoundingClientRect();
    const small = [...v.querySelectorAll('button, a')].filter(n => n.offsetParent && n.getBoundingClientRect().height < 44).map(n => n.textContent.trim());
    const next = document.querySelectorAll('.vitrina-carta')[1].getBoundingClientRect();
    return JSON.stringify({ top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight, wide: document.documentElement.scrollWidth > innerWidth, small: [...new Set(small)],
      centred: Math.abs((c.left + c.right) / 2 - innerWidth / 2) < 2, peek: Math.round(innerWidth - next.left), cards: document.querySelectorAll('.vitrina-carta').length,
      first: document.querySelector('.vitrina-carta.activa').dataset.game, count: document.querySelector('.vitrina-cuenta').textContent }); })()`));
  ok(m.top >= 0 && m.bottom <= m.h && !m.wide, `${w} px: the carousel fits the screen (${m.top}–${m.bottom} of ${m.h})`);
  ok(!m.small.length, `${w} px: nothing to tap under 44 px${m.small.length ? ` (${m.small.join(', ')})` : ''}`);
  const clear = await ev(`(() => { const x = document.querySelector('.vitrina .splash-x').getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(document.querySelector('.vitrina .splash-titulo'));
    return [...g.getClientRects()].every(t => t.right <= x.left || t.bottom <= x.top || t.top >= x.bottom); })()`);
  ok(clear, `${w} px: the ✕ covers none of the title`);
  ok(m.centred && m.peek >= 16, `${w} px: the first card (${m.first}) sits in the middle and the next one peeks ${m.peek} px (${m.count})`);
  ok(await b.until(`(() => { const v = document.querySelector('.vitrina-carta.activa video'); return v && !v.paused && v.currentTime > 0; })()`, 6000), 'its clip plays');
  await b.shot(`carousel-1-${w}`);
  // A swipe: the row moves one card on, the next takes the stage and the first one stops
  await ev(`(() => { const r = document.querySelector('.vitrina-fila'), c = r.children[1]; r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: 'instant' }); })()`);
  ok(await b.until(`document.querySelectorAll('.vitrina-carta')[1].classList.contains('activa')`, 3000), 'after a swipe the next card is on stage');
  ok(await ev(`document.querySelector('.vitrina-carta video').paused`), 'and the first clip stops');
  const href = await ev(`document.querySelector('.vitrina-carta.activa a.btn').getAttribute('href')`);
  ok(/^\.\.\/\.\.\/[a-z-]+\/$/.test(href), `its Play opens the game (${href})`);
  await sleep(600);
  await b.shot(`carousel-2-${w}`);
  if (w === 390) {
    await ev(`(() => { const r = document.querySelector('.vitrina-fila'); r.scrollTo({ left: r.scrollWidth, behavior: 'instant' }); })()`);
    ok(await b.until(`document.querySelector('.vitrina-carta--final.activa')`, 3000), 'the last card leads to the whole list');
    await b.shot(`carousel-3-last-${w}`);
  }
  await click('.vitrina .splash-x');
  ok(await b.until(`!document.querySelector('.splash-capa') && !document.getElementById('barra').hidden`, 2000), '✕ closes it and gives the page back');
}
ok(!b.errors.length, `no console errors${b.errors.length ? `: ${b.errors.slice(0, 3).join(' | ')}` : ''}`);
b.close();
console.log(failures ? `\n✗ ${failures} failed` : '\n✓ labs welcome');
process.exit(failures ? 1 : 0);
