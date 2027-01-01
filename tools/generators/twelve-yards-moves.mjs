#!/usr/bin/env node
/**
 * Twelve Yards' movements, from recordings of real people: the Carnegie Mellon motion capture database, free for any use, games sold included
 * («This data is free for use in research and commercial projects worldwide»). Its own words for the credit: the data used in this project was obtained from
 * mocap.cs.cmu.edu; the database was created with funding from NSF EIA-0196217. Read as BVH (B. Hahne's conversion, 2010, github.com/una-dinosauria/cmu-mocap).
 *
 *   node tools/generators/twelve-yards-moves.mjs <folder> [--get]
 *
 * <folder> holds the recordings (10_06.bvh…); --get downloads the ones missing. It writes public/labs/twelve-yards/players/moves-data.js.
 *
 * Each frame is put on this game's skeleton by where the person's joints were, so the two bodies need not be alike: the way each limb points and the plane its
 * elbow or knee bends in. The soles then go as high over the grass as the person's were, so a foot that was on the floor is on the grass.
 */
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readBvh } from './bvh.mjs';
import { by, on, across, add, sub, dot, times, cross, unit, quat, turn, rz, clamp } from '../../public/labs/twelve-yards/turns.js';
import { joints, soles } from '../../public/labs/twelve-yards/body.js';
import { PEOPLE } from '../../public/labs/twelve-yards/players/body-data.js';

/** [name, recording, first frame, last, pictures a second, more]: 120 frames a second. In a kick `zero` is the blow. */
const WANTED = [
  ['kick-a', '10_06', 170, 540, 30, { zero: 410, kick: true }],
  ['kick-b', '10_05', 60, 425, 30, { zero: 298, kick: true }],
  ['kick-c', '11_01', 165, 560, 30, { zero: 405, kick: true }],
  ['wait', '10_01', 20, 400, 10, { swings: true }],
  // Joy
  ['skip', '104_12', 180, 420, 24, { goes: true }], ['star', '14_06', 50, 470, 24, {}], ['roar', '79_69', 92, 300, 20, {}], ['open', '79_69', 380, 660, 20, {}], ['sky', '13_10', 6, 330, 20, {}], ['fists', '17_01', 1690, 1960, 20, { goes: true }],
  // Grief
  ['hands', '79_74', 222, 420, 20, {}], ['again', '79_74', 425, 640, 20, {}], ['face', '79_72', 28, 330, 20, {}], ['crouch', '49_02', 484, 540, 24, {}], ['no', '79_71', 84, 440, 20, {}],
];
const [FOLDER, get] = process.argv.slice(2);
if (!FOLDER) { console.error('node tools/generators/twelve-yards-moves.mjs <folder with the .bvh files> [--get]'); process.exit(1); }
mkdirSync(FOLDER, { recursive: true });
const file = m => { const p = join(FOLDER, m + '.bvh'); if (!existsSync(p) && get) execFileSync('curl', ['-sSfo', p, `https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/${m.split('_')[0].padStart(3, '0')}/${m}.bvh`]); return p; };

/** A limb's turn from where it points (`u`), where the next bone goes (`v`) and, when the joint is almost straight, its own axis (`x`): z away from where it points, x the way the joint opens (`sign`). */
function limb(u, v, x, sign) {
  const side = sub(v, times(u, dot(v, u))), bent = Math.hypot(...side), k = clamp((bent - 0.12) / 0.3, 0, 1), flat = unit(sub(x, times(u, dot(x, u))));
  const X = unit(add(times(flat, 1 - k), times(side, sign * k / (bent || 1)))), Z = times(u, -1), Y = unit(cross(Z, X)); return [...unit(cross(Y, Z)), ...Y, ...Z];
}
const angle = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));

function retarget(q, i) {
  const { r, p } = q.frames[i], J = n => { const k = q.names.indexOf(n); if (k < 0) throw new Error('no joint ' + n); return k; }, dir = (a, b) => unit(sub(p[J(b)], p[J(a)]));
  const hips = r[J('Hips')], chest = r[J('Spine1')], head = r[J('Head')], out = { turned: hips, waist: by(across(hips), chest), head: by(across(chest), head) };
  for (const [S, k] of [['Left', 'L'], ['Right', 'R']]) {
    const u = dir(S + 'Arm', S + 'ForeArm'), v = dir(S + 'ForeArm', S + 'Hand'), arm = limb(u, v, on(r[J(S + 'Arm')], [1, 0, 0]), 1);
    out['arm' + k] = { m: by(across(chest), arm), e: angle(u, v) };
    const t = dir(S + 'UpLeg', S + 'Leg'), h = dir(S + 'Leg', S + 'Foot'), leg = limb(t, h, on(r[J(S + 'UpLeg')], [1, 0, 0]), -1), knee = angle(t, h);
    // The foot against the shin, and how much less than square to it, as in the first frame (the T pose, standing flat)
    const shin = by(leg, [Math.cos(knee), 0, -Math.sin(knee), 0, 1, 0, Math.sin(knee), 0, Math.cos(knee)]), f = on(across(shin), dir(S + 'Foot', S + 'ToeBase')), p0 = q.frames[0].p, rest = unit(sub(p0[J(S + 'ToeBase')], p0[J(S + 'Foot')]));
    out['leg' + k] = { m: by(across(hips), leg), k: knee, a: clamp(Math.atan2(-f[2], f[0]) - Math.atan2(-rest[2], Math.hypot(rest[0], rest[1])), -0.7, 1.1) };
  }
  return out;
}
/** A few pictures round one, weighed by how near they are (`wide`, in pictures of the 120 a second): what a marker trembled or jumped is not the person's doing. */
function calm(q, i, wide) {
  const sum = {}; let all = 0, first = null;
  for (let d = -Math.ceil(wide * 2); d <= Math.ceil(wide * 2); d++) {
    const n = clamp(i + d, 1, q.frames.length - 1), w = Math.exp(-d * d / (2 * wide * wide)), f = retarget(q, n), one = { hips: q.frames[n].p[0], sole: [q.sole(n)], turned: quat(f.turned), waist: quat(f.waist), head: quat(f.head), aL: quat(f.armL.m), aR: quat(f.armR.m), lL: quat(f.legL.m), lR: quat(f.legR.m), bends: [f.armL.e, f.armR.e, f.legL.k, f.legR.k, f.legL.a, f.legR.a] };
    first ||= one; all += w;
    for (const k in one) { const s = one[k].length === 4 && one[k].reduce((a, v, j) => a + v * first[k][j], 0) < 0 ? -1 : 1; sum[k] = one[k].map((v, j) => (sum[k]?.[j] || 0) + v * w * s); }
  }
  for (const k in sum) { const l = sum[k].length === 4 ? Math.hypot(...sum[k]) : all; sum[k] = sum[k].map(v => v / l); }
  return sum;
}
const asPose = (f, back) => ({ x: 0, y: 0, z: 1, turned: quat(by(back, turn(f.turned))), waist: f.waist, head: f.head, armL: { q: f.aL, e: f.bends[0] }, armR: { q: f.aR, e: f.bends[1] }, legL: { q: f.lL, k: f.bends[2], a: f.bends[4] }, legR: { q: f.lR, k: f.bends[3], a: f.bends[5] } });

const MOVES = {}, numbers = []; let at = 0;
for (const [name, rec, from, to, hz, more] of WANTED) {
  const q = readBvh(file(rec)), J = n => q.names.indexOf(n), zero = more.zero ?? from, step = 120 / hz, first = zero - Math.floor((zero - from) / step) * step, frames = [];
  const theirs = Math.hypot(...sub(q.frames[0].p[J('LeftUpLeg')], q.frames[0].p[J('LeftLeg')])) + Math.hypot(...sub(q.frames[0].p[J('LeftLeg')], q.frames[0].p[J('LeftFoot')])), scale = (PEOPLE[0].lengths.thigh + PEOPLE[0].lengths.shin) / theirs;
  const sole = i => Math.min(...['LeftToeBase', 'RightToeBase'].map(n => q.frames[i].p[J(n)][2] - q.frames[0].p[J(n)][2]), ...['LeftFoot', 'RightFoot'].map(n => q.frames[i].p[J(n)][2] - q.frames[0].p[J(n)][2]));
  q.sole = sole; const all = []; for (let i = first; i <= to; i += step) all.push(Math.round(i)); const low = [...all].map(sole).sort((a, b) => a - b), floor = low[Math.floor(low.length * 0.3)];
  // Facing x: where the boot goes at the blow, which way the person looks as they go along, or at first
  const ahead = more.kick ? sub(q.frames[zero + 3].p[J('RightToeBase')], q.frames[zero - 3].p[J('RightToeBase')]) : more.goes ? [0, 1, 2].map(n => q.frames.slice(first, first + 140).reduce((a, f) => a + f.r[0][n], 0)) : on(q.frames[first].r[0], [1, 0, 0]), back = rz(-Math.atan2(ahead[1], ahead[0])), start = q.frames[zero].p[0];
  for (const i of all) {
    // (the blow itself is as it was: it lasts a hundredth of a second)
    const f = calm(q, i, more.kick ? clamp(Math.abs(i - zero) / 9, 0.8, 7) : 5), pose = asPose(f, back), d = on(back, sub(f.hips, start)); pose.x = d[0] * scale; pose.y = d[1] * scale;
    const air = Math.max(0, f.sole[0] - floor - 0.015) * scale; pose.z = 1 - soles(pose) + air; frames.push(pose);
  }
  // In a kick, x = y = 0 is the middle of the ball: the boot's instep behind it
  if (more.kick) { const f = frames[Math.round((zero - first) / step)], b = joints(f).insteps[1]; console.log(name, 'instep', b.map(v => v.toFixed(2)).join(), 'run', frames.filter((_, i) => i % 6 === 0).map(f => `${f.x.toFixed(2)},${f.y.toFixed(2)},${f.z.toFixed(2)}`).join(' ')); for (const g of frames) { g.x -= b[0] + 0.1; g.y -= b[1]; } }
  MOVES[name] = { at, many: frames.length, hz, zero: Math.round((zero - first) / step), ...(more.swings ? { swings: true } : {}) }; at += frames.length;
  const T = v => Math.round(v * 32767), A = v => Math.round(v * 10000);
  for (const f of frames) numbers.push(...[f.x, f.y, f.z].map(v => Math.round(v * 1000)), ...f.turned.map(T), ...f.waist.map(T), ...f.head.map(T), ...f.armL.q.map(T), ...f.armR.q.map(T), ...f.legL.q.map(T), ...f.legR.q.map(T), A(f.armL.e), A(f.armR.e), A(f.legL.k), A(f.legR.k), A(f.legL.a), A(f.legR.a));
  console.log(name.padEnd(8), rec, `${frames.length} pictures, ${(frames.length / hz).toFixed(1)} s, goes ${frames.at(-1).x.toFixed(2)}, ${frames.at(-1).y.toFixed(2)}, hips ${Math.min(...frames.map(f => f.z)).toFixed(2)} to ${Math.max(...frames.map(f => f.z)).toFixed(2)}`);
}
if (numbers.some(v => !Number.isFinite(v) || Math.abs(v) > 32767)) throw new Error('a number does not fit');
const data = Buffer.from(new Int16Array(numbers).buffer).toString('base64'), OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'labs', 'twelve-yards', 'players', 'moves-data.js');
writeFileSync(OUT, `/** Generated by tools/generators/twelve-yards-moves.mjs from recordings of people (mocap.cs.cmu.edu, free for any use; funded by NSF EIA-0196217): where each move is in the data, its pictures a second and its zero. */\nexport const MOVES = ${JSON.stringify(MOVES)};\nexport const DATA = '${data}';\n`);
console.log(`${at} pictures, ${Math.round(data.length / 1024)} KB`);
