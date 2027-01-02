#!/usr/bin/env node
/**
 * Twelve Yards' footballers: the body, its clothes and its bones from MakeHuman, released as CC0 (public domain); the head, the ears and the four heads of hair made here, as Japanese animation draws them.
 *
 *   node tools/generators/twelve-yards-players.mjs <makehuman/data> <system assets>
 *
 *   <makehuman/data>   makehuman/data of https://github.com/makehumancommunity/makehuman (the body, its targets, its rig's weights)
 *   <system assets>    makehuman_system_assets_cc0.zip, unpacked (files.makehumancommunity.org/asset_packs/makehuman_system_assets/)
 *
 * It writes public/labs/twelve-yards/players/body.bin (one mesh with both roles' parts and two people's shapes) and body-data.js (its joints and how
 * the mesh at rest, arms half raised, goes to the skeleton's straight pose). No picture goes with it: colours are flat and faces are painted by faces.js. The sources are 400 MB and stay out of the repo.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [DATA, ASSETS] = process.argv.slice(2);
if (!ASSETS) { console.error('node tools/generators/twelve-yards-players.mjs <makehuman/data> <system assets>'); process.exit(1); }
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'labs', 'twelve-yards', 'players');
const text = (...p) => readFileSync(join(...p), 'utf8');

/* ---------------- Reading ---------------- */
/** An .obj: places (MakeHuman's: decimetres, y up, facing z), picture coordinates and faces [[place, uv]…] by group. */
function obj(path) {
  const v = [], vt = [], faces = []; let g = '';
  for (const l of text(path).split('\n')) {
    const t = l.trim().split(/\s+/);
    if (t[0] === 'v') v.push(t.slice(1, 4).map(Number)); else if (t[0] === 'vt') vt.push(t.slice(1, 3).map(Number)); else if (t[0] === 'g') g = t[1];
    else if (t[0] === 'f') faces.push({ g, c: t.slice(1).map(q => q.split('/').map(x => (x ? +x - 1 : 0))) });
  }
  return { v, vt, faces };
}
const target = name => { const m = []; for (const l of text(DATA, 'targets', 'macrodetails', name + '.target').split('\n')) { const t = l.trim().split(/\s+/); if (t.length === 4 && !l.startsWith('#')) m.push([+t[0], +t[1], +t[2], +t[3]]); } return m; };
const base = obj(join(DATA, '3dobjs', 'base.obj'));
/** Somebody: the base moved by targets, each so much. */
const shaped = list => { const v = base.v.map(p => [...p]); for (const [name, k] of list) for (const [i, x, y, z] of target(name)) { v[i][0] += x * k; v[i][1] += y * k; v[i][2] += z * k; } return v; };
const athlete = race => [
  [`${race}-male-young`, 1], ['universal-male-young-averagemuscle-averageweight', 0.45], ['universal-male-young-maxmuscle-averageweight', 0.25], ['universal-male-young-maxmuscle-minweight', 0.3],
  ['proportions/male-young-averagemuscle-averageweight-idealproportions', 0.55], ['height/male-young-averagemuscle-averageweight-maxheight', 0.28],
];
const PEOPLE = [shaped(athlete('caucasian')), shaped(athlete('african'))];

/* ---------------- The skeleton: 139 bones to fifteen, two collarbones, a half of each big joint, and in each hand the fingers (two parts, the four together) and the thumb ----------------
 * A shoulder is not a hinge in one point: the collarbone rises and comes forward with the arm, and the flesh shares the turn. So what bends between two bones goes through a third
 * that turns half as much (body.js `skeleton`): nothing pinches, nor stands out square. */
export const BONE = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, thighL: 7, shinL: 8, thighR: 9, shinR: 10, footL: 11, footR: 12, handL: 13, handR: 14, collarL: 15, collarR: 16, shoulderL: 17, shoulderR: 18, elbowL: 19, elbowR: 20, groinL: 21, groinR: 22, kneeL: 23, kneeR: 24, fingersL: 25, fingersR: 26, tipsL: 27, tipsR: 28, thumbL: 29, thumbR: 30 };
function into(name) {
  const side = name.endsWith('.L') ? 'L' : name.endsWith('.R') ? 'R' : '', n = name.replace(/\.[LR]$/, ''), one = b => [[BONE[b], 1]], two = (a, b, k) => [[BONE[a], 1 - k], [BONE[b], k]];
  if (/^(root|pelvis|spine05)/.test(n)) return one('hips'); if (n === 'spine04') return two('hips', 'chest', 0.4); if (n === 'spine03') return two('hips', 'chest', 0.8);
  if (/^(spine|breast)/.test(n)) return one('chest'); if (n === 'clavicle') return two('chest', 'collar' + side, 0.75); if (n === 'shoulder01') return two('collar' + side, 'arm' + side, 0.25);
  if (n === 'neck01') return two('chest', 'head', 0.3); if (n === 'neck02') return two('chest', 'head', 0.6); if (n === 'neck03') return two('chest', 'head', 0.9);
  if (/^upperarm/.test(n)) return one('arm' + side); if (/^lowerarm/.test(n)) return one('fore' + side); if (/^(wrist|metacarpal|finger)/.test(n)) return one('hand' + side);
  if (/^upperleg/.test(n)) return one('thigh' + side); if (/^lowerleg/.test(n)) return one('shin' + side); if (/^(foot|toe)/.test(n)) return one('foot' + side);
  return one('head');
}
const weights = base.v.map(() => new Map());
for (const [bone, list] of Object.entries(JSON.parse(text(DATA, 'rigs', 'default_weights.mhw')).weights)) for (const [b, k] of into(bone)) for (const [i, w] of list) weights[i].set(b, (weights[i].get(b) || 0) + w * k);
/** Weights shared out with the points next to them, `times` over: no crease where a bone's say ends. */
function smoothed(list, faces, times, keep = () => 0.5) {
  const next = list.map(() => new Set()); for (const f of faces) f.forEach((c, k) => { const a = c[0], b = f[(k + 1) % f.length][0]; next[a].add(b); next[b].add(a); });
  for (let t = 0; t < times; t++) list = list.map((m, i) => { if (!next[i].size) return m; const k = keep(i), out = new Map(); for (const [b, w] of m) out.set(b, w * k); for (const j of next[i]) for (const [b, w] of list[j]) out.set(b, (out.get(b) || 0) + w * (1 - k) / next[i].size); return out; });
  return list;
}
/** What two bones share goes through the half between them. */
const HALVES = ['L', 'R'].flatMap(s => [[['chest', 'collar' + s], 'arm' + s, 'shoulder' + s], [['arm' + s], 'fore' + s, 'elbow' + s], [['hips', 'chest'], 'thigh' + s, 'groin' + s], [['thigh' + s], 'shin' + s, 'knee' + s]]);
function halved(m) {
  const out = new Map(m), get = b => out.get(b) || 0;
  for (const [parents, child, half] of HALVES) {
    const c = get(BONE[child]), P = parents.reduce((a, b) => a + get(BONE[b]), 0), T = c + P; if (c < 0.004 || P < 0.004) continue;
    const t = c / T, h = T * (t < 0.5 ? 2 * t : 2 - 2 * t), k = t < 0.5 ? (T - h) / P : 0; for (const b of parents) if (out.has(BONE[b])) out.set(BONE[b], get(BONE[b]) * k);
    out.set(BONE[child], t < 0.5 ? 0 : T - h); out.set(BONE[half], get(BONE[half]) + h);
  }
  return out;
}
/** The four that weigh most, adding up to one. */
const four = m => { const l = [...halved(m)].sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, q) => a + q[1], 0) || 1; while (l.length < 4) l.push([0, 0]); return l.map(([b, w]) => [b, w / s]); };
/** Within a hand, what hangs from the knuckles, from the next joints and from the thumb's: shared out only once, or the fingers would fold like a sheet. */
let handParts = base.v.map(() => new Map());
for (const [bone, list] of Object.entries(JSON.parse(text(DATA, 'rigs', 'default_weights.mhw')).weights)) {
  const m = bone.match(/^(wrist|metacarpal|finger)(\d?)(?:-(\d))?\.([LR])$/); if (!m) continue;
  const b = BONE[(m[1] !== 'finger' ? 'hand' : m[2] === '1' ? (m[3] === '1' ? 'hand' : 'thumb') : m[3] === '1' ? 'fingers' : 'tips') + m[4]]; for (const [i, w] of list) handParts[i].set(b, (handParts[i].get(b) || 0) + w);
}
{
  const faces = base.faces.filter(f => f.g === 'body').map(f => f.c), soft = smoothed(weights, faces, 5); handParts = smoothed(handParts, faces, 1);
  soft.forEach((m, i) => { for (const b of [BONE.handL, BONE.handR]) { const all = [...handParts[i].values()].reduce((a, x) => a + x, 0), w = m.get(b); if (w && all > 0.01) { m.delete(b); for (const [c, x] of handParts[i]) m.set(c, (m.get(c) || 0) + w * x / all); } } weights[i] = m; });
}

/** To ours: metres, facing +x, his left at +y, z up, his soles on 0. */
const floor = PEOPLE.map(v => Math.min(...base.faces.filter(f => f.g === 'body').flatMap(f => f.c.map(c => v[c[0]][1]))));
// (1.82 m barefoot: MakeHuman's tallest stand over two metres)
const size = PEOPLE.map((v, who) => 1.82 / ((Math.max(...base.faces.filter(f => f.g === 'body').flatMap(f => f.c.map(c => v[c[0]][1]))) - floor[who]) / 10));
const ours = (p, who) => [p[2] / 10 * size[who], p[0] / 10 * size[who], (p[1] - floor[who]) / 10 * size[who]];
const SOLE = 0.024; // (his shoes' soles)
const rig = JSON.parse(text(DATA, 'rigs', 'default.mhskel')).joints;
const jointOf = (name, who) => { const l = rig[name]; const s = l.reduce((a, i) => a.map((x, k) => x + PEOPLE[who][i][k] / l.length), [0, 0, 0]); const q = ours(s, who); q[2] += SOLE; return q; };

/* ---------------- Clothes, fitted to each body as MakeHuman does ---------------- */
function garment(folder, name) {
  const dir = join(ASSETS, folder, name), o = obj(join(dir, name + '.obj')), lines = text(dir, name + '.mhclo').split('\n'), refs = []; let on = false; const scale = {};
  for (const l of lines) {
    const t = l.trim().split(/\s+/);
    if (/^[xyz]_scale$/.test(t[0])) scale[t[0][0]] = [+t[1], +t[2], +t[3]];
    else if (t[0] === 'verts') on = true; else if (on && /^\d+$/.test(t[0])) { const n = t.map(Number); refs.push(n.length === 1 ? [n[0], n[0], n[0], 1, 0, 0, 0, 0, 0] : n); } else if (on && t[0] && refs.length) on = false;
  }
  const fit = PEOPLE.map((v, who) => {
    const k = ['x', 'y', 'z'].map((a, i) => (scale[a] ? Math.abs(v[scale[a][0]][i] - v[scale[a][1]][i]) / scale[a][2] : 1));
    return refs.map(([a, b, c, u, w, x, ...d]) => ours([0, 1, 2].map(i => u * v[a][i] + w * v[b][i] + x * v[c][i] + d[i] * k[i]), who));
  });
  const w = refs.map(([a, b, c, u, v, x]) => { const m = new Map(); for (const [i, k] of [[a, u], [b, v], [c, x]]) for (const [bone, q] of weights[i]) m.set(bone, (m.get(bone) || 0) + q * Math.max(0, k)); return m; });
  return { ...o, fit, w: smoothed(w, o.faces.map(f => f.c), folder === 'clothes' ? 4 : 0) };
}

/* ---------------- The parts ---------------- */
const PART = { skin: 0, shirt: 1, shorts: 2, sock: 3, shoe: 4, glove: 6, arm: 8, hand: 9, face: 10, ear: 11, hair: 20 }; // (hair: 20 the first head of hair, 21 the second…)
const J = PEOPLE.map((_, who) => Object.fromEntries(Object.entries({ shoulder: 'upperarm01.L____head', elbow: 'lowerarm01.L____head', wrist: 'wrist.L____head', knuckle: 'finger3-1.L____head', hip: 'upperleg01.L____head', knee: 'lowerleg01.L____head', ankle: 'foot.L____head', collar: 'clavicle.L____head', neck: 'neck02____head', waist: 'spine04____head', root: 'root____head' }).map(([k, n]) => [k, jointOf(n, who)])));
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** How far along a limb a place is (0 at its joint, 1 at the next), on its own side, and its way off the limb's line. */
function along(p, a, b) { const s = p[1] < 0 ? -1 : 1, q = [p[0], p[1] * s, p[2]], d = sub(b, a), t = dot(sub(q, a), d) / dot(d, d), off = sub(q, add(a, d, t)); return { t, off: [off[0], off[1] * s, off[2]] }; }

const V = [], I = [], seen = new Map();
/** Adds triangles of a source: `at[who][i]` its places, `w[i]` its weights; `cut(p)` positive where it is kept (a triangle across the line is cut on it). */
function part(id, { at, w, uv, faces, cut = null, key, calm = 0 }) {
  // (the light falls on a simpler shape than the one drawn: two tones with a clean edge ask for a surface with no small bumps)
  const normals = at.map(Q => { const P = calm ? eased(Q, faces, calm, () => 0.5) : Q, N = P.map(() => [0, 0, 0]); for (const f of faces) for (let k = 1; k + 1 < f.length; k++) { const [a, b, c] = [f[0][0], f[k][0], f[k + 1][0]], n = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const i of [a, b, c]) N[i] = add(N[i], n); } return N.map(n => { const l = len(n) || 1; return n.map(x => x / l); }); });
  const point = ([i, t]) => ({ p: at.map(P => P[i]), n: normals.map(N => N[i]), uv: uv[t] || [0, 0], w: w[i], k: `${key}/${i}/${t}` });
  const between = (a, b, k) => { const m = new Map(); for (const [q, s] of [[a, 1 - k], [b, k]]) for (const [bone, x] of q.w) m.set(bone, (m.get(bone) || 0) + x * s); const mid = (x, y) => x.map((v, i) => v + (y[i] - v) * k); return { p: a.p.map((v, i) => mid(v, b.p[i])), n: a.n.map((v, i) => mid(v, b.n[i])), uv: mid(a.uv, b.uv), w: m, k: [a.k, b.k].sort().join('~') }; };
  const put = q => { const k = id + ':' + q.k; let n = seen.get(k); if (n === undefined) { n = V.length; V.push({ ...q, id }); seen.set(k, n); } I.push(n); };
  for (const f of faces) for (let k = 1; k + 1 < f.length; k++) {
    let poly = [point(f[0]), point(f[k]), point(f[k + 1])];
    if (cut) { const c = poly.map(q => cut(q.p[0])); if (c.every(x => x <= 0)) continue; if (c.some(x => x < 0)) { const out = []; poly.forEach((q, i) => { const j = (i + 1) % 3, a = c[i], b = c[j]; if (a >= 0) out.push(q); if ((a >= 0) !== (b >= 0)) out.push(between(q, poly[j], a / (a - b))); }); poly = out; } }
    for (let i = 1; i + 1 < poly.length; i++) { put(poly[0]); put(poly[i]); put(poly[i + 1]); }
  }
}
/**
 * Hands at rest are flat in MakeHuman: each finger folded at its three joints, `k` rad at the first and more at the next, the thumb less. By the rig's own
 * weights, before it is collapsed: the joints on, each turns what hangs from it.
 */
const fingerWeights = {}; { const W = JSON.parse(text(DATA, 'rigs', 'default_weights.mhw')).weights; for (const s of ['L', 'R']) for (let f = 1; f <= 5; f++) for (let k = 1; k <= 3; k++) fingerWeights[`${f}-${k}.${s}`] = new Map(W[`finger${f}-${k}.${s}`]); }
function curled(P, who, amount) {
  const out = P.map(p => [...p]);
  for (const s of ['L', 'R']) for (let f = 1; f <= 5; f++) {
    const jn = k => jointOf(`finger${f}-${k}.${s}____head`, who), tip = jointOf(`finger${f}-3.${s}____tail`, who), J3 = [jn(1), jn(2), jn(3)], wrist = jointOf(`wrist.${s}____head`, who), a = jointOf(`finger2-1.${s}____head`, who), b = jointOf(`finger5-1.${s}____head`, who);
    const un = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, across = un(sub(b, a)), dir = un(sub(J3[1], J3[0])); let palm = un(cross(sub(a, wrist), sub(b, wrist))); if (s === 'R') palm = palm.map(x => -x);
    // (the palm looks down and in with the arms half raised: fold toward it)
    if (palm[2] > 0) palm = palm.map(x => -x);
    const axis = f === 1 ? un(add(cross(dir, palm), across, 0.3)) : un(cross(dir, palm)), R = (v, t) => { const c = Math.cos(t), q = Math.sin(t), d = dot(axis, v), x = cross(axis, v); return v.map((y, i) => y * c + x[i] * q + axis[i] * d * (1 - c)); };
    const t = (f === 1 ? [0.1, 0.25, 0.3] : [0.75, 1, 0.8]).map(x => x * amount * (1 + (f - 2) * 0.12)); void tip;
    // where a place goes when it hangs from the first k joints
    const move = (p, k) => { let q = p; for (let i = k - 1; i >= 0; i--) q = add(R(sub(q, J3[i]), t[i]), J3[i]); return q; };
    for (let k = 1; k <= 3; k++) for (const [i, w] of fingerWeights[`${f}-${k}.${s}`]) out[i] = add(out[i], sub(move(P[i], k), P[i]), w);
  }
  return out;
}
const lift = v => v.map(p => [p[0], p[1], p[2] + SOLE]);
const flatHands = PEOPLE.map((v, who) => lift(v.map(p => ours(p, who)))), bodyAt = flatHands.map((P, who) => curled(P, who, 0.5)), openHands = flatHands.map((P, who) => curled(P, who, 0.2)), skinFaces = base.faces.filter(f => f.g === 'body');
const most = i => { const b = [...weights[i]].sort((x, y) => y[1] - x[1])[0]?.[0] ?? 0; return b === BONE.collarL || b === BONE.collarR ? BONE.chest : b >= BONE.fingersL ? (b % 2 ? BONE.handL : BONE.handR) : b; }, by = (f, set) => set.includes(most(f.c[0][0]));
const j = J[0], pos = i => bodyAt[0][i], faceOn = (bones, ok = () => true) => skinFaces.filter(f => by(f, bones) && f.c.some(c => ok(pos(c[0])))).map(f => f.c);
const B = BONE, normalsOf = (P, faces) => { const N = P.map(() => [0, 0, 0]); for (const f of faces) for (let k = 1; k + 1 < f.length; k++) { const n = cross(sub(P[f[k][0]], P[f[0][0]]), sub(P[f[k + 1][0]], P[f[0][0]])); for (const c of [f[0], f[k], f[k + 1]]) N[c[0]] = add(N[c[0]], n); } return N.map(n => { const l = len(n) || 1; return n.map(x => x / l); }); };
const swell = (P, faces, by_) => { const N = normalsOf(P, faces); return P.map((p, i) => add(p, N[i], typeof by_ === 'function' ? by_(p) : by_)); };
const body = { w: weights, uv: base.vt };
const all = skinFaces.map(f => f.c);

// What shows of him: head and neck, arms from the sleeve on, hands, the legs between the shorts and the socks
// (the neck, slimmer as it goes up into the head)
const necked = bodyAt.map((P, who) => P.map(p => { const k = Math.max(0, Math.min(1, (p[2] - J[who].neck[2] + 0.07) / 0.09)) * 0.34 + Math.max(0, Math.min(1, (p[2] - J[who].neck[2] - 0.03) / 0.05)) * 0.3; return Math.abs(p[1]) < 0.12 && k > 0 ? [p[0] + (J[who].neck[0] + 0.004 - p[0]) * k, p[1] * (1 - k), p[2]] : p; }));
part(PART.skin, { ...body, at: necked, key: 'b', calm: 8, faces: skinFaces.filter(f => by(f, [B.head, B.chest]) && f.c.every(c => pos(c[0])[2] > j.neck[2] - 0.13 && pos(c[0])[2] < j.neck[2] + (pos(c[0])[0] > 0.045 ? 0.055 - 0.9 * (pos(c[0])[0] - 0.045) : 0.055 + 0.055 * Math.min(1, (0.045 - pos(c[0])[0]) / 0.04)) && Math.abs(pos(c[0])[1]) < 0.15)).map(f => f.c) });
part(PART.arm, { ...body, at: bodyAt, key: 'b', calm: 8, faces: faceOn([B.armL, B.armR, B.foreL, B.foreR]), cut: p => along(p, j.shoulder, j.elbow).t - 0.44 });
part(PART.hand, { ...body, at: bodyAt, key: 'b', calm: 3, faces: faceOn([B.handL, B.handR]) });
part(PART.skin, { ...body, at: bodyAt, key: 'l', calm: 10, faces: faceOn([B.thighL, B.thighR, B.shinL, B.shinR]), cut: p => Math.min(along(p, j.hip, j.knee).t - 0.42, 0.2 - along(p, j.knee, j.ankle).t) });
// The socks: his own shins, thicker, with the guard in front, turned over under the knee
const sock = bodyAt.map(P => swell(P, all, p => { const { t } = along(p, j.knee, j.ankle), front = Math.max(0, p[0] - j.knee[0] + 0.02) * 6; return 0.0035 + 0.006 * Math.max(0, 1 - Math.abs(t - 0.42) * 2.6) * Math.min(1, front) + (t < 0.2 ? 0.003 : 0); }));
part(PART.sock, { ...body, at: sock, key: 's', calm: 8, faces: faceOn([B.shinL, B.shinR, B.footL, B.footR]), cut: p => Math.min(along(p, j.knee, j.ankle).t - 0.13, 1.02 - along(p, j.knee, j.ankle).t) });
// The gloves: his own hands, padded, and a cuff over the wrist
const padded = openHands.map(P => swell(P, all, p => { const { t } = along(p, j.elbow, j.wrist), hand = along(p, j.wrist, j.knuckle).t; return t < 1 ? 0.011 : 0.0085 + 0.004 * Math.max(0, 1 - Math.abs(hand - 0.5) * 1.5); }));
part(PART.glove, { ...body, at: padded, key: 'g', calm: 4, faces: faceOn([B.handL, B.handR, B.foreL, B.foreR]), cut: p => along(p, j.elbow, j.wrist).t - 0.8 });

// The shirt: MakeHuman's t-shirt, looser; the shorts: its trousers, cut over the knee and opened out round each leg
const suit = garment('clothes', 'male_casualsuit06'), top = suit.faces.filter(f => f.c.every(c => suit.vt[c[1]][1] > 0.585)).map(f => f.c), legs = suit.faces.filter(f => f.c.every(c => suit.vt[c[1]][1] <= 0.585)).map(f => f.c);
/** A cloth's places shared out with the points next to them: what stands out square is rounded, `k` how much at each place. */
function eased(P, faces, times, k) { const next = P.map(() => new Set()); for (const f of faces) f.forEach((c, i) => { const a = c[0], b = f[(i + 1) % f.length][0]; next[a].add(b); next[b].add(a); }); const same = new Map(); P.forEach((p, i) => { const q = p.map(x => x.toFixed(4)).join(); (same.get(q) || same.set(q, []).get(q)).push(i); }); for (const l of same.values()) if (l.length > 1) { const all_ = new Set(l.flatMap(i => [...next[i]])); for (const i of l) next[i] = all_; }
  for (let t = 0; t < times; t++) P = P.map((p, i) => { const q = k(p); if (!next[i].size || q <= 0) return p; const m = [0, 0, 0]; for (const j_ of next[i]) for (let x = 0; x < 3; x++) m[x] += P[j_][x] / next[i].size; return p.map((v, x) => v + (m[x] - v) * q); }); return P; }
const crown = p => 0.6 * Math.max(0, 1 - Math.hypot(Math.abs(p[1]) - j.shoulder[1], p[2] - j.shoulder[2] - 0.05) / 0.16);
const loose = suit.fit.map(P => swell(eased(lift(P), top, 9, crown), top, p => 0.006 + 0.018 * Math.max(0, Math.min(1, (j.waist[2] + 0.16 - p[2]) / 0.3))));
part(PART.shirt, { at: loose, w: suit.w, uv: suit.vt, key: 't', calm: 16, faces: top });
const shorts = suit.fit.map((P, who) => swell(lift(P), legs, 0.006).map(p => {
  const { t, off } = along(p, J[who].hip, J[who].knee), k = Math.max(0, Math.min(1, (t - 0.02) / 0.6)), l = len(off) || 1, out = Math.sign(p[1]) * off[1] > 0 ? 1 : 0.35;
  return add(p, off.map(x => x / l), k * (0.034 * out + 0.01));
}));
part(PART.shorts, { at: shorts, w: suit.w, uv: suit.vt, key: 'p', calm: 12, faces: legs, cut: p => 0.63 - along(p, j.hip, j.knee).t });
const shoe = garment('clothes', 'shoes05');
part(PART.shoe, { at: shoe.fit.map(lift), w: shoe.w, uv: shoe.vt, key: 'z', calm: 6, faces: shoe.faces.map(f => f.c) });
/* ---------------- The head: drawn, not measured ----------------
 * A head of Japanese animation: a round skull, a small pointed chin, a nose that is hardly there; the eyes, the brows and the mouth are painted on it (faces.js), by where each point is seen
 * from the front. And four heads of hair, each of many locks. All of it hangs from the head's bone. */
const HEAD = { at: [0.012, 0, 0.055], high: 0.262, wide: 1.06 }; // (from the neck's joint to the chin's height; m from chin to crown)
/** A line through points [x, y]…, eased. */
const line_ = l => x => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const [a, u] = l[i - 1], [b, v] = l[i], k = (x - a) / (b - a); return u + (v - u) * k * k * (3 - 2 * k) * 0.5 + (v - u) * k * 0.5; } return l.at(-1)[1]; };
const WIDTH = line_([[0, 0.012], [0.05, 0.03], [0.14, 0.05], [0.26, 0.07], [0.4, 0.084], [0.55, 0.092], [0.7, 0.093], [0.82, 0.083], [0.92, 0.06], [0.98, 0.03], [1, 0]]);
const FRONT = line_([[0, 0.06], [0.05, 0.072], [0.14, 0.078], [0.26, 0.081], [0.4, 0.082], [0.55, 0.084], [0.7, 0.088], [0.82, 0.08], [0.92, 0.058], [0.98, 0.029], [1, 0]]);
const BACK = line_([[0, -0.035], [0.05, -0.01], [0.14, 0.02], [0.26, 0.055], [0.4, 0.082], [0.55, 0.1], [0.7, 0.103], [0.82, 0.09], [0.92, 0.063], [0.98, 0.031], [1, 0]]);
/** A point of the head: `a` round it (0 the nose, positive to his left), `h` from chin (0) to crown (1), `out` m off the skin. */
function onHead(a, h, out = 0) {
  const c = Math.cos(a), q = Math.sin(a), w = WIDTH(h) * HEAD.wide, f = FRONT(h), b = BACK(h), x = c > 0 ? f * c ** 0.82 : -b * (-c) ** 0.9, y = w * Math.sign(q) * Math.abs(q) ** 0.92;
  // (the nose: a small wedge; the sockets a little in)
  const nose = Math.exp(-((y / 0.011) ** 2)) * Math.max(0, 1 - Math.abs(h - 0.35) / 0.085) * (c > 0 ? 1 : 0), eye = Math.exp(-(((Math.abs(y) - 0.036) / 0.02) ** 2) - ((h - 0.47) / 0.07) ** 2) * (c > 0 ? 1 : 0), n = [c * 0.9, q, (h - 0.5) * 1.3], l = len(n);
  return [x + 0.014 * nose - 0.004 * eye + n[0] / l * out, y + n[1] / l * out, h * HEAD.high + n[2] / l * out];
}
const headBone = () => new Map([[BONE.head, 1]]), BIG = 1.12, headAt = (p, who) => [p[0] * BIG + J[who].neck[0] + HEAD.at[0], p[1] * BIG, p[2] * BIG + J[who].neck[2] + HEAD.at[2] - 0.022];
/** Triangles of ours, hung from the head: `points` in the head's own place, `faces` of three, `uv` a picture coordinate each. */
const hung = (id, key, points, faces, uv) => part(id, { at: [0, 1].map(who => points.map(p => headAt(p, who))), w: points.map(headBone), uv, faces: faces.map(f => f.map(i => [i, i])), key });
{
  const points = [], uv = [], faces = [], nu = 64, nv = 44;
  for (let k = 0; k <= nv; k++) for (let i = 0; i < nu; i++) { const a = (i / nu) * 2 * Math.PI - Math.PI, h = k / nv, p = onHead(a, h); points.push(p); uv.push([0.5 + p[1] / 0.22, Math.cos(a) > 0.02 ? p[2] / HEAD.high : 0]); }
  for (let k = 0; k < nv; k++) for (let i = 0; i < nu; i++) { const a = k * nu + i, b = k * nu + (i + 1) % nu, c = a + nu, d = b + nu; faces.push([a, b, d], [a, d, c]); }
  hung(PART.face, 'face', points, faces, uv);
  // The ears: a flat oval each, leaning back
  for (const s of [1, -1]) { const P = [], F_ = [], n = 14, m = 7, at = onHead(s * 1.62, 0.42); for (let k = 0; k <= m; k++) for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, u = k / m * Math.PI, x = Math.sin(u) * Math.cos(t) * 0.0155, z = Math.sin(u) * Math.sin(t) * 0.028, y = Math.cos(u) * 0.0085; P.push([at[0] - 0.004 + x - z * 0.25, at[1] + s * (0.002 + y - x * 0.35), at[2] + z]); } for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, f = [[a, b, b + n], [a, b + n, a + n]]; for (const t of f) F_.push(s > 0 ? t : [t[0], t[2], t[1]]); } hung(PART.ear, 'ear' + s, P, F_, P.map(() => [0, 0])); }
}
/** A lock of hair: from a place on the head out, `long` m, `wide` at its root, bending as it goes toward `bend`, to a point. Its picture coordinate says how far along it is. */
function lock(points, faces, uv, a, h, { long, wide, out = 1, up = 0, side = 0, bend = [0, 0, -0.4], thick = 0.5 }) {
  const from = onHead(a, h, -0.006), n0 = sub(onHead(a, h, 0.02), onHead(a, h, 0)), un = v => { const l = len(v) || 1; return v.map(x => x / l); }, n = un(n0), tang = un(cross([0, 0, 1], n)), rise = cross(n, tang), d0 = un(add(add(n.map(x => x * out), rise, up), tang, side)), N = 6, M = 6, start = points.length;
  let p = from, d = d0; const flat_ = un(cross(d0, cross(n, d0)));
  for (let k = 0; k <= N; k++) {
    const t = k / N, w = wide * (k === 0 ? 0.92 : Math.sin(Math.min(1, t * 2.4 + 0.45) * Math.PI / 2)) * (1 - t ** 1.7), across = un(cross(d, flat_)), face_ = un(cross(across, d));
    for (let i = 0; i < M; i++) { const q = i / M * 2 * Math.PI, c = Math.cos(q) * w, e = Math.sin(q) * w * thick; points.push(p.map((v, x) => v + across[x] * c + face_[x] * e)); uv.push([t, i / M]); }
    p = add(p, d, long / N); d = un(add(d, bend, 1 / N));
  }
  const tip = points.length; points.push(p); uv.push([1, 0.5]);
  for (let k = 0; k < N; k++) for (let i = 0; i < M; i++) { const A = start + k * M + i, b = start + k * M + (i + 1) % M; faces.push([A, b, b + M], [A, b + M, A + M]); } void tip;
}
/** The scalp under the locks, down to a line `low(a)` round the head. */
function scalp(points, faces, uv, low, out = 0.008) { const nu = 48, nv = 14, s0 = points.length; for (let k = 0; k <= nv; k++) for (let i = 0; i < nu; i++) { const a = i / nu * 2 * Math.PI - Math.PI, h = low(a) + (1 - low(a)) * k / nv; points.push(onHead(a, h, k === 0 ? -0.002 : out)); uv.push([0.12 + 0.3 * k / nv, i / nu * 6]); } for (let k = 0; k < nv; k++) for (let i = 0; i < nu; i++) { const a = s0 + k * nu + i, b = s0 + k * nu + (i + 1) % nu; faces.push([a, b, b + nu], [a, b + nu, a + nu]); } }
{
  const dice = seed => { let r = seed; return () => (r = (r * 16807) % 2147483647) / 2147483647; };
  const front = a => Math.abs(a) < 0.9 ? 0.79 : Math.abs(a) < 1.5 ? 0.79 - 0.27 * (Math.abs(a) - 0.9) / 0.6 : Math.abs(a) < 1.9 ? 0.5 : 0.5 - 0.3 * Math.min(1, (Math.abs(a) - 1.9) / 0.5);
  const STYLES = [
    // 0: short and unruly, its fringe in a few big locks to one side, a tuft up behind
    add_ => { const r = dice(11);
      for (const [a, l, side] of [[-0.98, 0.1, 0.3], [-0.58, 0.125, 0.5], [-0.14, 0.13, 0.4], [0.3, 0.115, 0.1], [0.72, 0.105, -0.3], [1.05, 0.095, -0.3]]) add_(a, 0.84, { long: l, wide: 0.04, out: 1.0, up: -0.45, side, bend: [0.12, 0, -1.7], thick: 0.4 });
      for (let i = 0; i < 9; i++) { const a = 1.35 + i / 8 * 3.58; add_(a, 0.52, { long: 0.085 + 0.025 * r(), wide: 0.043, out: 0.9, up: -0.5, side: (r() - 0.5) * 0.5, bend: [-0.1, 0, -0.9] }); }
      for (let i = 0; i < 9; i++) { const a = 1.2 + i / 8 * 3.88; add_(a, 0.76, { long: 0.105 + 0.03 * r(), wide: 0.046, out: 0.95, up: 0.1, side: (r() - 0.5) * 0.6, bend: [-0.15, 0, -0.6] }); }
      for (const [a, l] of [[0.5, 0.1], [1.7, 0.12], [2.7, 0.15], [3.6, 0.14], [4.6, 0.12], [5.7, 0.1]]) add_(a, 0.93, { long: l, wide: 0.046, out: 0.75, up: 0.75, side: 0.3, bend: [-0.6, 0, -0.35] }); },
    // 1: tall, all of it up and back, like a flame
    add_ => { const r = dice(23);
      for (let i = 0; i < 5; i++) { const a = -0.9 + i / 4 * 1.8; add_(a, 0.83, { long: 0.19 + 0.05 * (1 - Math.abs(a)), wide: 0.05, out: 0.6, up: 1.3, side: -a * 0.2, bend: [-1.0, 0, 0.3] }); }
      for (let i = 0; i < 8; i++) { const a = 1.25 + i / 7 * 3.78; add_(a, 0.7, { long: 0.17 + 0.04 * r(), wide: 0.05, out: 1.0, up: 0.75, side: (r() - 0.5) * 0.3, bend: [-0.5, 0, 0.5] }); }
      for (let i = 0; i < 6; i++) { const a = 1.8 + i / 5 * 2.68; add_(a, 0.46, { long: 0.11 + 0.02 * r(), wide: 0.042, out: 0.95, up: 0.05, side: (r() - 0.5) * 0.3, bend: [-0.3, 0, -0.3] }); }
      for (let i = 0; i < 5; i++) add_(i / 5 * 6.28 + 0.3, 0.94, { long: 0.21 + 0.03 * r(), wide: 0.052, out: 0.5, up: 1.3, bend: [-0.6, 0, 0.3] }); add_(-0.25, 0.84, { long: 0.13, wide: 0.02, out: 1.1, up: 0.1, side: 0.4, bend: [0.15, 0, -2.3] }); },
    // 2: long, parted, over his ears and his neck
    add_ => { const r = dice(37);
      for (const [a, l, side] of [[-1.05, 0.19, 0.1], [-0.68, 0.165, 0.35], [-0.28, 0.125, 0.75], [0.16, 0.125, -0.7], [0.58, 0.165, -0.4], [0.98, 0.19, -0.1]]) add_(a, 0.86, { long: l, wide: 0.043, out: 1.05, up: -0.3, side: -side, bend: [0.08, 0, -2.2], thick: 0.38 });
      for (let i = 0; i < 9; i++) { const a = 1.35 + i / 8 * 3.58; add_(a, 0.55, { long: 0.18 + 0.03 * r(), wide: 0.046, out: 0.8, up: -0.45, side: (r() - 0.5) * 0.35, bend: [-0.05, 0, -1.3] }); }
      for (let i = 0; i < 9; i++) { const a = 1.25 + i / 8 * 3.78; add_(a, 0.8, { long: 0.19 + 0.03 * r(), wide: 0.048, out: 1.0, up: -0.1, side: (r() - 0.5) * 0.35, bend: [-0.1, 0, -1.7] }); }
      for (let i = 0; i < 6; i++) add_(i / 6 * 6.28 + 0.2, 0.95, { long: 0.13, wide: 0.046, out: 1.0, up: 0.35, side: 0.25, bend: [-0.15, 0, -1.4] }); },
    // 3: a brush of short spikes, shaved at the sides
    add_ => { const r = dice(51);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const a = [(-1.05 + i / 5 * 2.1), -1.3 + i / 5 * 2.6, Math.PI - 1.3 + i / 5 * 2.6][row]; add_(a, [0.84, 0.94, 0.88][row], { long: (row === 0 ? 0.085 : 0.1) + 0.02 * r(), wide: 0.037, out: row === 0 ? 0.85 : 0.5, up: 1.15, side: (r() - 0.5) * 0.3, bend: [-0.35, 0, 0.1] }); } },
  ];
  STYLES.forEach((make, n) => { const points = [], faces = [], uv = []; scalp(points, faces, uv, n === 1 ? a => Math.max(front(a), 0) - 0.02 : front, n === 3 ? 0.005 : 0.014); make((a, h, o) => lock(points, faces, uv, a, h, o)); hung(PART.hair + n, 'hair' + n, points, faces, uv); });
}

/* ---------------- From the pose at rest to the skeleton's, arms and legs straight down ---------------- */
/** The least turn that takes one direction to another, 3 × 3 column-major. */
function turn(a, b) { const u = a.map(v => v / len(a)), w = b.map(v => v / len(b)), x = cross(u, w), c = dot(u, w), k = 1 / (1 + c); return [c + k * x[0] * x[0], k * x[0] * x[1] + x[2], k * x[0] * x[2] - x[1], k * x[1] * x[0] - x[2], c + k * x[1] * x[1], k * x[1] * x[2] + x[0], k * x[2] * x[0] + x[1], k * x[2] * x[1] - x[0], c + k * x[2] * x[2]]; }
const on = (m, v) => [0, 1, 2].map(i => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2]), r5 = x => Math.round(x * 1e5) / 1e5, ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const to3 = (m, v) => on(m, v);
const people = J.map((q, who) => {
  const down = [0, 0, -1], L = { upper: len(sub(q.elbow, q.shoulder)), fore: len(sub(q.wrist, q.elbow)), thigh: len(sub(q.knee, q.hip)), shin: len(sub(q.ankle, q.knee)) }, mid = p => [p[0], 0, p[2]];
  const joints = { shoulder: q.shoulder, elbow: add(q.shoulder, down, L.upper), wrist: add(q.shoulder, down, L.upper + L.fore), hip: q.hip, knee: add(q.hip, down, L.thigh), ankle: add(q.hip, down, L.thigh + L.shin), collar: q.collar, neck: mid(q.neck), waist: mid(q.waist), root: mid(q.root) };
  const rest = Object.fromEntries(['shoulder', 'elbow', 'hip', 'knee'].map(k => [k, q[k].map(r5)]));
  const bind = new Array(17).fill(null).map(() => ({ r: ID, from: [0, 0, 0], to: [0, 0, 0] })), limb = (b, a, next, to) => { const r = next ? turn(sub(next, a), down) : ID; bind[B[b + 'L']] = { r, from: a, to }; const m = v => [v[0], -v[1], v[2]]; bind[B[b + 'R']] = { r: next ? turn(m(sub(next, a)), down) : ID, from: m(a), to: m(to) }; };
  limb('arm', q.shoulder, q.elbow, joints.shoulder); limb('fore', q.elbow, q.wrist, joints.elbow); limb('hand', q.wrist, q.knuckle, joints.wrist); limb('thigh', q.hip, q.knee, joints.hip); limb('shin', q.knee, q.ankle, joints.knee); limb('foot', q.ankle, null, joints.ankle);
  // The left hand, hanging straight: where its knuckles, the next joints and the thumb's are, the line they fold round (toward the palm) and which way the palm looks
  const h = bind[B.handL], flat = n => add(to3(h.r, sub(n, h.from)), h.to), mean = l => l.reduce((a, p) => add(a, p, 1 / l.length), [0, 0, 0]), one = v => v.map(x => x / len(v)), at = n => jointOf(`finger${n}.L____head`, who), K = [2, 3, 4, 5].map(f => flat(at(`${f}-1`))), M2 = [2, 3, 4, 5].map(f => flat(at(`${f}-2`))), T = [flat(at('1-2')), flat(at('1-3'))];
  const line = one(sub(K[3], K[0])), out = one(sub(mean(M2), mean(K))); let palm = one(cross(line, out)); if (palm[1] > 0) palm = palm.map(x => -x); const folds = v => { const a = one(cross(v, palm)); return a; };
  const hand = Object.fromEntries(Object.entries({ knuckles: mean(K), middle: mean(M2), thumb: T[0], axis: folds(out), thumbAxis: folds(one(sub(T[1], T[0]))), palm: one(add(palm, [0, 0, 1], -palm[2])), centre: mean([flat(q.wrist), mean(K), mean(K)]) }).map(([k, v]) => [k, v.map(r5)]));
  return { hand, rest, joints: Object.fromEntries(Object.entries(joints).map(([k, v]) => [k, v.map(r5)])), lengths: Object.fromEntries(Object.entries(L).map(([k, v]) => [k, r5(v)])), bind: bind.map(({ r, from, to }) => { const d = sub(to, on(r, from)); return [...r, ...d].map(r5); }) };
});

/* ---------------- Writing ---------------- */
const UNIT = 14000, STRIDE = 36; // (places in 1/14000 m: two bytes each)
const data = Buffer.alloc(16 + V.length * STRIDE + I.length * 2);
data.write('PKPL', 0); data.writeUInt32LE(V.length, 4); data.writeUInt32LE(I.length, 8); data.writeUInt32LE(STRIDE, 12);
V.forEach((q, n) => {
  const o = 16 + n * STRIDE, s8 = x => Math.max(-127, Math.min(127, Math.round(x * 127)));
  for (const who of [0, 1]) { q.p[who].forEach((x, i) => data.writeInt16LE(Math.round(x * UNIT), o + who * 8 + i * 2)); const l = len(q.n[who]) || 1; q.n[who].forEach((x, i) => data.writeInt8(s8(x / l), o + 16 + who * 4 + i)); }
  data.writeInt16LE(q.id, o + 6);
  data.writeUInt16LE(Math.round(Math.max(0, Math.min(1, q.uv[0])) * 65535), o + 24); data.writeUInt16LE(Math.round(Math.max(0, Math.min(1, 1 - q.uv[1])) * 65535), o + 26);
  let left = 255; four(q.w).forEach(([b, w], i) => { const k = i === 3 ? Math.max(0, left) : Math.min(left, Math.round(w * 255)); left -= k; data.writeUInt8(b, o + 28 + i); data.writeUInt8(k, o + 32 + i); });
});
I.forEach((n, i) => data.writeUInt16LE(n, 16 + V.length * STRIDE + i * 2));
if (V.length > 65535) throw new Error(`${V.length} points: too many for two bytes`);
mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, 'body.bin'), data);
writeFileSync(join(OUT, 'body-data.js'), `/** Generated by tools/generators/twelve-yards-players.mjs (MakeHuman, CC0): each person's joints, limbs and where its big joints are in the mesh (rest), and how the mesh goes to the straight pose (3 × 3 and a move, a bone each). */\nexport const UNIT = ${UNIT};\nexport const PART = ${JSON.stringify(PART)};\nexport const PEOPLE = ${JSON.stringify(people)};\n`);
const count = {}; for (const n of I) count[Object.keys(PART)[V[n].id]] = (count[Object.keys(PART)[V[n].id]] || 0) + 1 / 3;
console.log(V.length, 'points', I.length / 3, 'triangles', Math.round(data.length / 1024), 'KB', Object.fromEntries(Object.entries(count).map(([k, v]) => [k, Math.round(v)])));
console.log('joints', JSON.stringify(people[0].joints)); console.log('height', Math.max(...V.filter(q => q.id === 0).map(q => q.p[0][2])).toFixed(3), Math.max(...V.filter(q => q.id === 0).map(q => q.p[1][2])).toFixed(3));
