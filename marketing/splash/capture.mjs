// The splash's clips (D-351): a few seconds of each game being played, recorded from the real game
// in headless Chrome, so the splash shows how it plays instead of a still card. For each game it
// opens its page with a fixed seed, starts, and plays the solution slowly while it shoots the board
// about 12 times a second; ffmpeg turns the frames into a small looping MP4 and its poster.
//
//   SITE=http://localhost:8771 node marketing/splash/capture.mjs [routes|plots|paint-mines|bridges|shinobi|babel|memory]
//   SITE=http://localhost:8771 node marketing/splash/capture.mjs [tango|queens|zip|untangle|agents|word|year|where]
//
// A take from the middle of a game (`mid`, the welcome carousel's clips, mid-takes.mjs): real taps and drags,
// stopped before the last moves, so no solved board and no result ever shows. It plays at the pace it was
// recorded (the frames' own clock), its end dissolves into its start (a loop with no cut), `<game>.jpg` is a
// frame from its middle and `<game>-start.jpg` the loop's first. With `lang`, the files are `<game>-<lang>.*`.
//
// A skill game (`cover`) is not played by the script: its waiting room already plays itself (the cover's
// demo, drawn by the game's own scene), so the clip is that canvas for `duration` ms, recorded in the page
// itself (canvas.captureStream and MediaRecorder): real time and smooth, where screenshots manage ~6 a second.
//
// Output: public/assets/splash/<game>.mp4 and <game>.jpg (the last frame: the board solved).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { output } from '../../tools/e2e/output.mjs';
import { launch, sleep } from '../../tools/e2e/cdp.mjs';
import { MID_TAKES } from './mid-takes.mjs';

const SITE = process.env.SITE || 'http://localhost:8765';
const DEST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'assets', 'splash');
// argv[2] is the game to record, not the output folder: always the fallback
const OUT = output('/tmp/splash-clips', []);
const SIZE = 360; // px of the clip, square; the splash draws it at most at ~230 px (×1.5 for sharp screens)
const FPS = 12;

const GAMES = {
  routes: {
    url: '/routes/?test&seed=KQRST',
    board: '#rr-tablero',
    ready: `document.querySelectorAll('#rr-tablero .rr-pieza').length === 9 && !document.getElementById('cuenta')`,
    // Undo the scramble, one turn at a time: the lines join
    play: async ev => {
      const t = JSON.parse(await ev(`JSON.stringify(window.__rutas.t)`));
      for (const r of [...t.revuelta].reverse()) { await ev(`window.__rutas.girar(${JSON.stringify(r)}); 1`); await sleep(750); }
    },
  },
  plots: {
    url: '/plots/?test&mode=numbers',
    board: '#lt-tablero',
    hold: 1400, keep: 3,
    ready: `!!document.getElementById('lt-tablero') && !document.getElementById('cuenta')`,
    // The solution, plot by plot
    play: async ev => {
      const sol = JSON.parse(await ev(`JSON.stringify(window.__loteo.P.t.solucion)`));
      for (const r of sol) { await ev(`window.__loteo.dibujar(${JSON.stringify(r)}); 1`); await sleep(420); }
    },
  },
  'paint-mines': {
    url: '/paint-mines/?test',
    board: '#pm-tablero',
    ready: `document.querySelectorAll('#pm-tablero .pm-casilla').length === 49 && !document.getElementById('cuenta')`,
    // Every free cell with its true color, row by row: the drawing appears
    play: async ev => {
      const t = JSON.parse(await ev(`JSON.stringify(window.__pintaminas.p)`));
      const brush = k => (k === 0 ? 'btn-fondo' : k === 1 ? 'btn-tinta' : 'btn-tinta2');
      for (let i = 0; i < t.sol.length; i++) {
        if (t.dadas.includes(i)) continue;
        await ev(`document.getElementById('${brush(t.sol[i])}').click(); document.querySelector('#pm-tablero .pm-casilla[data-i="${i}"]').click(); 1`);
        await sleep(t.sol[i] ? 110 : 45);
      }
    },
  },
  bridges: {
    // 🚅 Tren en Vilo in its neon look: a level-1 stage (Math.random pinned, so the same one each time),
    // its solution's beams dragged in one by one with the mouse, then 🚂 Probar and the train crosses
    url: '/bridges/?test',
    speed: 1.6, // played faster than it was recorded: the owner found it slow
    board: '.tv-lienzo',
    // The scene at its own shape, as big as the splash draws it (a hero, full width): no square, no margin
    native: 720,
    // The gauge's words (Carga, máx.) hidden: one clip serves the four languages, so the dial speaks alone
    before: `window.__rnd = Math.random; Math.random = () => 0.99; document.head.insertAdjacentHTML('beforeend', '<style>.tv-medidor-titulo, .tv-medidor text { display: none }</style>'); 1`,
    hold: 0, keep: 4,
    ready: `!!document.querySelector('.tv-lienzo') && !document.getElementById('cuenta')`,
    play: async (ev, b) => {
      const { beams, deck } = JSON.parse(await ev(`(() => { const t = window.__trenCopa, e = t.etapas[t.J.etapa]; return JSON.stringify({ beams: e.solucion, deck: t.J.vigas.map(v => [v.a, v.b]) }); })()`));
      const k = ([a, b]) => [a.join(','), b.join(',')].sort().join('|');
      const has = new Set(deck.map(k));
      const at = async ([x, y]) => JSON.parse(await ev(`(() => { const c = document.querySelector('.tv-lienzo'), r = c.getBoundingClientRect(), s = c._m.escala; return JSON.stringify([r.left + (${x} + 1.3) * s, r.top + (c._v.arriba - (${y})) * s]); })()`));
      const mouse = (type, [x, y]) => b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
      // Two passes: a beam that starts at a joint not laid yet waits for the second
      for (const beam of [...beams, ...beams]) {
        const now = JSON.parse(await ev(`JSON.stringify(window.__trenCopa.J.vigas.map(v => [v.a, v.b]))`)).map(k);
        if (has.has(k(beam)) || now.includes(k(beam))) continue;
        const [p, q] = [await at(beam[0]), await at(beam[1])];
        await mouse('mousePressed', p);
        for (let i = 1; i <= 8; i++) { await mouse('mouseMoved', [p[0] + (q[0] - p[0]) * i / 8, p[1] + (q[1] - p[1]) * i / 8]); await sleep(40); }
        await mouse('mouseReleased', q);
        await sleep(450);
      }
      await ev(`Math.random = window.__rnd; 1`);
      await sleep(500);
      await ev(`document.getElementById('btn-probar').click(); 1`);
      // Until the train reaches the far side, and a moment on, before the stage's summary covers the board
      for (let t = 0; t < 150; t++) { if (await ev(`window.__trenCopa.J.hechas.length > 0`)) break; await sleep(100); }
      await sleep(900);
    },
  },
  // 👀 Memorice (made before its launch, D-517's way): its page while flags/memory is off for everyone but this
  // browser. Three rounds at the game's own pace: the pictures show, ⏩ Tapar ya covers them a little early, and
  // every copy of the one asked opens with its green ring (the 3×3 twice, then the first 4×4)
  memory: {
    url: '/memorice/', flags: { memory: 'all' },
    board: '#mm-board',
    ready: `!!document.getElementById('mm-board') && !document.getElementById('cuenta') && !!window.__memory`,
    hold: 1200, keep: 6,
    play: async ev => {
      for (let k = 0; k < 3; k++) {
        await ev(`new Promise(r => { const t = setInterval(() => { if (document.getElementById('btn-tapar') && document.querySelectorAll('#mm-board .mm-tile.open').length) { clearInterval(t); r(1); } }, 50); })`);
        await sleep(1900);
        await ev(`document.getElementById('btn-tapar')?.click(); 1`);
        await ev(`new Promise(r => { const t = setInterval(() => { if (window.__memory.S.answer) { clearInterval(t); r(1); } }, 50); })`);
        await sleep(700);
        const cells = JSON.parse(await ev(`JSON.stringify(window.__memory.round.ask.cells)`));
        for (const c of cells) { await ev(`window.__memory.tocar(${c}); 1`); await sleep(450); }
        if (k < 2) await sleep(1700);
      }
    },
  },
  // 🥷 Shinobi and 🗼 Babel (D-517): the waiting room's own demo, at its own shape (a cartridge's screen)
  shinobi: { url: '/shinobi/?test', cover: '.sn-demo', native: 360, duration: 9000 },
  babel: { url: '/babel/?test', cover: '.sk-demo', native: 360, duration: 9000 },
  ...MID_TAKES,
};
const SEAM = 0.5; // s of a `mid` take's end dissolved into its start
const MID_FPS = 15; // a `mid` take's frames a second: a dragged line or knot needs more than a tapped board

/**
 * Chrome's screencast of the page, on a connection of its own: every frame the page paints, with its time,
 * saved as it comes. `stop()` gives `{ frames: [{ file, seconds }], seconds, width }` (each frame's time on
 * screen, the take's length and the frames' width in px).
 */
async function screencast(port, dir) {
  const targets = await (await fetch(`http://localhost:${port}/json`)).json();
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });
  let id = 0;
  const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++id, method, params }));
  const got = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.method !== 'Page.screencastFrame') return;
    const file = `${dir}/${String(got.length).padStart(4, '0')}.jpg`;
    writeFileSync(file, Buffer.from(m.params.data, 'base64'));
    got.push({ file, t: m.params.metadata.timestamp });
    send('Page.screencastFrameAck', { sessionId: m.params.sessionId });
  };
  send('Page.startScreencast', { format: 'jpeg', quality: 95, everyNthFrame: 1 });
  return {
    stop: async () => {
      const end = Date.now() / 1000;
      send('Page.stopScreencast');
      await sleep(150);
      ws.close();
      if (!got.length) throw new Error('the screencast gave no frames');
      const frames = got.map((f, i) => ({ file: f.file, seconds: Math.max(0.001, (got[i + 1]?.t ?? end) - f.t) }));
      const width = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width', '-of', 'csv=p=0', got[0].file]).toString().trim());
      return { frames, seconds: frames.reduce((a, f) => a + f.seconds, 0), width };
    },
  };
}

const only = process.argv[2];
mkdirSync(DEST, { recursive: true });
// The bridge's scene is drawn as wide as its page allows (560 px at most): a wider window gives a sharper clip
const b = await launch({ dir: `${OUT}/p`, out: OUT, width: only === 'bridges' ? 600 : 390, height: 844 });
const ev = e => b.evaluate(e);
try {
  for (const [name, g] of Object.entries(GAMES)) {
    if (only && only !== name) continue;
    const frames = `${OUT}/${name}`;
    rmSync(frames, { recursive: true, force: true }); mkdirSync(frames, { recursive: true });
    // A game still behind its flag (`flags`) is recorded with it on for this browser only
    if (g.flags) b.flags(g.flags);
    // A picture taller than a phone is wide (a clue over its cards, a keyboard under its boxes) needs a wider window
    if (g.mid) await b.resize(...(g.view || []));
    await b.go(`${SITE}${g.url}${g.lang ? `&lang=${g.lang}` : ''}`, 1500);
    if (g.before) await ev(g.before);
    // Start: La Copa's games' «btn-empezar», or a game's own (`start`, Fotón's «btn-play»)
    const start = g.start || 'btn-empezar';
    if (!(await b.until(`document.getElementById('${start}')`, 8000))) throw new Error(`${name}: no Start`);
    if (!g.cover) {
      await ev(`document.getElementById('${start}').click(); 1`);
      if (!(await b.until(g.ready, 10000))) throw new Error(`${name}: the board did not appear`);
    } else if (!(await b.until(`!!document.querySelector('${g.cover}')`, 8000))) throw new Error(`${name}: no cover demo`);
    await sleep(600);
    if (g.setup) await g.setup(ev, b);
    if (g.cover) {
      const b64 = await ev(`new Promise(done => {
        // The demo's canvas is transparent (it draws over the page's night): a video has no alpha, so
        // each frame is drawn over the page's own night colors first, or the night turns black
        const c = document.querySelector('${g.cover}');
        const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
        const x = o.getContext('2d'), sky = x.createLinearGradient(0, 0, 0, o.height);
        sky.addColorStop(0, '#2a0f4a'); sky.addColorStop(1, '#1a0b2e');
        let on = true;
        const frame = () => { if (!on) return; x.fillStyle = sky; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); requestAnimationFrame(frame); };
        frame();
        const rec = new MediaRecorder(o.captureStream(30), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 8e6 });
        const parts = [];
        rec.ondataavailable = e => parts.push(e.data);
        rec.onstop = () => { on = false; const r = new FileReader(); r.onload = () => done(String(r.result).split(',')[1]); r.readAsDataURL(new Blob(parts, { type: 'video/webm' })); };
        rec.start(); setTimeout(() => rec.stop(), ${g.duration});
      })`);
      const webm = `${frames}/clip.webm`;
      writeFileSync(webm, Buffer.from(b64, 'base64'));
      const mp4 = join(DEST, `${name}.mp4`);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-vf', `fps=30,scale=${g.native}:-2:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-crf', '30', '-preset', 'slow', '-movflags', '+faststart', '-an', mp4]);
      // Its first frame is the poster; a frame near the end, the still for reduced motion
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, '-frames:v', '1', '-q:v', '5', join(DEST, `${name}-start.jpg`)]);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-sseof', '-1', '-i', mp4, '-frames:v', '1', '-q:v', '5', join(DEST, `${name}.jpg`)]);
      console.log(`✓ ${name}: ${g.duration} ms recorded → ${mp4}`);
      continue;
    }
    // The board, with a margin, as a square
    // `frame`: the rectangle itself, or the selectors whose union is the picture (`room`: px its last one grows by)
    const r = typeof g.frame === 'function' ? await g.frame(ev) : g.frame
      ? JSON.parse(await ev(`(() => { const rs = ${JSON.stringify(g.frame)}.map(s => document.querySelector(s).getBoundingClientRect()), l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top)); return JSON.stringify({ left: l, top: t, width: Math.max(...rs.map(r => r.right)) - l, height: Math.max(...rs.map(r => r.bottom)) + ${g.room || 0} - t }); })()`))
      : JSON.parse(await ev(`JSON.stringify(document.querySelector('${g.cover || g.board}').getBoundingClientRect())`));
    if (typeof g.frame === 'function') Object.assign(r, { left: r.x, top: r.y });
    const side = Math.max(r.width, r.height) + (typeof g.frame === 'function' ? 0 : 16);
    const clip = g.native ? { x: r.left, y: r.top, width: r.width, height: r.height }
      : { x: r.left + r.width / 2 - side / 2, y: r.top + r.height / 2 - side / 2, width: side, height: side, };
    const W = g.native || g.size || SIZE, H = g.native ? 2 * Math.round(g.native * r.height / r.width / 2) : W;
    if (g.mid && (clip.x < 0 || clip.x + clip.width > (g.view?.[0] || 390))) throw new Error(`${name}: the picture (${Math.round(clip.width)} px) does not fit the window; give it a wider \`view\``);
    let n = 0, recording = true;
    if (g.mid) {
      // Shot by Chrome's own screencast, each frame with its time: a screenshot takes a third of a second here
      const cast = await screencast(b.port, frames);
      await sleep(700);
      await g.play(ev, b);
      await sleep(700);
      const shots = await cast.stop();
      const k = shots.width / (g.view?.[0] || 390), file = g.lang ? `${name}-${g.lang}` : name, mp4 = join(DEST, `${file}.mp4`);
      const list = `${frames}/frames.txt`, lead = Math.round(SEAM * MID_FPS), total = Math.floor(shots.seconds * MID_FPS);
      writeFileSync(list, shots.frames.map(f => `file '${f.file}'\nduration ${f.seconds.toFixed(4)}`).join('\n') + `\nfile '${shots.frames[shots.frames.length - 1].file}'\n`);
      const crop = `crop=${Math.round(clip.width * k)}:${Math.round(clip.height * k)}:${Math.round(clip.x * k)}:${Math.round(clip.y * k)},scale=${W}:${H}:flags=lanczos`;
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-filter_complex',
        `[0:v]fps=${MID_FPS},${crop},format=yuv420p,trim=end_frame=${total},split[a][b];[a]trim=start_frame=${lead},setpts=PTS-STARTPTS[main];[b]trim=end_frame=${lead},setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=${lead / MID_FPS}:offset=${(total - 2 * lead) / MID_FPS}[v]`,
        '-map', '[v]', '-c:v', 'libx264', '-crf', String(g.crf ?? 30), '-preset', 'slow', '-movflags', '+faststart', '-an', mp4]);
      // The poster: a frame from the middle of the take; and the loop's first, for while it loads
      const at = shots.seconds * (g.poster ?? 0.6);
      let sum = 0; const middle = shots.frames.find(f => (sum += f.seconds) >= at) || shots.frames[shots.frames.length - 1];
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', middle.file, '-vf', crop, '-q:v', '5', join(DEST, `${file}.jpg`)]);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, '-frames:v', '1', '-q:v', '5', join(DEST, `${file}-start.jpg`)]);
      console.log(`✓ ${name}: ${shots.frames.length} frames in ${shots.seconds.toFixed(1)} s → ${mp4}`);
      continue;
    }
    const shoot = async () => {
      const s = await b.send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: W / clip.width } });
      writeFileSync(`${frames}/${String(n++).padStart(4, '0')}.png`, Buffer.from(s.result.data, 'base64'));
    };
    const loop = (async () => { while (recording) { const t0 = Date.now(); await shoot(); await sleep(Math.max(0, 1000 / FPS - (Date.now() - t0))); } })();
    await sleep(700);
    if (g.cover) await sleep(g.duration); else await g.play(ev, b);
    const solvedAt = n;
    await sleep(g.hold ?? 1400); // the solved board, held (Loteo brings its next board sooner: `keep` frames of it)
    recording = false; await loop;
    const mp4 = join(DEST, `${name}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS * (g.speed ?? 1)), '-i', `${frames}/%04d.png`, '-frames:v', String(Math.min(n, solvedAt + (g.keep ?? n))),
      '-vf', `scale=${W}:${H}:flags=lanczos,tpad=stop_mode=clone:stop_duration=${g.keep ? 1.2 : 0},format=yuv420p`, '-c:v', 'libx264', '-crf', '30', '-preset', 'slow', '-movflags', '+faststart', '-an', mp4]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${frames}/${String(Math.min(n - 1, solvedAt + Math.min(3, (g.keep ?? 4) - 1))).padStart(4, '0')}.png`, '-q:v', '5', join(DEST, `${name}.jpg`)]);
    // And its first frame, the poster while it loads, so the solved board does not flash before it plays
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, '-frames:v', '1', '-q:v', '5', join(DEST, `${name}-start.jpg`)]);
    console.log(`✓ ${name}: ${n} frames → ${mp4}`);
  }
} catch (err) { console.error(`✗ ${err.message}`); process.exitCode = 1; } finally { process.exit(); }
