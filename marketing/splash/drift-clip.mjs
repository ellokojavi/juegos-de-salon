// The Derrape splash's clip: drift-clip.html (the real engine and 3D scene, the expert drifting, two rivals'
// ghosts) shot frame by frame in headless Chrome, the page's clock driven from here, then an MP4 that loops.
//
//   node marketing/splash/drift-clip.mjs [--w 540 --h 540] [--from 16.5 --seconds 12.5] [--name drift]
//                                        [--venues woods,meadow,city:3.2:clear:night,…] [--root <a tree whose public/ the scene draws>]
//                                        [--split <seconds> --crf 28 --crf2 32]
//
// `--venues`: the same road dressed as each venue in turn, one dissolving into the next (each `venue[:share:weather:hour]`, its share of the loop 1 by default, the hour pinned since the game lights a venue by the clock). `--root`: the game's
// files from another tree (a branch's `git archive`, to shoot venues not yet on main); the page is this one's.
//
// Output: public/assets/splash/<name>.mp4 (w×h, 30 fps, muted, the last 0.8 s crossfaded into the start),
// <name>-start.jpg (its first frame, the poster) and <name>.jpg (a still for reduced motion), and
// /tmp/drift-clip/<name>.json: each frame's { t, drifting, level, boost } (for words timed to the clip).
// `--split s`: the loop in two files instead of one, <name>-1.mp4 (its first s seconds) and <name>-2.mp4 (the rest),
// so a page can start with the first while the second is still on its way (the launch splash plays 1, 2, 1, 2…).
// `--crf2`: the second part's own quality (the owner, 2026-12-05: 2.0 MB at 32, behind the points' bands it does not show).
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync, statSync, copyFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, normalize } from 'node:path';
import { launch } from '../../tools/e2e/cdp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEST = join(ROOT, 'public', 'assets', 'splash');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const W = +arg('w', 540), H = +arg('h', 540), NAME = arg('name', 'drift');
const OUT = `/tmp/drift-clip/${NAME}`;
const GAME = arg('root', ROOT);
const XF = 0.8;
const SPLIT = +arg('split', 0), CRF = arg('crf', '26'), CRF2 = arg('crf2', CRF);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
    // (/public/… and /marketing/… as they are; anything else is the site's own path, /assets/…, as the site serves it)
  let url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!/^\/(public|marketing)\//.test(url)) url = `/public${url}`;
  const base = url.startsWith('/public/') ? GAME : ROOT;
  const path = normalize(join(base, url));
  if (!path.startsWith(base) || !existsSync(path) || !statSync(path).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
  res.end(readFileSync(path));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const SITE = `http://127.0.0.1:${server.address().port}`;
// The browser's check that SITE serves this tree (cdp.mjs launch → same-tree.mjs) is pointed at this server, which
// serves the site too: the clip never depends on another server being up (2026-12-05: one left behind had died)
process.env.SITE = SITE;
// (its public/ is GAME's, another tree's with --root: the check compares the server with that tree)
if (GAME !== ROOT) process.env.SITE_ROOT = join(GAME, '/');

rmSync(OUT, { recursive: true, force: true }); mkdirSync(`${OUT}/f`, { recursive: true });
const b = await launch({ dir: '/tmp/drift-clip/p', out: '/tmp/drift-clip', width: W, height: H });
try {
  await b.resize(W, H);
  const qs = new URLSearchParams({ from: arg('from', '16.5'), seconds: arg('seconds', '12.5'), ...(arg('track') ? { track: arg('track') } : {}), ...(arg('friend') ? { friend: arg('friend') } : {}), ...(arg('venues') ? { venues: arg('venues') } : {}) });
  await b.go(`${SITE}/marketing/splash/drift-clip.html?${qs}`, 1500);
  if (!(await b.until('window.ready', 60000))) throw new Error('the scene did not load');
  const [n, fps] = await b.evaluate('[window.FRAMES, window.FPS]');
  const log = [];
  for (let i = 0; i < n; i++) {
    log.push(await b.evaluate('window.step()'));
    const r = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    writeFileSync(`${OUT}/f/${String(i).padStart(4, '0')}.jpg`, Buffer.from(r.result.data, 'base64'));
  }
  writeFileSync(`${OUT}.json`, JSON.stringify(log));
  // The loop: frames B…N, the last B crossfaded into the first B
  const B = Math.round(XF * fps), len = (n - B) / fps;
  const clip = join(DEST, `${NAME}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${OUT}/f/%04d.jpg`,
    '-filter_complex', `[0]scale=${W}:${H}:flags=lanczos,split[a][b];[a]trim=start_frame=${B},setpts=PTS-STARTPTS[main];[b]trim=end_frame=${B},setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=${XF}:offset=${(len - XF).toFixed(3)},format=yuv420p[v]`,
    '-map', '[v]', '-c:v', 'libx264', '-preset', 'slow', '-crf', SPLIT ? '12' : CRF, '-movflags', '+faststart', '-an', SPLIT ? `${OUT}/loop.mp4` : clip]);
  // Split: each part from the near-lossless loop, a keyframe at its start, so the page can join them without a seam
  const parts = SPLIT ? [[`${NAME}-1.mp4`, ['-t', String(SPLIT)], CRF], [`${NAME}-2.mp4`, ['-ss', String(SPLIT)], CRF2]] : [];
  for (const [file, cut, crf] of parts) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${OUT}/loop.mp4`, ...cut, '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', join(DEST, file)]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${OUT}/f/${String(B).padStart(4, '0')}.jpg`, '-vf', `scale=${W}:${H}`, '-q:v', '4', join(DEST, `${NAME}-start.jpg`)]);
  const still = log.findIndex((s, i) => i > n * 0.4 && s.level >= 2) ;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${OUT}/f/${String(still > 0 ? still : Math.floor(n * 0.6)).padStart(4, '0')}.jpg`, '-vf', `scale=${W}:${H}`, '-q:v', '4', join(DEST, `${NAME}.jpg`)]);
  for (const file of SPLIT ? parts.map(p => join(DEST, p[0])) : [clip]) console.log(`✓ ${n} frames → ${file} (${Math.round(statSync(file).size / 1024)} KB), loop ${len.toFixed(1)} s`);
} finally { b.close(); server.close(); }
process.exit(0);
