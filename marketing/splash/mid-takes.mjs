// The welcome carousel's clips (2026-12-11): a take from the MIDDLE of each one-player game, recorded by
// capture.mjs (its `mid` entries). The owner's brief:
//
// - Real play: moves on the real board through real input (the mouse over the page, as a finger would: taps
//   and drags), at a pace one can follow. Nothing drawn, no cover, no instructions.
// - Never the end of a game: the take stops before the last moves, so no solved board, no result and no
//   score summary ever shows; it loops (its end dissolves into its start).
// - Calm: no camera; what moves is the game. Square, muted.
// - A game whose board carries words is recorded per language (`lang`): `<game>-es.mp4`, so `-en` and `-pt`
//   can follow; a board with no words is one file for every language.
//
// Each entry: `url`, `ready` (the board is up), `board` (its selector, shot as a square) or `frame` (the
// selectors whose union is shot, or a function giving the rectangle), `view` (the window, when the picture
// needs more than a phone's width), `size` (the clip's px), `setup` (before the take: earlier boards solved
// fast, a picture that loads late), `play` (the take itself) and `poster` (how far into the take its still is,
// 0 to 1: a move half made, never a board caught between two states).
import { sleep } from '../../tools/e2e/cdp.mjs';

const SEED = 'KQRST';
const MID = `?test&seed=${SEED}`;
/** The tester's tab (a `?test` page's own) and the rules under the board stay out of the picture; the rules keep their place. */
const CLEAN = `document.head.insertAdjacentHTML('beforeend', '<style>#tester-ribbon { display: none !important } #jugar-reglas { visibility: hidden }</style>'); 1`;
const playing = sel => `!document.getElementById('cuenta') && !!document.querySelector('${sel}')`;
/** An engine's export called in the page itself: the same board the page built from the seed. */
const engine = (ev, game, call) => ev(`import('/cup/games/${game}/engine.js').then(m => JSON.stringify(${call}))`).then(JSON.parse);
const center = async (ev, sel) => JSON.parse(await ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`));
const tap = async (ev, b, sel) => { const [x, y] = await center(ev, sel); await b.tap(x, y); };
const mouse = (b, type, [x, y]) => b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
/**
 * The pressed mouse from `p` to `q` in `ms`, eased at both ends. By the clock, not by steps: Chrome answers
 * each move when it has painted it, so a count of steps would take as long as the machine is busy.
 */
const glide = async (b, p, q, ms) => {
  const t0 = Date.now();
  for (let k = 0; k < 1;) {
    k = Math.min(1, (Date.now() - t0) / ms);
    const e = k * k * (3 - 2 * k);
    await mouse(b, 'mouseMoved', [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e]);
  }
};
const drag = async (b, p, q, ms) => { await mouse(b, 'mousePressed', p); await glide(b, p, q, ms); await mouse(b, 'mouseReleased', q); };
/** A point of Desenredo's own 1000 × 1000 space, on the page. */
const knotSpot = async (ev, [x, y]) => JSON.parse(await ev(`(() => { const r = document.querySelector('.des-tablero').getBoundingClientRect(); return JSON.stringify([r.left + ${x} * r.width / 1000, r.top + ${y} * r.height / 1000]); })()`));

export const MID_TAKES = {
  // ☀️ Tango: suns and moons tapped in, a moon through its sun as the game asks; two rows stay open
  tango: {
    url: `/tango/${MID}`, mid: true, board: '.tan-grid', ready: playing('.tan-grid'),
    play: async (ev, b) => {
      const p = await engine(ev, 'tango', `m.generar('${SEED}', 1, {})`);
      // Row by row, one cell in four left for later, as someone filling in what they already know
      const cells = [...Array(p.n * (p.n - 2)).keys()].filter(i => p.dadas[i] === undefined && i % 4 !== 2);
      for (const i of cells) {
        await tap(ev, b, `.tan[data-i="${i}"]`);
        if (p.sol[i] === 2) { await sleep(60); await tap(ev, b, `.tan[data-i="${i}"]`); }
        await sleep(p.sol[i] === 2 ? 180 : 300);
      }
    },
  },
  // 👑 Reinas: a queen tapped in, then the rest of its row crossed out with one drag; five of the eight
  queens: {
    url: `/queens/${MID}`, mid: true, board: '.rej-grid', ready: playing('.rej-grid'),
    play: async (ev, b) => {
      const p = await engine(ev, 'queens', `m.generar('${SEED}', 1, {})`);
      for (const r of [0, 1, 2, 3, 4]) {
        const c = p.sol[r], cell = k => `.rej[data-i="${r * p.n + k}"]`;
        await tap(ev, b, cell(c));
        await sleep(450);
        const [from, to] = c === 0 ? [1, p.n - 1] : c === p.n - 1 ? [0, p.n - 2] : [0, p.n - 1];
        await drag(b, await center(ev, cell(from)), await center(ev, cell(to)), 420);
        await sleep(420);
      }
    },
  },
  // 〰️ Zip: its third board (5×5; the two 4×4 are solved before the take), the line drawn with one finger from
  // the 1, a breath at each number, stopped five squares short
  zip: {
    url: `/zip/${MID}`, mid: true, board: '.zip-grid', ready: playing('.zip-grid'),
    setup: async (ev, b) => {
      for (const k of [0, 1]) {
        const p = await engine(ev, 'zip', `m.nivel('${SEED}', 1, ${k})`);
        await b.until(`document.querySelectorAll('.zip-grid .zc').length === ${p.n * p.n} && !document.querySelector('.zip-grid.fin')`, 4000);
        await sleep(200);
        const at = i => center(ev, `.zc[data-i="${i}"]`);
        await mouse(b, 'mousePressed', await at(p.sol[0]));
        for (const i of p.sol.slice(1)) { await mouse(b, 'mouseMoved', await at(i)); await sleep(30); }
        await mouse(b, 'mouseReleased', await at(p.sol[p.sol.length - 1]));
        await b.until(`window.__copa && document.querySelector('.zip-hechos') && /${k + 1}/.test(document.querySelector('.zip-hechos').textContent)`, 3000);
      }
      if (!(await b.until(`document.querySelectorAll('.zip-grid .zc').length === 25 && !document.querySelector('.zip-grid.fin')`, 4000))) throw new Error('zip: the third board did not come');
      await sleep(500);
    },
    play: async (ev, b) => {
      const p = await engine(ev, 'zip', `m.nivel('${SEED}', 1, 2)`);
      const at = i => center(ev, `.zc[data-i="${i}"]`);
      const path = p.sol.slice(0, -5);
      let here = await at(path[0]);
      await mouse(b, 'mousePressed', here);
      await sleep(300);
      for (const i of path.slice(1)) {
        const next = await at(i);
        await glide(b, here, next, 170);
        here = next;
        if (p.numeros[i]) await sleep(380);
      }
      await mouse(b, 'mouseReleased', here);
    },
  },
  // 🧶 Desenredo: its third board (8 knots; the first two are solved before the take), knot by knot dragged to
  // where no thread crosses, stopped while some still do
  untangle: {
    url: `/untangle/${MID}`, mid: true, board: '.des-tablero', ready: playing('.des-tablero'),
    setup: async (ev, b) => {
      for (const k of [0, 1]) {
        const p = await engine(ev, 'untangle', `m.nivel('${SEED}', 1, ${k})`);
        await b.until(`document.querySelectorAll('.des-nudos circle').length === ${p.n}`, 6000);
        await sleep(300);
        for (let v = 0; v < p.n; v++) { await drag(b, await center(ev, `.des-nudos circle[data-v="${v}"]`), await knotSpot(ev, p.sol[v]), 80); await sleep(80); }
      }
      if (!(await b.until(`document.querySelectorAll('.des-nudos circle').length === 8`, 6000))) throw new Error('untangle: the third board did not come');
      await sleep(600);
    },
    play: async (ev, b) => {
      // As many knots as can go home with a crossing still left: the board is never shown solved
      const { p, moves } = await engine(ev, 'untangle', `(() => { const p = m.nivel('${SEED}', 1, 2), pos = p.inicio.map(q => q.slice()); let moves = 0;
        for (let v = 0; v < p.n; v++) { pos[v] = p.sol[v]; if (m.cruces(p.hilos, pos).total === 0) break; moves = v + 1; } return { p, moves }; })()`);
      for (let v = 0; v < moves; v++) {
        await drag(b, await center(ev, `.des-nudos circle[data-v="${v}"]`), await knotSpot(ev, p.sol[v]), 560);
        await sleep(380);
      }
    },
  },
  // 🕵️ Agentes (its words: one clip per language): the first clue's three agents found, the second clue comes
  // in and two of its three; two clues and six agents are left
  agents: {
    url: `/agents/${MID}`, mid: true, lang: 'es', view: [520, 844], size: 480, before: CLEAN,
    frame: ['#ag-pista', '#ag-tablero'], poster: 0.4, ready: `${playing('#ag-tablero')} && !!window.__agentes`,
    play: async (ev, b) => {
      const t = JSON.parse(await ev(`JSON.stringify(window.__agentes.t)`));
      const of = k => t.cartas.map((c, i) => [c, i]).filter(([c]) => c.tipo === 'agente' && c.p === k).map(([, i]) => i);
      await sleep(500);
      for (const i of of(0)) { await tap(ev, b, `.ag-carta[data-i="${i}"]`); await sleep(850); }
      await sleep(700);
      for (const i of of(1).slice(0, -1)) { await tap(ev, b, `.ag-carta[data-i="${i}"]`); await sleep(850); }
    },
  },
  // 🔤 Toque y Fama: Palabra (its words: one clip per language): two words typed and tried, their marks come
  // back, and a third one half typed. This seed's secret is MUSLO
  word: {
    url: `/word/${MID}`, mid: true, lang: 'es', view: [600, 844], size: 480, before: CLEAN,
    frame: ['.letras-juego .entry', '[data-tablero="intentos"]'], room: 76, ready: playing('.letras-juego .keypad'),
    play: async (ev, b) => {
      const type = async w => { for (const l of w) { await tap(ev, b, `.keypad button[data-d="${l}"]`); await sleep(200); } };
      for (const w of ['SALIR', 'MUNDO']) { await type(w); await sleep(350); await tap(ev, b, '.keypad .ok'); await sleep(900); }
      await type('MUS');
    },
  },
  // 📅 ¿En qué año? (its milestones: one clip per language): a year typed and confirmed, how close it was, and
  // the next milestone with its first digits; four more are left
  year: {
    url: `/year/${MID}`, mid: true, lang: 'es', view: [560, 844], size: 480, before: CLEAN,
    frame: ['.anio-juego > p:first-child', '.anio-juego .keypad'], poster: 0.27, ready: playing('.anio-juego .keypad'),
    play: async (ev, b) => {
      const type = async v => { for (const d of v) { await tap(ev, b, `.keypad button[data-d="${d}"]`); await sleep(330); } };
      await sleep(400);
      await type('1890');
      await sleep(300); await tap(ev, b, '.keypad .ok');
      await sleep(2300);
      await tap(ev, b, '#btn-siguiente');
      await sleep(1100);
      await type('19');
    },
  },
  // 📍 ¿Dónde queda? (the city's name: one clip per language): the globe turned to South America, a pin dropped
  // near Arica and confirmed, the distance drawn, and the next city comes; three more are left
  where: {
    url: `/where/${MID}`, mid: true, lang: 'es', view: [480, 566], size: 480, before: CLEAN,
    frame: () => ({ x: 0, y: 86, width: 480, height: 480 }), poster: 0.36, ready: playing('.mapa-globo'),
    // The globe's satellite picture arrives after the page
    setup: async () => { await sleep(3000); },
    play: async (ev, b) => {
      const on = async (lat, lon) => JSON.parse(await ev(`JSON.stringify(document.querySelector('.mapa-globo').globo.aPantalla(${lat}, ${lon}))`));
      await sleep(300);
      await drag(b, [200, 330], [300, 300], 900);
      await sleep(500);
      const pin = await on(-16.2, -67.4);
      await b.tap(pin[0], pin[1]);
      await sleep(1100);
      await tap(ev, b, '#btn-confirmar');
      await sleep(2600);
      await tap(ev, b, '#btn-siguiente');
      await sleep(900);
      await drag(b, [260, 330], [215, 345], 700);
    },
  },
};
