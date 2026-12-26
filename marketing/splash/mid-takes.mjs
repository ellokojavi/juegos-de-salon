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

  /* --- The splash's older clips, again from the middle (their first takes end on the solved board) --- */
  // 🚇 Rutas rotas: its second board (the first is solved before the take): rectangles dragged and turned, one
  // tried and turned back, the lines coming together; stopped with one turn still to make
  'routes-play': {
    url: `/routes/${MID}`, mid: true, board: '#rr-tablero', ready: `${playing('#rr-tablero .rr-pieza')} && !!window.__rutas`,
    setup: async (ev, b) => {
      for (const r of [...JSON.parse(await ev(`JSON.stringify(window.__rutas.t.revuelta)`))].reverse()) { await ev(`window.__rutas.girar(${JSON.stringify(r)}); 1`); await sleep(600); }
      if (!(await b.until(`window.__rutas.J.etapa === 1 && !document.querySelector('#rr-tablero.bloqueado')`, 8000))) throw new Error('routes: the second board did not come');
      await sleep(800);
    },
    play: async (ev, b) => {
      // The scramble undone, last turn first, with a turn tried and taken back after the first; never the last
      // one, nor any turn that would leave the board solved
      const plan = JSON.parse(await ev(`import('/cup/games/routes/engine.js').then(m => { const t = window.__rutas.t, undo = [...t.revuelta].reverse();
        const tries = [{ f1: 0, c1: 1, f2: 1, c2: 2 }, { f1: 1, c1: 0, f2: 2, c2: 1 }, { f1: 0, c1: 0, f2: 0, c2: 1 }];
        let e = window.__rutas.estado; const out = [];
        const take = r => { const n = m.girar(e, r); if (m.resuelto(t.piezas, n)) return false; e = n; out.push(r); return true; };
        for (let k = 0; k < undo.length - 1; k++) {
          if (!take(undo[k])) break;
          if (k === 0) { const w = tries.find(r => !m.resuelto(t.piezas, m.girar(e, r))); if (w) { take(w); take(w); } }
        }
        return JSON.stringify(out); })`));
      const cell = async (f, c) => JSON.parse(await ev(`(() => { const r = document.getElementById('rr-tablero').getBoundingClientRect(), s = r.width / 3; return JSON.stringify([r.left + (${c} + 0.5) * s, r.top + (${f} + 0.5) * s]); })()`));
      await sleep(400);
      for (const r of plan) {
        await drag(b, await cell(r.f1, r.c1), await cell(r.f2, r.c2), r.f1 === r.f2 && r.c1 === r.c2 ? 60 : 420);
        await sleep(800);
      }
    },
  },
  // 📐 Loteo (numbers): plots dragged out one by one on the first board, five of its seven
  'plots-play': {
    url: `/plots/${MID}&mode=numbers`, mid: true, board: '#lt-tablero', ready: `${playing('#lt-tablero')} && !!window.__loteo`,
    play: async (ev, b) => {
      const { sol, lado } = JSON.parse(await ev(`JSON.stringify({ sol: window.__loteo.P.t.solucion, lado: window.__loteo.P.t.lado })`));
      const cell = async (f, c) => JSON.parse(await ev(`(() => { const r = document.getElementById('lt-tablero').getBoundingClientRect(), s = r.width / ${lado}; return JSON.stringify([r.left + (${c} + 0.5) * s, r.top + (${f} + 0.5) * s]); })()`));
      await sleep(500);
      for (const r of sol.slice(0, -2)) {
        await drag(b, await cell(r.f1, r.c1), await cell(r.f2, r.c2), 520);
        await sleep(750);
      }
    },
  },
  // 🖌️ Pintaminas: the brush picked, cells painted row by row (the background ones with the other brush); the
  // drawing is still half hidden when it stops
  'paint-mines-play': {
    url: `/paint-mines/${MID}`, mid: true, board: '#pm-tablero', ready: `${playing('#pm-tablero .pm-casilla')} && !!window.__pintaminas`,
    play: async (ev, b) => {
      const t = JSON.parse(await ev(`JSON.stringify(window.__pintaminas.p)`));
      const brush = k => (k === 0 ? '#btn-fondo' : k === 1 ? '#btn-tinta' : '#btn-tinta2');
      let now = null;
      await sleep(400);
      for (let i = 0; i < 19; i++) {
        if (t.dadas.includes(i)) continue;
        if (t.sol[i] !== now) { now = t.sol[i]; await tap(ev, b, brush(now)); await sleep(220); }
        await tap(ev, b, `#pm-tablero .pm-casilla[data-i="${i}"]`);
        await sleep(t.sol[i] ? 240 : 120);
      }
    },
  },
  // 🚅 Tren en Vilo: the stage's beams dragged in one by one with the mouse; stopped two beams short, before
  // 🚂 Probar (the train crossing is the stage's end). The gauge's words hidden, so one clip serves every language
  'bridges-play': {
    url: '/bridges/?test', mid: true, view: [600, 844], size: 480,
    before: `window.__rnd = Math.random; Math.random = () => 0.99; document.head.insertAdjacentHTML('beforeend', '<style>.tv-medidor-titulo, .tv-medidor text { display: none } #tester-ribbon { display: none !important }</style>'); 1`,
    // The scene's middle, as a square as tall as the scene
    frame: async ev => JSON.parse(await ev(`(() => { const r = document.querySelector('.tv-lienzo').getBoundingClientRect(); return JSON.stringify({ x: r.left + (r.width - r.height) / 2, y: r.top, width: r.height, height: r.height }); })()`)),
    ready: `${playing('.tv-lienzo')} && !!window.__trenCopa`,
    play: async (ev, b) => {
      const { beams, deck } = JSON.parse(await ev(`(() => { const t = window.__trenCopa, e = t.etapas[t.J.etapa]; return JSON.stringify({ beams: e.solucion, deck: t.J.vigas.map(v => [v.a, v.b]) }); })()`));
      const k = ([a, c]) => [a.join(','), c.join(',')].sort().join('|');
      const has = new Set(deck.map(k));
      const at = async ([x, y]) => JSON.parse(await ev(`(() => { const c = document.querySelector('.tv-lienzo'), r = c.getBoundingClientRect(), s = c._m.escala; return JSON.stringify([r.left + (${x} + 1.3) * s, r.top + (c._v.arriba - (${y})) * s]); })()`));
      // In an order that can be laid (a beam starts at a joint already there), then all but the last two
      const left = beams.filter(x => !has.has(k(x))), order = [], laid = new Set(deck.flatMap(([a, c]) => [a.join(','), c.join(',')]));
      for (let pass = 0; pass < 4; pass++) for (const x of left) if (!order.includes(x) && (laid.has(x[0].join(',')) || laid.has(x[1].join(',')))) { order.push(x); laid.add(x[0].join(',')); laid.add(x[1].join(',')); }
      await ev(`Math.random = window.__rnd; 1`);
      await sleep(400);
      const placed = new Set(deck.flatMap(([a, c]) => [a.join(','), c.join(',')]));
      for (const beam of order.slice(0, -2)) {
        const [p, q] = placed.has(beam[0].join(',')) ? [await at(beam[0]), await at(beam[1])] : [await at(beam[1]), await at(beam[0])];
        await drag(b, p, q, 420);
        placed.add(beam[0].join(',')); placed.add(beam[1].join(','));
        await sleep(380);
      }
    },
  },
  // #️⃣ Sudoku (easy, the 6×6): a cell tapped and its digit pressed, one after another; half the board left
  'sudoku-play': {
    url: `/sudoku/${MID}`, flags: { sudoku: 'all' }, mid: true, board: '#sd-board', ready: `${playing('#sd-board .sd-cell')} && !!window.__sudoku`,
    play: async (ev, b) => {
      const st = JSON.parse(await ev(`JSON.stringify(window.__sudoku.state())`));
      const todo = st.cells.map((d, i) => (d ? -1 : i)).filter(i => i >= 0).slice(0, 9);
      await sleep(400);
      for (const i of todo) {
        await tap(ev, b, `#sd-board .sd-cell[data-i="${i}"]`);
        await sleep(280);
        await tap(ev, b, `#sd-key-${st.solution[i]}`);
        await sleep(420);
      }
    },
  },
  // 🎲 Dominorama: its second board (the first is solved before the take): a domino turned in the tray with
  // taps, then a tap lays it on the board; all but the last one
  'dominorama-play': {
    url: `/dominorama/${MID}`, flags: { dominorama: 'all' }, mid: true, board: '#dm-tablero', before: CLEAN,
    ready: `${playing('#dm-tablero')} && !!window.__dominorama`,
    setup: async (ev, b) => {
      await ev(`window.__dominorama.solveBoard(); 1`);
      if (!(await b.until(`/ 2 /.test(document.getElementById('dm-marcador')?.textContent || '') && !document.querySelector('#dm-tablero.resuelto')`, 8000))) throw new Error('dominorama: the second board did not come');
      await sleep(600);
    },
    play: async (ev, b) => {
      const steps = JSON.parse(await ev(`(() => { const t = window.__dominorama.board(); return JSON.stringify(t.solucion.map(s => {
        const a = t.celdas[s.a], c = t.celdas[s.b], vertical = a.c === c.c, first = vertical ? (a.r < c.r ? 0 : 1) : (a.c < c.c ? 0 : 1);
        return { f: s.f, giro: (vertical ? 1 : 0) + (first ? 2 : 0), cell: first ? s.b : s.a };
      })); })()`));
      await sleep(400);
      for (const s of steps.slice(0, -1)) {
        for (let k = 0; k < (s.giro || 4); k++) { await tap(ev, b, `#dm-bandeja .dm-ficha[data-f="${s.f}"]`); await sleep(60); }
        await tap(ev, b, `#dm-tablero .dm-celda[data-i="${s.cell}"]`);
        await sleep(650);
      }
    },
  },
  // 💫 Fotón (first stage of the day's seed): mirrors dragged from the tray onto the board, the last one left
  // the wrong way, ▶ Encender, the light runs and misses a star (its faint dashed beam stays), then a tap turns
  // that mirror; the take stops there, before the stage is lit
  // 💫 Fotón won (the icon view's turning tile, icon-flip.js SHOTS; the owner, 2026-12-12: «una animación en la que la
  // secuencia se hace bien y el usuario gana»): every mirror placed the right way, fired, the beam lights every star and
  // the stage is cleared. Unlike the welcome's takes it shows the end: the win is the point
  'photon-win': {
    url: `/photon/?test`, flags: { photon: 'all' }, mid: true, board: '#board', start: 'btn-play', view: [600, 844],
    before: CLEAN, poster: 0.85,
    ready: `!!window.__photon?.level && document.getElementById('s-play').classList.contains('active')`,
    setup: async () => { await sleep(2000); },
    play: async (ev, b) => {
      const sol = JSON.parse(await ev(`JSON.stringify(window.__photon.level.solution)`));
      const cell = async ([c, r]) => JSON.parse(await ev(`(() => { const k = document.getElementById('canvas').getBoundingClientRect(), u = k.width / 6.8; return JSON.stringify([k.left + (0.4 + ${c} + 0.5) * u, k.top + (0.4 + ${r} + 0.5) * u]); })()`));
      await sleep(300);
      for (const m of sol) {
        await drag(b, await center(ev, '#tray .tray-mirror:not(:disabled)'), await cell(m), 550);
        await sleep(250);
        // placed as «/»: a «\» is turned by a tap
        if (m[2] === 1) { const [x, y] = await cell(m); await b.tap(x, y); await sleep(250); }
      }
      await sleep(200);
      await tap(ev, b, '#btn-fire');
      // The cleared stage held: the icon's shot ends on it (and does not loop back to the empty board)
      await sleep(7000);
    },
  },

  'photon-play': {
    url: `/photon/?test`, flags: { photon: 'all' }, mid: true, board: '#board', start: 'btn-play', view: [600, 844],
    before: CLEAN,
    ready: `!!window.__photon?.level && document.getElementById('s-play').classList.contains('active')`,
    // the stage's number shown big at the start goes before the take
    setup: async () => { await sleep(2000); },
    play: async (ev, b) => {
      const sol = JSON.parse(await ev(`JSON.stringify(window.__photon.level.solution)`));
      const cell = async ([c, r]) => JSON.parse(await ev(`(() => { const k = document.getElementById('canvas').getBoundingClientRect(), u = k.width / 6.8; return JSON.stringify([k.left + (0.4 + ${c} + 0.5) * u, k.top + (0.4 + ${r} + 0.5) * u]); })()`));
      await sleep(500);
      for (const [i, m] of sol.entries()) {
        await drag(b, await center(ev, '#tray .tray-mirror:not(:disabled)'), await cell(m), 650);
        await sleep(350);
        // placed as «/»: a «\» is turned by a tap, except the last, left the wrong way for the light to show it
        const last = i === sol.length - 1;
        if (m[2] === 1 && !last) { const [x, y] = await cell(m); await b.tap(x, y); await sleep(300); }
        if (m[2] === 0 && last) { const [x, y] = await cell(m); await b.tap(x, y); await sleep(300); }
        await sleep(250);
      }
      await tap(ev, b, '#btn-fire');
      await sleep(2600);
      const lastM = sol[sol.length - 1], [x, y] = await cell(lastM);
      await b.tap(x, y);
      await sleep(900);
    },
  },

  'double-up-play': {
    url: `/double-up/?test`, flags: { 'double-up': 'all' }, mid: true, board: '#board', start: 'btn-start', view: [600, 844],
    // The calls over the board are words: out of the picture, so one clip serves the three languages
    before: `${CLEAN.replace('visibility: hidden }', 'visibility: hidden } #combo { display: none !important }')}; localStorage.removeItem('juegos-de-salon:double-up:session');`,
    ready: `!!window.__doubleUp?.state() && document.getElementById('screen-play').classList.contains('active')`,
    // A board of the middle of a game, and no first-game finger over it
    setup: async ev => {
      await ev(`(() => { let id = 1; const cells = [[0,2,0,0],[4,0,2,0],[16,8,4,2],[64,32,16,8]].flat().map(v => v ? { id: id++, v } : null);
        localStorage.setItem('juegos-de-salon:double-up:record-solo', JSON.stringify({ taught: 1 })); document.getElementById('ghost').hidden = true;
        window.__doubleUp.set({ seed: 'take', cells, luck: 20, nextId: id, score: 812, moves: 60, limit: 160, top: 128, reached: false, over: false }); return 1; })()`);
      await sleep(400);
    },
    // Swipes that keep the big tiles in their corner: each one picked with the game's own engine, looking one swipe ahead
    play: async (ev, b) => {
      const pick = () => ev(`import('/double-up/engine.js').then(E => { const s = window.__doubleUp.state(), W = [0,0,1,2, 6,5,4,3, 7,8,9,10, 20,14,12,11];
        const worth = x => x.cells.reduce((n, t, i) => n + (t ? t.v * W[i] : 40), 0), moves = q => E.DIRS.map(d => [d, E.move(q, d)]).filter(([, r]) => r.moved);
        return moves(s).map(([d, r]) => [d, r.gained * 6 + Math.max(0, ...moves(r.state).map(([, n]) => worth(n.state) + n.gained * 6))]).sort((a, c) => c[1] - a[1])[0][0]; })`);
      const [x, y] = await center(ev, '#board'), go = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      for (let k = 0; k < 12; k++) {
        const [dx, dy] = go[await pick()];
        await drag(b, [x - dx * 70, y - dy * 70], [x + dx * 70, y + dy * 70], 170);
        await sleep(430);
      }
    },
  },
};
