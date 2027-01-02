// The clips of the six group games that had none (the welcome carousel, 2026-12-11): a few seconds of each one
// being PLAYED, never its cover, its setup or its end. Each take opens the real game in headless Chrome in a
// mode that needs no second phone, plays a few moves the way a player would (through the page's own buttons),
// and films a square of the play screen while they happen; ffmpeg makes a small looping MP4 (the last half
// second fades into the first, clips.md "An endless loop") and its stills: every frame is mid-game.
//
//   python3 -m http.server 8774 -d public &
//   SITE=http://localhost:8774 node marketing/splash/group-clips.mjs [liars-dice|generala|battleship|hangman|timeline|bulls-and-cows|battleship-hit|hangman-draw|timeline-drag]
//
// PROBE=1 also saves whole-screen shots at each step in /tmp/clips-groups/probe/, to choose a framing.
// Math.random is pinned to a seed before each page loads, but the pages' own ambient animations draw from it
// too, so the dice and words still change between runs: each take reads the game and plays what it finds. Every run
// leaves a contact sheet of each clip in /tmp/clips-groups/<name>-sheet.png: look at it (clips.md, step 7).
//
// Output, in public/assets/splash/: <name>.mp4 (480×480, 15 fps, muted), <name>-start.jpg (its first frame, the
// poster while it loads) and <name>.jpg (a still from the middle of the take, each game's `still`). Hangman and Timeline
// show Spanish words, so theirs are named <name>-es; the others serve every language.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { launch, sleep } from '../../tools/e2e/cdp.mjs';

const SITE = process.env.SITE || 'http://localhost:8774';
const DEST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'assets', 'splash');
const WORK = '/tmp/clips-groups';
const PROBE = !!process.env.PROBE;
const W = 480, H = 844, SIZE = 480, SEAM_FRAMES = 9;
let FPS = 15, SEAM = SEAM_FRAMES / FPS;

// The same dice, cards and words on every run
const SEEDED = seed => `(() => { let a = ${seed} >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;
// What a clip never shows: the tester's tab (localhost counts as the lab)
const CLEAN = `(() => { const s = document.createElement('style'); s.textContent = '#tester-ribbon { display: none !important }'; document.head.append(s); return 1; })()`;

/**
 * A film of one square of a `width`×`height` screen, in real time. Chrome's screencast, on a connection of
 * its own, sends a frame each time the screen changes (20 to 30 a second while dice tumble; a screenshot
 * loop manages 4, each one waits for a frame of its own). Its frames are 1x, so every screen here is at
 * least as wide as the clip. `frame(top)` chooses the square, the first `live(ms)` starts filming, `stop()` ends it.
 */
async function film(b, name, width, height) {
  const frames = [];
  let crop = null, marks = 0, t0 = 0, seconds = 0, on = false, n = 0;
  const targets = await (await fetch(`http://127.0.0.1:${b.port}/json`)).json();
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });
  const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++n, method, params }));
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.method !== 'Page.screencastFrame') return;
    send('Page.screencastFrameAck', { sessionId: m.params.sessionId });
    if (!on) return;
    if (!frames.length) t0 = Date.now();
    frames.push({ t: (Date.now() - t0) / 1000, data: m.params.data });
  };
  const f = {
    frames,
    /** The square to film: the full width of the screen, from `top` (CSS px) down. */
    frame(top) {
      crop = { x: 0, y: Math.max(0, Math.min(height - width, Math.round(top))), width, height: width };
    },
    get crop() { return crop; },
    /** Where the square starts, as a share of the screen's height (the frames are not in CSS px). */
    get cropTop() { return crop.y / height; },
    live: async ms => { if (!on) { on = true; send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 }); } await sleep(ms); },
    stop() { if (!on) return; seconds = (Date.now() - t0) / 1000; on = false; send('Page.stopScreencast'); ws.close(); },
    /** With PROBE=1, the whole screen as it is now. */
    mark: async label => {
      if (!PROBE) return;
      mkdirSync(`${WORK}/probe`, { recursive: true });
      const s = await b.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(`${WORK}/probe/${name}-${String(marks++).padStart(2, '0')}-${label}.png`, Buffer.from(s.result.data, 'base64'));
    },
    get seconds() { return seconds; },
  };
  return f;
}

/** A film → the looping MP4, its poster and its contact sheet. */
function encode(file, f, still = 0.5) {
  const dir = join(WORK, file);
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  // The screencast's frames come when the screen changes: here they become FPS a second, each tick showing
  // the last frame that had arrived by then
  const count = Math.floor(f.seconds * FPS), total = count / FPS, mp4 = join(DEST, `${file}.mp4`);
  for (let k = 0, i = 0; k < count; k++) {
    while (i + 1 < f.frames.length && f.frames[i + 1].t <= k / FPS) i++;
    writeFileSync(join(dir, `${String(k).padStart(5, '0')}.jpg`), Buffer.from(f.frames[i].data, 'base64'));
  }
  // The take from SEAM on, and its last SEAM seconds fading into its first: the end joins the start
  // (the frames are read twice: with `split`, xfade ended the clip halfway)
  const square = `crop=iw:iw:0:ih*${f.cropTop.toFixed(5)},scale=${SIZE}:${SIZE}:flags=lanczos`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-start_number', String(SEAM_FRAMES), '-i', join(dir, '%05d.jpg'),
    '-framerate', String(FPS), '-t', String(SEAM), '-i', join(dir, '%05d.jpg'), '-filter_complex',
    `[0:v]${square}[main];[1:v]${square}[head];`
    + `[main][head]xfade=transition=fade:duration=${SEAM}:offset=${(total - 2 * SEAM).toFixed(3)},format=yuv420p[v]`,
    '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-movflags', '+faststart', mp4]);
  // The poster while it loads is the loop's first frame (<name>-start.jpg); the still (<name>.jpg) is a moment of the middle
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-frames:v', '1', '-q:v', '4', join(DEST, `${file}-start.jpg`)]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', ((total - SEAM) * still).toFixed(3), '-i', mp4, '-frames:v', '1', '-q:v', '4', join(DEST, `${file}.jpg`)]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf', `select='not(mod(n,8))',scale=240:-1,tile=6x3`, '-frames:v', '1', `${WORK}/${file}-sheet.png`]);
  const gaps = f.frames.slice(1).map((x, i) => x.t - f.frames[i].t).sort((a, b) => a - b);
  console.log(`  ${file}: frames came every ${(1000 * gaps[gaps.length >> 1]).toFixed(0)} ms (median), ${(1000 * gaps[Math.floor(gaps.length * 0.9)]).toFixed(0)} ms (90th)`);
  console.log(`✓ ${file}: ${f.frames.length} frames, ${(total - SEAM).toFixed(1)} s → public/assets/splash/${file}.mp4`);
}

/** Opens a game's page clean (nothing saved, Spanish), and leaves it on its first screen. */
async function open(b, path) {
  const url = `${SITE}${path}?test&lang=es`;
  await b.go(url, 1500);
  await b.evaluate(`localStorage.clear(); localStorage.setItem('juegos-de-salon:lang', 'es'); 1`);
  await b.go(url, 2000);
  await b.evaluate(CLEAN);
}
const name = (b, n = 'Javi') => b.evaluate(`(()=>{[...document.querySelectorAll('#setup-form input')].forEach(i=>{i.value=${JSON.stringify(n)};i.dispatchEvent(new Event('input',{bubbles:true}))});return 1})()`);
const top = (b, sel) => b.evaluate(`document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().top`);

// Each game: the screen it is played on (`width`, `height`: wider than a phone when the play is taller than
// a square of it), its seed, and `play`, which gets to the middle of a game, frames the square and films the moves
const GAMES = {
  // 🎲 Dudo against the phone: the dice wait face down, a shake rolls them (the phone's own motion events),
  // they land in the hand, a bid goes in (two sixes) and the phone answers
  'liars-dice': {
    seed: 11, width: 520, height: 700, still: 0.6,
    play: async (b, f) => {
      const ev = e => b.evaluate(e);
      await open(b, '/liars-dice/');
      await ev(`document.querySelectorAll('.mode')[2].click(); 1`); await sleep(500);
      await name(b);
      await ev(`document.querySelector('#setup-actions .btn--yellow').click(); 1`); await sleep(300);
      // A phone streams readings even when still: one calm reading says there is a sensor, so the dice wait for a shake
      await ev(`window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: 0.1, y: 0, z: 0.2 }, interval: 16 })); 1`);
      await sleep(900);
      await ev(`navigator.vibrate = () => true; 1`);
      await f.mark('face-down');
      f.frame(180);
      await f.live(500);
      for (let i = 0; i < 8; i++) {
        await ev(`window.dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x: ${i % 2 ? -22 : 22}, y: 4, z: 1 }, accelerationIncludingGravity: { x: 22, y: 13, z: 1 }, interval: 16 })); 1`);
        await f.live(200);
      }
      // They land in the hand
      for (let i = 0; i < 25 && !(await ev(`document.querySelectorAll('.pinta').length === 6`)); i++) await f.live(200);
      await f.live(900);
      await f.mark('landed');
      await ev(`document.querySelectorAll('.pinta')[5].click(); 1`); await f.live(650);
      await ev(`[...document.querySelectorAll('#actions .step')].pop().click(); 1`); await f.live(650);
      await f.mark('bid');
      await ev(`document.querySelector('#actions .btn--yellow').click(); 1`);
      for (let i = 0; i < 30 && !(await ev(`document.querySelectorAll('.pinta').length === 6`)); i++) await f.live(150);   // the phone answers
      await f.live(1400);
      await f.mark('answer');
    },
  },

  // 🎲 Generala, playing solo, three turns in: a roll, the repeated dice kept one at a time, the rest rolled
  // again, a box chosen on the card and scored
  generala: {
    seed: 5, width: 600, still: 0.42,
    play: async (b, f) => {
      const ev = e => b.evaluate(e);
      const roll = () => ev(`document.getElementById('btn-tirar').click(); 1`);
      const dice = () => ev(`JSON.stringify(__generala.view().dados)`).then(JSON.parse);
      const most = d => [1, 2, 3, 4, 5, 6].sort((x, y) => d.filter(v => v === y).length - d.filter(v => v === x).length || y - x)[0];
      // The free box worth the most, among those the frame shows
      const best = () => ev(`(()=>{const c=[...document.querySelectorAll('.casilla.libre')].filter(x=>x.getBoundingClientRect().bottom<${f.crop.y + f.crop.height - 8});c.sort((a,b)=>Number(b.querySelector('.val').textContent)-Number(a.querySelector('.val').textContent));c[0].click();return 1})()`);
      const score = () => ev(`document.getElementById('btn-anotar').click(); 1`);
      await open(b, '/generala/');
      await ev(`document.querySelector('[data-mode=solo]').click(); 1`); await sleep(300);
      await name(b);
      await ev(`document.getElementById('btn-empezar').click(); 1`); await sleep(600);
      f.frame(await top(b, '#mesa') - 4);
      for (let t = 0; t < 3; t++) { await roll(); await sleep(900); await best(); await sleep(200); await score(); await sleep(500); }
      await f.mark('before');
      await f.live(600);
      await roll(); await f.live(1300);
      for (let again = 0; again < 2; again++) {
        const d = await dice(), face = most(d), kept = JSON.parse(await ev(`JSON.stringify(__generala.session().keep)`));
        for (let i = 0; i < 5; i++) if (d[i] === face && !kept[i]) { await ev(`document.querySelectorAll('.dado-btn')[${i}].click(); 1`); await f.live(380); }
        await f.live(300);
        await roll(); await f.live(1300);
      }
      await f.mark('rolled');
      await best(); await f.live(800);
      await f.mark('box');
      await score(); await f.live(1000);
    },
  },

  // 🚢 Batalla naval against the phone, a few shots in: a cell aimed and fired into the water, the phone's
  // turn, then a hit and the ship followed along until it sinks
  battleship: {
    seed: 3, still: 0.72,
    play: async (b, f) => {
      const ev = e => b.evaluate(e);
      let wait = sleep;
      const mine = async () => { for (let i = 0; i < 80; i++) { const v = JSON.parse(await ev(`JSON.stringify(window.__bn.view())`)); if (v.phase !== 'play') throw new Error('battleship: the game ended'); if (v.shooter === 'A' && !v.pending) return; await wait(250); } };
      const aim = n => ev(`document.querySelector('#enemy-grid .cell[data-r="${Number(n.slice(1)) - 1}"][data-c="${'ABCDEFGHIJ'.indexOf(n[0])}"]').click(); 1`);
      const fire = () => ev(`document.getElementById('fire-btn').click(); 1`);
      await open(b, '/battleship/');
      await ev(`document.querySelectorAll('.mode')[2].click(); 1`); await sleep(300);
      await name(b);
      await ev(`document.querySelector('#setup-actions .btn').click(); 1`); await sleep(400);
      await ev(`[...document.querySelectorAll('#place-actions .btn')].find(x => /azar/.test(x.textContent)).click(); 1`); await sleep(200);
      await ev(`document.querySelector('#place-sail .btn').click(); 1`); await sleep(2500);
      // The phone's fleet, to shoot the way someone who has found a ship does
      const fleet = JSON.parse(await ev(`(()=>{const L=__bn.session().layouts.B.layout;const S={carrier:5,battleship:4,cruiser:3,submarine:3,destroyer:2};const o={};for(const [id,p] of Object.entries(L)){o[id]=[];for(let i=0;i<S[id];i++){const r=p.dir==='h'?p.r:p.r+i,c=p.dir==='h'?p.c+i:p.c;o[id].push('ABCDEFGHIJ'[c]+(r+1))}}return JSON.stringify(o)})()`));
      const taken = new Set(Object.values(fleet).flat());
      const water = ['C3', 'H2', 'E6', 'B8', 'I7', 'F9', 'D5', 'G4', 'A6', 'J3'].filter(n => !taken.has(n));
      // Before the take: three shots in the water and the destroyer sunk
      for (const n of [water[0], ...fleet.destroyer, water[1], water[2]]) { await mine(); await aim(n); await sleep(150); await fire(); await sleep(700); }
      await mine(); await sleep(800);
      f.frame(await top(b, '#enemy-grid') - 38);
      await f.mark('before');
      wait = f.live;
      await f.live(1000);
      await aim(water[3]); await f.live(450); await fire(); await f.live(600);
      await mine(); await f.live(400);
      for (const n of fleet.cruiser) { await aim(n); await f.live(450); await fire(); await f.live(850); await mine(); }
      await f.live(1300);
      await f.mark('sunk');
    },
  },

  // 🪢 Ahorcado, playing solo with a word from the deck, two letters in: a letter picked on the keyboard and
  // tried (its notice stays three seconds), then a miss that draws the next stroke. The word is left unfinished
  hangman: {
    seed: 7, height: 700, file: 'hangman-es', still: 0.5,
    play: async (b, f) => {
      const ev = e => b.evaluate(e);
      const key = l => ev(`[...document.querySelectorAll('#keyboard button')].find(x => x.textContent === '${l}').click(); 1`);
      const tryIt = () => ev(`(()=>{const bs=[...document.querySelectorAll('#confirm .btn')];bs[bs.length-1].click();return 1})()`);
      // A word with letters to spare: six or more different ones, so three hits leave it well unfinished
      let inside = [], outside = [];
      for (let go = 0; go < 12 && inside.length < 6; go++) {
        await open(b, '/hangman/');
        await ev(`document.querySelectorAll('.mode')[2].click(); 1`); await sleep(350);
        await ev(`[...document.querySelectorAll('.theme-card')].find(x => /Animales/.test(x.textContent)).click(); 1`); await sleep(120);
        await name(b);
        await ev(`document.querySelector('#setup-actions .btn').click(); 1`); await sleep(900);
        const word = (await ev(`window.__ahorcado.view().words.A`)).toUpperCase().replace(/[ÁÉÍÓÚÜ]/g, c => 'AEIOUU'['ÁÉÍÓÚÜ'.indexOf(c)]);
        inside = [...new Set(word)].filter(l => /[A-ZÑ]/.test(l)); outside = [...'SORIUDC'].filter(l => !word.includes(l));
      }
      if (inside.length < 6) throw new Error('hangman: no word long enough for the take');
      // Before the take: a hit and a miss
      for (const l of [inside[0], outside[0]]) { await key(l); await sleep(150); await tryIt(); await sleep(3400); }
      f.frame(await top(b, '.screen.active') + 2);
      await f.mark('before');
      await f.live(500);
      for (const l of [inside[1], outside[1]]) { await key(l); await f.live(650); await tryIt(); await f.live(3700); }
      await f.mark('after');
    },
  },

  // ⏳ Línea de Tiempo, playing solo (Chile's deck), one card in: a card picked from the hand, its place
  // on the line chosen, placed, the year shown; twice
  timeline: {
    seed: 9, width: 560, height: 760, file: 'timeline-es', still: 0.17,
    play: async (b, f) => {
      const ev = e => b.evaluate(e);
      // Where the hand's first card goes: from the same engine that deals it (tools/e2e/timeline/solo.mjs)
      const place = () => ev(`(async()=>{
        const L = await import('${SITE}/cup/games/timeline/engine.js');
        const s = window.__ldt.solo();
        const p = L.generar(s.codigo, 1, { tema: s.tema, excluir: s.skip });
        const e = L.estado(p, s.jugadas);
        const id = document.querySelector('#solo-juego .hand .card').dataset.card;
        return L.huecoCorrecto(e.linea, p.mano.find(c => c.id === id));
      })()`);
      const turn = async live => {
        const at = await place();
        await ev(`document.querySelector('#solo-juego .hand .card').click(); 1`); await live(750);
        await ev(`document.querySelector('#solo-juego .line .slot[data-slot="${at}"]').click(); 1`); await live(850);
        await ev(`document.getElementById('btn-colocar').click(); 1`); await live(1700);
        await ev(`document.getElementById('handoff').hidden || document.getElementById('handoff').click(); 1`); await live(700);
      };
      await open(b, '/timeline/');
      await ev(`[...document.querySelectorAll('.mode')].find(m => /solo/i.test(m.textContent)).click(); 1`); await sleep(300);
      await ev(`document.querySelector('.theme-card[data-tema="chile"]').click(); 1`); await sleep(100);
      await ev(`document.getElementById('btn-solo-empezar').click(); 1`); await sleep(900);
      await turn(sleep);
      f.frame(await top(b, '#solo-juego .hand') - 34);
      await f.mark('before');
      await f.live(400);
      await turn(f.live); await turn(f.live);
      await f.mark('after');
    },
  },

  // The icon view's turning tiles (icon-flip.js SHOTS, the owner, 2026-12-12): takes of their own, closer to what
  // tells each game at a glance. Each prints where its action is, as % of its square, for its shot's camera

  // 🚢 A ship already on fire waits for the shot; the aim lands on its last cell, fire, and it sinks
  'battleship-hit': {
    seed: 3, still: 0.6,
    play: async (b, f) => {
      const ev = e => b.evaluate(e);
      let wait = sleep;
      const mine = async () => { for (let i = 0; i < 80; i++) { const v = JSON.parse(await ev(`JSON.stringify(window.__bn.view())`)); if (v.phase !== 'play') throw new Error('battleship: the game ended'); if (v.shooter === 'A' && !v.pending) return; await wait(250); } };
      const cell = n => `#enemy-grid .cell[data-r="${Number(n.slice(1)) - 1}"][data-c="${'ABCDEFGHIJ'.indexOf(n[0])}"]`;
      const aim = n => ev(`document.querySelector('${cell(n)}').click(); 1`);
      const fire = () => ev(`document.getElementById('fire-btn').click(); 1`);
      await open(b, '/battleship/');
      await ev(`document.querySelectorAll('.mode')[2].click(); 1`); await sleep(300);
      await name(b);
      await ev(`document.querySelector('#setup-actions .btn').click(); 1`); await sleep(400);
      await ev(`[...document.querySelectorAll('#place-actions .btn')].find(x => /azar/.test(x.textContent)).click(); 1`); await sleep(200);
      await ev(`document.querySelector('#place-sail .btn').click(); 1`); await sleep(2500);
      const fleet = JSON.parse(await ev(`(()=>{const L=__bn.session().layouts.B.layout;const S={carrier:5,battleship:4,cruiser:3,submarine:3,destroyer:2};const o={};for(const [id,p] of Object.entries(L)){o[id]=[];for(let i=0;i<S[id];i++){const r=p.dir==='h'?p.r:p.r+i,c=p.dir==='h'?p.c+i:p.c;o[id].push('ABCDEFGHIJ'[c]+(r+1))}}return JSON.stringify(o)})()`));
      const taken = new Set(Object.values(fleet).flat());
      const water = ['C3', 'H2', 'E6', 'B8', 'I7', 'F9', 'D5', 'G4', 'A6', 'J3'].filter(n => !taken.has(n));
      // Before the take: a few shots in the water, and the battleship hit three times: on fire, one cell to go
      const ship = fleet.battleship;
      for (const n of [water[0], water[1], ...ship.slice(0, 3)]) { await mine(); await aim(n); await sleep(150); await fire(); await sleep(700); }
      await mine(); await sleep(800);
      f.frame(await top(b, '#enemy-grid') - 38);
      const at = JSON.parse(await ev(`(()=>{const a=document.querySelector('${cell(ship[1])}').getBoundingClientRect(),z=document.querySelector('${cell(ship[3])}').getBoundingClientRect();return JSON.stringify([(a.left+z.right)/2,(a.top+z.bottom)/2])})()`));
      console.log(`battleship-hit: the ship at ${(100 * at[0] / f.crop.width).toFixed(0)}% ${(100 * (at[1] - f.crop.y) / f.crop.width).toFixed(0)}% of the square (${ship.join(' ')})`);
      await f.mark('before');
      wait = f.live;
      // The ship waits; the aim comes to its last cell; fire; it burns and sinks
      await f.live(1600);
      await aim(ship[3]); await f.live(900); await fire(); await f.live(2600);
      await f.mark('sunk');
    },
  },

  // 🪢 Ahorcado, the drawing growing: misses one after another, each adding a stroke to the hanged figure. Each
  // miss's notice («No está») is shown for a moment and put away, so it does not cover the drawing (it is only the notice)
  'hangman-draw': {
    seed: 7, height: 700, file: 'hangman-draw-es', still: 0.8,
    play: async (b, f) => {
      const ev = e => b.evaluate(e);
      const key = l => ev(`[...document.querySelectorAll('#keyboard button')].find(x => x.textContent === '${l}').click(); 1`);
      const tryIt = () => ev(`(()=>{const bs=[...document.querySelectorAll('#confirm .btn')];bs[bs.length-1].click();return 1})()`);
      const away = () => ev(`document.querySelectorAll('.flash').forEach(c => c.remove()); 1`);
      // During the take the notice never shows: it darkened the panel between strokes (the owner: «sin esas pantallas»)
      const noNotice = () => ev(`new MutationObserver(() => document.querySelectorAll('.flash').forEach(c => c.remove())).observe(document.body, { subtree: true, childList: true }); 1`);
      await open(b, '/hangman/');
      await ev(`document.querySelectorAll('.mode')[2].click(); 1`); await sleep(350);
      await ev(`[...document.querySelectorAll('.theme-card')].find(x => /Animales/.test(x.textContent)).click(); 1`); await sleep(120);
      await name(b);
      await ev(`document.querySelector('#setup-actions .btn').click(); 1`); await sleep(900);
      const word = (await ev(`window.__ahorcado.view().words.A`)).toUpperCase().replace(/[ÁÉÍÓÚÜ]/g, c => 'AEIOUU'['ÁÉÍÓÚÜ'.indexOf(c)]);
      const inside = [...new Set(word)].filter(l => /[A-ZÑ]/.test(l)), outside = [...'KXWZQJVY'].filter(l => !word.includes(l));
      // Before the take: a hit and a miss (the gallows and the head)
      for (const l of [inside[0], outside[0]]) { await key(l); await sleep(150); await tryIt(); await sleep(900); await away(); await sleep(600); }
      f.frame(await top(b, '.screen.active') + 2);
      const at = JSON.parse(await ev(`(()=>{const p=document.querySelector('.screen.active');const all=[...p.querySelectorAll('svg, canvas, .gallows, .horca, [class*="dibujo"], [class*="hang"]')].map(n=>n.getBoundingClientRect()).filter(r=>r.width>10&&r.width<200);const r=all[0];return JSON.stringify(r?[r.left+r.width/2,r.top+r.height/2]:[0,0])})()`));
      await noNotice();
      console.log(`hangman-draw: the drawing at ${(100 * at[0] / f.crop.width).toFixed(0)}% ${(100 * (at[1] - f.crop.y) / f.crop.width).toFixed(0)}% of the square`);
      await f.mark('before');
      await f.live(500);
      for (const l of outside.slice(1, 5)) { await key(l); await f.live(450); await tryIt(); await f.live(1300); }
      await f.mark('after');
    },
  },

  // ⏳ Línea de Tiempo, the card dragged from the hand down to its place on the line, by a finger (the mouse
  // pressed, moving, released): over the line, past a wrong gap, into the right one. Never placed: no verdict
  'timeline-drag': {
    seed: 9, width: 560, height: 760, file: 'timeline-drag-es', still: 0.6,
    play: async (b, f) => {
      const ev = e => b.evaluate(e);
      const place = () => ev(`(async()=>{
        const L = await import('${SITE}/cup/games/timeline/engine.js');
        const s = window.__ldt.solo();
        const p = L.generar(s.codigo, 1, { tema: s.tema, excluir: s.skip });
        const e = L.estado(p, s.jugadas);
        const id = document.querySelector('#solo-juego .hand .card').dataset.card;
        return L.huecoCorrecto(e.linea, p.mano.find(c => c.id === id));
      })()`);
      const center = async sel => JSON.parse(await ev(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2])})()`));
      const mouse = (type, [x, y]) => b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
      const glide = async (p, q, ms, live) => { const n = Math.max(2, Math.round(ms / 33)); for (let i = 1; i <= n; i++) { const k = i / n, e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; await mouse('mouseMoved', [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e]); await live(33); } };
      const turn = async live => {
        const at = await place();
        await ev(`document.querySelector('#solo-juego .hand .card').click(); 1`); await live(750);
        await ev(`document.querySelector('#solo-juego .line .slot[data-slot="${at}"]').click(); 1`); await live(850);
        await ev(`document.getElementById('btn-colocar').click(); 1`); await live(1700);
        await ev(`document.getElementById('handoff').hidden || document.getElementById('handoff').click(); 1`); await live(700);
      };
      await open(b, '/timeline/');
      await ev(`[...document.querySelectorAll('.mode')].find(m => /solo/i.test(m.textContent)).click(); 1`); await sleep(300);
      await ev(`document.querySelector('.theme-card[data-tema="chile"]').click(); 1`); await sleep(100);
      await ev(`document.getElementById('btn-solo-empezar').click(); 1`); await sleep(900);
      // Two cards on the line first, so the dragged one has gaps to choose among
      await turn(sleep); await turn(sleep);
      f.frame(await top(b, '#solo-juego .hand') - 34);
      const at = await place();
      const from = await center('#solo-juego .hand .card');
      await f.mark('before');
      await f.live(700);
      // The finger presses the card, pulls it down to the line, past a wrong gap, and lets it go in the right one
      await mouse('mouseMoved', from); await mouse('mousePressed', from); await f.live(250);
      await glide(from, [from[0], from[1] + 40], 250, f.live);
      const gaps = await ev(`JSON.stringify([...document.querySelectorAll('#solo-juego .line .slot')].map(s=>{const r=s.getBoundingClientRect();return [+s.dataset.slot,r.left+r.width/2,r.top+r.height/2]}))`).then(JSON.parse);
      // The wrong gap is the line's last (its first when that is the right one): the card travels down the line, then back
      // to its place, never up out of the picture
      const right = gaps.find(g => g[0] === at), byY = [...gaps].sort((x, y) => x[2] - y[2]), wrong = byY[byY.length - 1][0] !== at ? byY[byY.length - 1] : byY[1];
      console.log(`timeline-drag: from ${(100 * from[0] / f.crop.width).toFixed(0)}% ${(100 * (from[1] - f.crop.y) / f.crop.width).toFixed(0)}% to ${(100 * right[1] / f.crop.width).toFixed(0)}% ${(100 * (right[2] - f.crop.y) / f.crop.width).toFixed(0)}% of the square`);
      await glide([from[0], from[1] + 40], [wrong[1], wrong[2]], 1400, f.live); await f.live(500);
      await glide([wrong[1], wrong[2]], [right[1], right[2]], 1100, f.live); await f.live(350);
      await mouse('mouseReleased', [right[1], right[2]]); await f.live(1800);
      await f.mark('after');
    },
  },

  // 🔢 Toque y Fama, playing solo, two guesses in: four digits typed, tried, and the clue (toques and famas)
  // joins the list; twice. The number is not guessed
  'bulls-and-cows': {
    seed: 4, width: 640, still: 0.68,
    play: async (b, f) => {
      const ev = e => b.evaluate(e);
      await open(b, '/bulls-and-cows/');
      await ev(`document.querySelectorAll('.mode')[2].click(); 1`); await sleep(400);
      await ev(`document.getElementById('btn-solo-empezar').click(); 1`); await sleep(600);
      const s = await ev(`(async()=>{const m=await import('${SITE}/cup/games/number/engine.js');return m.generar(__tyf.guardada().codigo,1).secreto})()`);
      const out = [...'0123456789'].filter(d => !s.includes(d));
      // Guesses that close in on the number, never the number itself
      const guesses = [out[0] + out[1] + s[0] + out[2], s[1] + out[3] + out[4] + s[0], s[0] + s[2] + out[5] + s[1], s[0] + s[1] + out[1] + s[3]];
      await b.typeNum(guesses[0]); await sleep(900);
      f.frame(await top(b, '.screen.active .keypad') - 112);
      await f.mark('before');
      await f.live(500);
      for (const g of guesses.slice(1, 3)) {
        for (const d of g) { await b.press(d); await f.live(330); }
        await f.live(250);
        await ev(`document.querySelector('.screen.active .keypad .ok').click(); 1`); await f.live(1800);
      }
      await f.mark('after');
    },
  },
};

const only = process.argv.slice(2);
mkdirSync(WORK, { recursive: true }); mkdirSync(DEST, { recursive: true });
for (const [id, g] of Object.entries(GAMES)) {
  if (only.length && !only.includes(id)) continue;
  const width = g.width ?? W, height = g.height ?? H;
  // A take that needs more frames a second (dice tumbling) says so; the loop's seam keeps its length in frames
  FPS = g.fps ?? 15; SEAM = SEAM_FRAMES / FPS;
  const b = await launch({ dir: join(WORK, `chrome-${id}`), out: WORK, width, height });
  try {
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: SEEDED(g.seed ?? 7) });
    const f = await film(b, id, width, height);
    await g.play(b, f);
    f.stop();
    encode(g.file ?? id, f, g.still);
    if (PROBE) execFileSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', `${WORK}/probe/${id}-*.png`, '-vf', 'scale=260:-1,tile=8x1', '-frames:v', '1', `${WORK}/probe-${id}.png`]);
    if (b.errors.length) console.log(`✗ ${id}: page errors: ${JSON.stringify(b.errors)}`);
  } catch (err) { console.error(`✗ ${id}: ${err.message}`); process.exitCode = 1; } finally { b.close(); }
}
process.exit();
