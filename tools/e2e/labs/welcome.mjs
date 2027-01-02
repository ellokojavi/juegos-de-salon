// The first-visit welcome's prototype (/labs/welcome/, the owner 2026-12-11): the window opens over the home
// page, says what the site is, asks who plays and what kind of game, and the dice lands on ONE game with
// Play; «Otra opción» rolls another, ‹ Atrás goes back, ✕ closes. Measured at 390, 502 (the owner's phone)
// and 320 px: the window fits the screen without scrolling inside, and no option is under 44 px.
// The variant behind the flag `welcome` (assets/js/welcome.js, the page's default; the dice is `?variant=dice`): «Bienvenido a Juegos de Salón», then a row of cards to swipe, each a game's
// clip with its name and Play; the kinds narrow the row and «Juego al azar» throws the home page's dice.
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
  await b.go(`${SITE}/labs/welcome/?variant=dice`, 800);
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
  // Without WebGL the dice is a flat icon and the game shows at once (welcome.js's fallback): say so, not «it did not roll»
  ok(await ev(`!document.querySelector('.welcome-dado .azar-sin-3d')`), 'the browser draws the 3D dice (WebGL; on a machine with no GPU cdp.mjs needs --enable-unsafe-swiftshader)');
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

// The second variant: «Bienvenido a Juegos de Salón» with what the site is, then the games: the kinds over the row,
// the card on stage playing, a swipe to the next, and the dice among the games of the kind chosen. 390 × 664 is a
// phone with the browser's bars showing
const fitsBox = async (sel, w, what) => {
  const m = JSON.parse(await ev(`(() => { const v = document.querySelector(${JSON.stringify(sel)}), r = v.getBoundingClientRect();
    const small = [...v.querySelectorAll('button, a')].filter(n => n.offsetParent && n.getBoundingClientRect().height < 44).map(n => n.textContent.trim());
    return JSON.stringify({ top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight, scrolls: v.scrollHeight > v.clientHeight + 1, wide: document.documentElement.scrollWidth > innerWidth, small: [...new Set(small)] }); })()`));
  ok(m.top >= 0 && m.bottom <= m.h && !m.wide && !m.scrolls, `${w} px, ${what}: it fits the screen (${m.top}–${m.bottom} of ${m.h})`);
  ok(!m.small.length, `${w} px, ${what}: nothing to tap under 44 px${m.small.length ? ` (${m.small.join(', ')})` : ''}`);
};
for (const [w, h] of [[390, 760], [390, 664], [502, 1010], [320, 568]]) {
  await b.resize(w, h);
  await b.go(`${SITE}/labs/welcome/`, 800);
  ok(await b.until(`document.querySelectorAll('.welcome .welcome-puntos li').length === 4`, 8000), `${w} × ${h}: the welcome opens with the site's four points`);
  await b.settle();
  const title = await ev(`document.querySelector('.welcome .splash-titulo').textContent`);
  ok(/^Bienvenido a\s+Juegos de Salón$/.test(title), `it is called «${title.replace(/\s+/g, ' ')}»`);
  const points = await ev(`document.querySelector('.welcome-puntos').textContent`);
  ok(/\d+\s*juegos/i.test(points) && /Pocos minutos/.test(points) && /con amigos/.test(points) && /Gratis/.test(points), 'how many games, how short, with whom and free');
  await fitsBox('.welcome', w, 'the welcome');
  const xClear = await ev(`(() => { const x = document.querySelector('.welcome .splash-x').getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(document.querySelector('.welcome .splash-titulo'));
    return [...g.getClientRects()].every(t => t.right <= x.left || t.bottom <= x.top || t.top >= x.bottom); })()`);
  ok(xClear, `${w} px: the ✕ covers none of «Bienvenido a Juegos de Salón»`);
  await b.shot(`carousel-0-welcome-${w}x${h}`);

  await click('.welcome .btn--yellow');
  ok(await b.until(`document.querySelectorAll('.vitrina-carta').length > 20`, 4000), '«Ver los juegos» opens the row with every game');
  await b.settle();
  await fitsBox('.vitrina', w, 'the games');
  const m = JSON.parse(await ev(`(() => { const c = document.querySelector('.vitrina-carta.activa').getBoundingClientRect(), next = document.querySelectorAll('.vitrina-carta')[1].getBoundingClientRect();
    const x = document.querySelector('.vitrina .splash-x').getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(document.querySelector('.vitrina-titulo'));
    return JSON.stringify({ centred: Math.abs((c.left + c.right) / 2 - innerWidth / 2) < 2, peek: Math.round(innerWidth - next.left), first: document.querySelector('.vitrina-carta.activa').dataset.game,
      clear: [...g.getClientRects()].every(t => t.right <= x.left || t.bottom <= x.top || t.top >= x.bottom),
      kinds: [...document.querySelectorAll('.vitrina-tipos .chip-btn')].map(n => n.textContent), on: document.querySelector('.vitrina-tipos .on').textContent }); })()`));
  ok(m.clear, `${w} px: the ✕ covers none of the title`);
  ok(m.centred && m.peek >= 16, `${w} px: the first card (${m.first}) sits in the middle and the next one peeks ${m.peek} px`);
  // The chips are the home page's rows, with their names: never «Pulso» or «Palabras», which the home page does not show (D-643)
  const homeRows = JSON.parse(await ev(`import('/assets/js/home-carousels.js').then(async m => { const { PORTADA } = await import('/assets/js/games.js'); const { COMMON } = await import('/assets/js/i18n.js');
    return JSON.stringify(m.shelves(PORTADA).map(r => r.emoji + ' ' + m.shelfTitle(r.id, 'es', COMMON.es))); })`));
  ok(JSON.stringify(m.kinds) === JSON.stringify(['Todos', ...homeRows]) && m.on === 'Todos', `the home page's rows over the cards, «Todos» chosen (${m.kinds.join(' · ')})`);
  ok(!m.kinds.some(k => /Pulso|Palabras/.test(k)), 'no name the home page does not show');
  const chipsIn = await ev(`(() => { const t = document.querySelector('.vitrina-tipos'); return t.scrollWidth <= t.clientWidth + 1 && [...t.children].every(c => { const r = c.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }); })()`);
  ok(chipsIn, `${w} px: every filter chip is in sight, none behind a slide (the owner, 2026-12-11)`);
  const wide = await ev(`JSON.stringify([...document.querySelectorAll('.vitrina-nombre')].filter(n => n.scrollWidth > n.clientWidth + 1 || n.getBoundingClientRect().right > n.closest('.vitrina-carta').getBoundingClientRect().right).map(n => n.textContent))`);
  ok(wide === '[]', `${w} px: every game's name fits its card on one line${wide === '[]' ? '' : ` (${wide})`}`);
  const clips = await ev(`document.querySelectorAll('.vitrina-carta video').length === document.querySelectorAll('.vitrina-carta').length`);
  ok(clips, 'every card plays a clip of its game, none shows only its icon');
  ok(await b.until(`(() => { const v = document.querySelector('.vitrina-carta.activa video'); return v && !v.paused && v.currentTime > 0; })()`, 6000), 'its clip plays');
  await b.shot(`carousel-1-games-${w}x${h}`);
  // A swipe: the row moves one card on, the next takes the stage and the first one stops
  await ev(`(() => { const r = document.querySelector('.vitrina-fila'), c = r.children[1]; r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: 'instant' }); })()`);
  ok(await b.until(`document.querySelectorAll('.vitrina-carta')[1].classList.contains('activa')`, 3000), 'after a swipe the next card is on stage');
  ok(await ev(`document.querySelector('.vitrina-carta video').paused`), 'and the first clip stops');
  const href = await ev(`document.querySelector('.vitrina-carta.activa a.btn').getAttribute('href')`);
  ok(/^https?:\/\/[^/]+\/[a-z-]+\/$/.test(href), `its Play opens the game's cover (${href})`);

  // A row narrows the cards to its games, back at the first; the same games the home page's row holds
  await click('.vitrina-tipos .chip-btn[data-row="friends"]');
  await b.settle();
  const friends = JSON.parse(await ev(`JSON.stringify({ games: [...document.querySelectorAll('.vitrina-carta')].map(n => n.dataset.game), on: document.querySelector('.vitrina-tipos .on').dataset.row,
    first: document.querySelector('.vitrina-carta.activa') === document.querySelector('.vitrina-carta') })`));
  const homeOf = id => ev(`import('/assets/js/home-carousels.js').then(async m => { const { PORTADA } = await import('/assets/js/games.js'); return JSON.stringify(m.shelves(PORTADA).find(r => r.id === '${id}').games.map(g => g.id)); })`).then(JSON.parse);
  ok(friends.on === 'friends' && friends.first && JSON.stringify(friends.games) === JSON.stringify(await homeOf('friends')), `«Solo o con amigos» leaves the home page's row (${friends.games.join(', ')})`);
  if (w === 390 && h === 760) await b.shot(`carousel-2-friends-${w}x${h}`);
  await click('.vitrina-tipos .chip-btn[data-row="dexterity"]');
  await b.settle();
  const skill = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('.vitrina-carta')].map(n => n.dataset.game))`));
  ok(skill.length >= 2 && JSON.stringify(skill) === JSON.stringify(await homeOf('dexterity')), `«Destreza» leaves the home page's row (${skill.join(', ')})`);
  await fitsBox('.vitrina', w, 'a row chosen');
  await b.shot(`carousel-3-dexterity-${w}x${h}`);

  // The dice: the home page's own, among the games of the kind on screen, and it opens what came out
  await click('.vitrina-azar');
  ok(await b.until(`document.querySelector('.azar-capa')`, 2000), '«Juego al azar» throws the dice over everything');
  if (w === 390 && h === 760) { await sleep(900); await b.shot(`carousel-4-dice-${w}x${h}`); }
  ok(await b.until(`!location.pathname.includes('/labs/welcome')`, 8000, 200), 'and the game it landed on opens');
  const path = await ev(`location.pathname`);
  const { ALL_GAMES } = await import('../../../public/assets/js/games.js');
  const landed = ALL_GAMES.find(g => `/${g.path}` === path);
  ok(landed && skill.includes(landed.id), `a game of the row chosen (${path})`);
}
// Every look of the four points (`?points=`, compared at /labs/welcome/points/) fits the shortest phones whole
const { POINT_LOOKS } = await import('../../../public/assets/js/welcome.js');
for (const [w, h] of [[390, 664], [320, 568]]) {
  await b.resize(w, h);
  for (const look of POINT_LOOKS) {
    await b.go(`${SITE}/labs/welcome/?points=${look}`, 800);
    ok(await b.until(`document.querySelector('.welcome-puntos--${look}')`, 8000), `${w} × ${h}, «${look}»: the points in that look`);
    await b.settle();
    await fitsBox('.welcome', w, `the points as «${look}»`);
  }
}
await b.resize(390, 760);
await b.go(`${SITE}/labs/welcome/points/`, 800);
ok(await b.until(`document.querySelectorAll('.opcion .welcome-puntos').length === ${POINT_LOOKS.length}`, 8000), 'the comparison page draws every look');
await b.shot('points-compare-390');
ok(!b.errors.length, `no console errors${b.errors.length ? `: ${b.errors.slice(0, 3).join(' | ')}` : ''}`);
b.close();
console.log(failures ? `\n✗ ${failures} failed` : '\n✓ labs welcome');
process.exit(failures ? 1 : 0);
