// Watches a video for a session: frames on labelled contact sheets plus a timed transcript, so Claude can see
// what a video shows and hear what it says (the owner, 2026-12-18: «que puedas entender visualmente de qué se trata
// el video … para cuando te quiera mostrar dinámicas de juego»). The `watch-video` skill says how to read it.
//
//   node tools/agents/watch-video.mjs <youtube-url | local video file> [--every <s>] [--from <t>] [--to <t>]
//                                     [--lang <xx>] [--height 720] [--out <dir>] [--whisper | --no-whisper]
//
//   --every   seconds between frames (default: the stretch over ~72 frames, never under 0.5 s)
//   --from/--to  only that stretch (1:20, 80 or 1:02:03): the zoom into one play, e.g. --from 1:20 --to 1:35 --every 0.25
//   --lang    the transcript's language when the video's own is not wanted (es, en, pt…)
//   --height  the downloaded video's max height (default 720: game UI text stays readable)
//   --whisper transcribe the audio locally even when YouTube has captions; --no-whisper never does
//   --out     where it all goes (default /tmp/watch-video/<video id>)
//
// Writes, under --out: video.mp4 (kept, so a zoom does not download again), info.json, transcript.md,
// frames/<stretch>/*.jpg and sheets/<stretch>/sheet-NN.jpg (a grid of frames, each with its time), and
// index-<stretch>.md: title, description, chapters, then each sheet with the words said while it runs.
// Read index-<stretch>.md first, then each sheet in order. Nothing goes into the repo.
//
// Needs: uv (runs yt-dlp at its latest: YouTube breaks old ones), ffmpeg, python3 with Pillow; for a video
// without captions, mlx-whisper through uv (Apple silicon; the first run downloads the model, ~1.6 GB).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

export const TARGET_FRAMES = 72;

/** "1:02:03", "1:20" or "80" → seconds. */
export function seconds(t) {
  if (t == null) return null;
  const parts = String(t).split(':').map(Number);
  if (parts.some(Number.isNaN)) throw new Error(`not a time: ${t}`);
  return parts.reduce((acc, p) => acc * 60 + p, 0);
}

/** seconds → "m:ss" or "h:mm:ss", with tenths when they matter. */
export function clock(s) {
  const tenths = Math.round(s * 10) % 10;
  const whole = Math.floor(Math.round(s * 10) / 10);
  const h = Math.floor(whole / 3600), m = Math.floor(whole / 60) % 60, sec = whole % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return `${h ? h + ':' : ''}${mm}:${String(sec).padStart(2, '0')}${tenths ? '.' + tenths : ''}`;
}

export function parse(argv) {
  const o = { source: null, every: null, from: null, to: null, lang: null, height: 720, out: null, whisper: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--every') o.every = Number(argv[++i]);
    else if (a === '--from') o.from = seconds(argv[++i]);
    else if (a === '--to') o.to = seconds(argv[++i]);
    else if (a === '--lang') o.lang = argv[++i];
    else if (a === '--height') o.height = Number(argv[++i]);
    else if (a === '--out') o.out = argv[++i];
    else if (a === '--whisper') o.whisper = true;
    else if (a === '--no-whisper') o.whisper = false;
    else if (a.startsWith('--')) throw new Error(`unknown flag ${a}`);
    else o.source = a;
  }
  if (!o.source) throw new Error('usage: watch-video.mjs <youtube-url | video file> [--every s] [--from t] [--to t] …');
  if (o.every != null && !(o.every > 0)) throw new Error('--every takes seconds above 0');
  return o;
}

/** Seconds between frames: the stretch over ~72 frames, 0.5 s at least, in tenths. */
export function interval(length) {
  return Math.max(0.5, Math.round((length / TARGET_FRAMES) * 10) / 10);
}

/** The stretch's name in file names: "all" or "0120-0135". */
export function stretchLabel(from, to) {
  if (from == null && to == null) return 'all';
  const tag = (s) => clock(s ?? 0).replace(/[:.]/g, '');
  return `${tag(from ?? 0)}-${to == null ? 'end' : tag(to)}`;
}

/** The grid for a frame's shape: [columns, rows, cell width], about 1440 px wide (what an image Read keeps). */
export function grid(width, height) {
  const ratio = width / height;
  if (ratio < 0.8) return [5, 2, 288];   // upright (a Short, a phone recording)
  if (ratio < 1.3) return [4, 3, 360];   // square-ish
  return [3, 3, 480];                    // wide
}

/**
 * Which captions to fetch, from yt-dlp's info: the owner's own over the automatic ones, in the video's language
 * (or --lang). Automatic "<xx>-orig" is the original audio; the other automatic ones are machine translations.
 */
export function pickCaptions(info, lang = null) {
  const own = Object.keys(info.subtitles ?? {}).filter((k) => k !== 'live_chat');
  const auto = Object.keys(info.automatic_captions ?? {});
  const want = lang ?? info.language ?? null;
  const starts = (keys, l) => keys.find((k) => k === l) ?? keys.find((k) => k.startsWith(l + '-'));
  if (want) {
    const mine = starts(own, want);
    if (mine) return { key: mine, auto: false };
    const a = auto.find((k) => k === `${want}-orig`) ?? auto.find((k) => k === want);
    if (a) return { key: a, auto: true };
  }
  if (!lang) {
    const orig = auto.find((k) => k.endsWith('-orig'));
    if (orig) return { key: orig, auto: true };
    if (own.length) return { key: own[0], auto: false };
  }
  return null;
}

/** yt-dlp's json3 captions → [{ start, end, text }] in seconds. */
export function json3Cues(json) {
  const cues = [];
  for (const e of json.events ?? []) {
    if (!e.segs) continue;
    const text = e.segs.map((s) => s.utf8 ?? '').join('').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const start = (e.tStartMs ?? 0) / 1000;
    cues.push({ start, end: start + (e.dDurationMs ?? 0) / 1000, text });
  }
  return cues;
}

/** Whisper's json → the same cues. */
export function whisperCues(json) {
  return (json.segments ?? []).map((s) => ({ start: s.start, end: s.end, text: s.text.trim() })).filter((c) => c.text);
}

/** Short cues joined into lines a person reads: up to ~140 characters, broken at a pause over 1.5 s. */
export function lines(cues, max = 140) {
  const out = [];
  for (const c of cues) {
    const last = out[out.length - 1];
    if (last && last.text.length + c.text.length < max && c.start - last.end < 1.5) {
      last.text += ' ' + c.text;
      last.end = Math.max(last.end, c.end);
    } else out.push({ ...c });
  }
  return out;
}

/** The index: the video's card, then each sheet with what is said while it runs. */
export function indexMarkdown({ info, label, sheets, transcript, captionsFrom, every }) {
  const md = [`# ${info.title ?? 'Video'}`, ''];
  const meta = [info.channel ?? info.uploader, info.upload_date?.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'),
    info.duration ? clock(info.duration) : null, info.webpage_url].filter(Boolean);
  if (meta.length) md.push(meta.join(' · '), '');
  md.push(`Stretch: ${label} · a frame every ${every} s · ${sheets.length} sheet(s) · words: ${captionsFrom}`, '');
  if (info.description) md.push('## Description', '', info.description.trim().slice(0, 2000), '');
  if (info.chapters?.length) {
    md.push('## Chapters', '', ...info.chapters.map((c) => `- ${clock(c.start_time)} ${c.title}`), '');
  }
  md.push('## Sheets', '', 'Each sheet is a grid read left to right, top to bottom; every frame carries its time.', '');
  for (const [i, s] of sheets.entries()) {
    md.push(`### Sheet ${i + 1}: ${clock(s.from)} to ${clock(s.to)}`, '', `\`${s.path}\``, '');
    const said = transcript.filter((l) => l.start >= s.from && l.start < s.to);
    md.push(...(said.length ? said.map((l) => `- [${clock(l.start)}] ${l.text}`) : ['- (nothing said)']), '');
  }
  return md.join('\n');
}

// Labels each frame with its time and tiles them into sheets. Pillow, since Homebrew's ffmpeg has no drawtext.
const SHEET_PY = String.raw`
import json, sys
from PIL import Image, ImageDraw, ImageFont
job = json.load(sys.stdin)
cols, rows, cw = job['cols'], job['rows'], job['cell']
font = ImageFont.load_default(size=max(16, cw // 18))
for sheet in job['sheets']:
    cells = [Image.open(f['path']).convert('RGB') for f in sheet['frames']]
    ch = round(cw * cells[0].height / cells[0].width)
    used = (len(cells) + cols - 1) // cols
    img = Image.new('RGB', (cols * cw + (cols - 1) * 4, used * ch + (used - 1) * 4), (20, 20, 20))
    d = ImageDraw.Draw(img)
    for i, (c, f) in enumerate(zip(cells, sheet['frames'])):
        x, y = (i % cols) * (cw + 4), (i // cols) * (ch + 4)
        img.paste(c.resize((cw, ch)), (x, y))
        box = d.textbbox((x + 6, y + 4), f['label'], font=font)
        d.rectangle((box[0] - 4, box[1] - 3, box[2] + 4, box[3] + 3), fill=(0, 0, 0))
        d.text((x + 6, y + 4), f['label'], fill=(255, 230, 80), font=font)
    img.save(sheet['path'], quality=85)
`;

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28, ...opts });
const say = (s) => process.stderr.write(s + '\n');

function probe(file) {
  const out = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=width,height:format=duration', '-of', 'json', file]).toString());
  return { width: out.streams[0].width, height: out.streams[0].height, duration: Number(out.format.duration) };
}

function whisper(video, dir, lang) {
  say('· no captions: transcribing the audio locally (mlx-whisper; the first run downloads the model)…');
  const audio = join(dir, 'audio.m4a');
  if (!existsSync(audio)) run('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vn', '-ac', '1', '-c:a', 'aac', audio]);
  const args = ['--from', 'mlx-whisper', 'mlx_whisper', audio, '--model', 'mlx-community/whisper-large-v3-turbo',
    '-f', 'json', '-o', dir, '--output-name', 'whisper', '--verbose', 'False'];
  if (lang) args.push('--language', lang);
  run('uvx', args, { stdio: ['ignore', 'ignore', 'pipe'] });   // its progress bars would bury the rest
  return whisperCues(JSON.parse(readFileSync(join(dir, 'whisper.json'), 'utf8')));
}

export async function main(argv) {
  const o = parse(argv);
  const local = existsSync(o.source);
  let info;
  if (local) {
    info = { id: basename(o.source).replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-'), title: basename(o.source) };
  } else {
    say('· reading the video’s details…');
    info = JSON.parse(run('uvx', ['yt-dlp', '--no-warnings', '--no-playlist', '-J', o.source]).toString());
    if (info.entries) info = info.entries[0];   // a search ("ytsearch1:…") wraps its video in a list
    if (!info?.id) throw new Error(`no video at ${o.source}`);
    o.source = info.webpage_url ?? o.source;
  }
  const dir = resolve(o.out ?? join('/tmp/watch-video', info.id));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'info.json'), JSON.stringify(info, null, 1));

  const video = local ? resolve(o.source) : join(dir, 'video.mp4');
  if (!existsSync(video)) {
    say(`· downloading the video (≤${o.height}p)…`);
    run('uvx', ['yt-dlp', '--no-warnings', '--no-playlist', '-f',
      `bv*[height<=${o.height}]+ba/b[height<=${o.height}]/bv*+ba/b`, '--merge-output-format', 'mp4', '-o', video, o.source],
      { stdio: ['ignore', 'ignore', 'inherit'] });
  }
  const { width, height, duration } = probe(video);
  info.duration ??= duration;

  // The words: YouTube's captions, else Whisper on this machine.
  let cues = [], captionsFrom = 'none';
  const pick = local || o.whisper ? null : pickCaptions(info, o.lang);
  if (pick) {
    const base = join(dir, 'captions');
    for (const f of readdirSync(dir)) if (f.startsWith('captions.')) rmSync(join(dir, f));
    run('uvx', ['yt-dlp', '--no-warnings', '--no-playlist', '--skip-download', pick.auto ? '--write-auto-subs' : '--write-subs',
      '--sub-langs', pick.key, '--sub-format', 'json3', '-o', base, o.source], { stdio: ['ignore', 'ignore', 'inherit'] });
    const file = readdirSync(dir).find((f) => f.startsWith('captions.') && f.endsWith('.json3'));
    if (file) {
      cues = json3Cues(JSON.parse(readFileSync(join(dir, file), 'utf8')));
      captionsFrom = `YouTube ${pick.auto ? 'automatic' : 'uploaded'} captions (${pick.key})`;
    }
  }
  if (!cues.length && o.whisper !== false) {
    try {
      cues = whisper(video, dir, o.lang);
      captionsFrom = 'Whisper on this machine (large-v3-turbo)';
    } catch (e) {
      say(`· Whisper could not run (${e.message.split('\n')[0]}): frames only`);
    }
  }
  const transcript = lines(cues);
  writeFileSync(join(dir, 'transcript.md'),
    `# ${info.title}\n\nWords: ${captionsFrom}\n\n` + transcript.map((l) => `- [${clock(l.start)}] ${l.text}`).join('\n') + '\n');

  // The frames: one every `every` seconds over the stretch, then onto labelled sheets.
  const from = Math.max(0, o.from ?? 0), to = Math.min(duration, o.to ?? duration);
  if (!(to > from)) throw new Error(`empty stretch: ${clock(from)} to ${clock(to)} (the video lasts ${clock(duration)})`);
  const every = o.every ?? interval(to - from);
  const label = stretchLabel(o.from, o.to);
  const framesDir = join(dir, 'frames', label), sheetsDir = join(dir, 'sheets', label);
  for (const d of [framesDir, sheetsDir]) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
  say(`· frames ${clock(from)}–${clock(to)}, one every ${every} s…`);
  run('ffmpeg', ['-v', 'error', '-ss', String(from), '-to', String(to), '-i', video,
    '-vf', `fps=1/${every},scale='min(1280,iw)':-2`, '-q:v', '3', join(framesDir, 'f%04d.jpg')]);
  const frames = readdirSync(framesDir).filter((f) => f.endsWith('.jpg')).sort()
    .map((f, i) => ({ path: join(framesDir, f), t: from + i * every }))
    .map((f) => ({ ...f, label: clock(f.t) }));
  if (!frames.length) throw new Error('ffmpeg gave no frames');

  const [cols, rows, cell] = grid(width, height);
  const per = cols * rows;
  const sheets = [];
  for (let i = 0; i < frames.length; i += per) {
    const chunk = frames.slice(i, i + per);
    sheets.push({ path: join(sheetsDir, `sheet-${String(sheets.length + 1).padStart(2, '0')}.jpg`), frames: chunk,
      from: chunk[0].t, to: Math.min(to, chunk[chunk.length - 1].t + every) });
  }
  run('python3', ['-c', SHEET_PY], { input: JSON.stringify({ cols, rows, cell, sheets }), stdio: ['pipe', 'inherit', 'inherit'] });

  const index = join(dir, `index-${label}.md`);
  writeFileSync(index, indexMarkdown({ info, label, sheets, transcript, captionsFrom, every }));
  console.log(`✓ ${info.title} (${clock(duration)}): ${frames.length} frames on ${sheets.length} sheet(s), ` +
    `${transcript.length} transcript line(s) from ${captionsFrom}\n  read first: ${index}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).catch((e) => { console.error(`✗ ${e.message}`); process.exit(1); });
}
