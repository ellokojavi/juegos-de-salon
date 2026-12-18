// watch-video.mjs: its arguments, times, which captions it picks, and how the words meet the sheets.
//   node tools/agents/watch-video.test.mjs
import assert from 'node:assert/strict';
import { clock, grid, indexMarkdown, interval, json3Cues, lines, parse, pickCaptions, seconds, stretchLabel, whisperCues } from './watch-video.mjs';

assert.equal(seconds('1:02:03'), 3723);
assert.equal(seconds('1:20'), 80);
assert.equal(seconds('80'), 80);
assert.throws(() => seconds('abc'));
assert.equal(clock(80), '1:20');
assert.equal(clock(4.5), '0:04.5');
assert.equal(clock(3723), '1:02:03');

const o = parse(['https://youtu.be/x', '--from', '1:20', '--to', '1:35', '--every', '0.25', '--lang', 'es']);
assert.deepEqual([o.source, o.from, o.to, o.every, o.lang, o.height, o.whisper], ['https://youtu.be/x', 80, 95, 0.25, 'es', 720, null]);
assert.equal(parse(['v.mp4', '--no-whisper']).whisper, false);
assert.throws(() => parse([]), /usage/);
assert.throws(() => parse(['x', '--every', '0']), /above 0/);
assert.throws(() => parse(['x', '--fps', '2']), /unknown flag/, 'a wrong flag is said, never ignored');

assert.equal(interval(19), 0.5, 'a short clip: never under half a second');
assert.equal(interval(600), 8.3, 'ten minutes: ~72 frames');
assert.equal(stretchLabel(null, null), 'all');
assert.equal(stretchLabel(80, 95), '120-135');
assert.equal(stretchLabel(80, null), '120-end');

assert.deepEqual(grid(1280, 720), [3, 3, 480], 'wide');
assert.deepEqual(grid(720, 1280), [5, 2, 288], 'a Short, upright');
assert.deepEqual(grid(720, 720), [4, 3, 360], 'square');

// Captions: the uploaded ones in the video's language, then its original automatic ones, never a machine translation
const info = { language: 'es', subtitles: { live_chat: [], en: [] }, automatic_captions: { 'es-orig': [], es: [], fr: [], en: [] } };
assert.deepEqual(pickCaptions(info), { key: 'es-orig', auto: true });
assert.deepEqual(pickCaptions({ ...info, subtitles: { 'es-419': [] } }), { key: 'es-419', auto: false });
assert.deepEqual(pickCaptions(info, 'en'), { key: 'en', auto: false }, '--lang asks for another language');
assert.deepEqual(pickCaptions({ automatic_captions: { 'pt-orig': [], es: [] } }), { key: 'pt-orig', auto: true }, 'no language: the original audio');
assert.equal(pickCaptions({ subtitles: { live_chat: [] } }), null, 'a live chat is no captions: Whisper listens');
assert.equal(pickCaptions(info, 'de'), null);

const cues = json3Cues({ events: [
  { tStartMs: 0, dDurationMs: 1000 },
  { tStartMs: 1200, dDurationMs: 1500, segs: [{ utf8: 'Hola' }, { utf8: ' a todos' }] },
  { tStartMs: 2700, dDurationMs: 10, aAppend: 1, segs: [{ utf8: '\n' }] },
  { tStartMs: 3000, dDurationMs: 2000, segs: [{ utf8: 'se juega así' }] },
  { tStartMs: 9000, dDurationMs: 2000, segs: [{ utf8: 'y gana quien' }] },
] });
assert.deepEqual(cues.map((c) => c.text), ['Hola a todos', 'se juega así', 'y gana quien']);
assert.deepEqual(lines(cues).map((l) => [l.start, l.text]), [[1.2, 'Hola a todos se juega así'], [9, 'y gana quien']], 'joined until a pause');
assert.deepEqual(whisperCues({ segments: [{ start: 0, end: 2, text: ' Hi ' }, { start: 2, end: 3, text: ' ' }] }), [{ start: 0, end: 2, text: 'Hi' }]);

const md = indexMarkdown({ info: { title: 'Uno', duration: 20, chapters: [{ start_time: 0, title: 'Intro' }] }, label: 'all', every: 1,
  captionsFrom: 'test', transcript: lines(cues), sheets: [{ path: 's1.jpg', from: 0, to: 9 }, { path: 's2.jpg', from: 9, to: 20 }] });
assert.match(md, /### Sheet 1: 0:00 to 0:09\n\n`s1.jpg`\n\n- \[0:01.2\] Hola a todos se juega así\n/);
assert.match(md, /### Sheet 2: 0:09 to 0:20\n\n`s2.jpg`\n\n- \[0:09\] y gana quien\n/, 'each line under the sheet it is said over');
assert.match(md, /- 0:00 Intro/);

console.log('✓ watch-video');
