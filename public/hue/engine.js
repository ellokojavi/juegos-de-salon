/**
 * Matiz (Hue): the rules, pure, no DOM and no texts (C-2). Paint mixes as real paint does: each of the five paints
 * has a reflectance curve over 16 bands (400–700 nm), a mixture adds their Kubelka–Munk K/S by volume, and the
 * result is seen under D65 light through the CIE 1931 observer (the Wyman–Sloan–Shirley fit). Two colours are
 * compared with CIEDE2000 and the difference becomes a score from 1 to 100. Every target is made from a real
 * recipe of the five paints, so a perfect mix always exists. The hints say which paint and roughly how much,
 * in words, never a number (the owner, 2026-12-29). See docs/games/hue.md.
 */

export const NB = 16;
const WL = Array.from({ length: NB }, (_, i) => 400 + i * 20);
const sig = x => 1 / (1 + Math.exp(-x));
const gau = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2);
const lobe = (x, m, s1, s2) => Math.exp(-0.5 * ((x - m) / (x < m ? s1 : s2)) ** 2);

/** The tin holds CAP volume units; a drop is DROP of them (160 drops in a full tin). */
export const CAP = 8;
export const DROP = 0.05;
/** A colour at or over this, at the first try, keeps practice's streak going. */
export const STREAK_AT = 85;
/** The daily colour is three colours, the same for everyone, one mix each. */
export const DAILY_COLORS = 3;
export const ALL = [0, 1, 2, 3, 4];

/** The five paints, in their buttons' order: red, yellow, blue, white, black. `ui` is the button's colour. */
export const PAINTS = [
  { id: 'red', ui: '#e8323a', refl: l => 0.04 + 0.85 * sig((l - 601) / 10) + 0.15 * gau(l, 410, 24) },
  { id: 'yellow', ui: '#ffd21f', refl: l => 0.05 + 0.86 * sig((l - 512) / 12.5) },
  { id: 'blue', ui: '#1d5fe0', refl: l => 0.035 + 0.55 * gau(l, 456, 38) + 0.13 * sig((l - 668) / 14) },
  { id: 'white', ui: '#f4f1ea', refl: l => 0.93 - 0.04 * gau(l, 400, 20) },
  { id: 'black', ui: '#1c1b22', refl: () => 0.032 },
];
const KS = PAINTS.map(p => WL.map(l => { const r = p.refl(l); return (1 - r) * (1 - r) / (2 * r); }));
const D65 = [82.75, 93.43, 104.86, 117.81, 115.92, 109.35, 104.79, 104.41, 100.0, 95.79, 90.01, 87.70, 83.70, 80.21, 78.28, 71.61];
/** Each band's weight in linear sRGB, balanced so a perfect white reflector is (1, 1, 1). */
const BAND = (() => {
  const xb = l => 1.056 * lobe(l, 599.8, 37.9, 31.0) + 0.362 * lobe(l, 442.0, 16.0, 26.7) - 0.065 * lobe(l, 501.1, 20.4, 26.2);
  const yb = l => 0.821 * lobe(l, 568.8, 46.9, 40.5) + 0.286 * lobe(l, 530.9, 16.3, 31.1);
  const zb = l => 1.217 * lobe(l, 437.0, 11.8, 36.0) + 0.681 * lobe(l, 459.0, 26.0, 13.8);
  const rgb = WL.map((l, i) => {
    const X = xb(l) * D65[i], Y = yb(l) * D65[i], Z = zb(l) * D65[i];
    return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
  });
  const sum = [0, 0, 0]; rgb.forEach(v => { sum[0] += v[0]; sum[1] += v[1]; sum[2] += v[2]; });
  return rgb.map(v => [v[0] / sum[0], v[1] / sum[1], v[2] / sum[2]]);
})();
/** Flat copies for the renderer, which mixes per pixel (scene.js). */
export const KSF = new Float32Array(5 * NB); KS.forEach((row, p) => row.forEach((v, b) => { KSF[p * NB + b] = v; }));
export const BANDF = new Float32Array(3 * NB); BAND.forEach((v, b) => { BANDF[b * 3] = v[0]; BANDF[b * 3 + 1] = v[1]; BANDF[b * 3 + 2] = v[2]; });

/** Five volumes → linear sRGB. */
export function mix(a) {
  let tot = 0; for (let i = 0; i < 5; i++) tot += a[i];
  if (tot <= 1e-9) return [0.86, 0.86, 0.88];
  const out = [0, 0, 0];
  for (let b = 0; b < NB; b++) {
    let ks = 0; for (let i = 0; i < 5; i++) ks += a[i] * KS[i][b];
    ks /= tot;
    const R = 1 + ks - Math.sqrt(ks * ks + 2 * ks);
    out[0] += R * BAND[b][0]; out[1] += R * BAND[b][1]; out[2] += R * BAND[b][2];
  }
  return out.map(v => Math.min(1, Math.max(0, v)));
}
const enc = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
export const to8 = lin => lin.map(v => Math.round(Math.min(1, Math.max(0, enc(v))) * 255));
export const hex = lin => '#' + to8(lin).map(v => v.toString(16).padStart(2, '0')).join('');
/** Linear → 8-bit sRGB, 4097 steps, for the renderer. */
export const ENC = (() => { const t = new Uint8ClampedArray(4097); for (let i = 0; i <= 4096; i++) t[i] = Math.round(enc(i / 4096) * 255); return t; })();

export function lab([r, g, b]) {
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = t => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const fx = f(X), fy = f(Y), fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
/** Lab → hex, for the compass's wheel. */
export function labHex([L, a, b]) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const fi = t => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const X = fi(fx) * 0.95047, Y = fi(fy), Z = fi(fz) * 1.08883;
  return hex([3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z]);
}

export function de2000([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180, C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2, C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h = (b, a) => { if (b === 0 && a === 0) return 0; const d = Math.atan2(b, a) / rad; return d < 0 ? d + 360 : d; };
  const h1p = h(b1, a1p), h2p = h(b2, a2p), dLp = L2 - L1, dCp = C2p - C1p;
  let dhp = 0; if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp * rad) / 2), Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
  let hm = h1p + h2p;
  if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hm += h1p + h2p < 360 ? 360 : -360; hm /= 2; }
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.20 * Math.cos((4 * hm - 63) * rad);
  const dTh = 30 * Math.exp(-(((hm - 275) / 25) ** 2)), Rc = 2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2), Sc = 1 + 0.045 * Cmp, Sh = 1 + 0.015 * Cmp * T, Rt = -Math.sin(2 * dTh * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

/** ΔE00 → 1..100: 100 only when the eye cannot tell them apart (ΔE ≤ 1); ΔE 5, seen side by side, is 88. */
export function score(dE) {
  if (dE <= 1) return 100;
  return Math.max(1, Math.min(99, Math.round(100 / (1 + Math.pow((dE - 1) / 15, 1.5)))));
}
export const labOf = a => lab(mix(a));
export const scoreOf = (a, tLab) => score(de2000(labOf(a), tLab));

/* ---------------- Randomness and the day ---------------- */
function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) {
  let a = hashStr(String(seed));
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The day on this phone's clock, `2026-12-30`: a new daily colour at midnight. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** The daily colour's number: #1 was 2026-12-30; a phone whose clock is set before it still reads #1. */
export const dayNum = (key = dayKey()) => Math.max(1, Math.round((Date.parse(key + 'T12:00:00Z') - Date.parse('2026-12-30T12:00:00Z')) / 864e5) + 1);
/** The day before `key`, for the streak of days. */
export const dayBefore = key => { const d = new Date(Date.parse(key + 'T12:00:00Z') - 864e5); return d.toISOString().slice(0, 10); };

/* ---------------- Colour families and names ---------------- */
export const hueDeg = ([, a, b]) => { const h = Math.atan2(b, a) * 180 / Math.PI; return h < 0 ? h + 360 : h; };
/** The family a colour belongs to, which names it and gives its square in the shared text. */
export function family([L, a, b]) {
  const C = Math.hypot(a, b), h = hueDeg([L, a, b]);
  if (C < 9) return 'grey';
  if (L < 52 && h > 25 && h < 95 && C < 55) return 'brown';
  if (h < 28 || h >= 345) return L > 68 ? 'pink' : 'red';
  // An orange sits at 50–70° here and a muddy one is a brown; yellow starts at 70° (#f89358, at 55°, was «Limón de neón»)
  if (h > 45 && h < 85 && L < 62 && C < 50) return 'brown';
  if (h < 55 && L < 45 && C < 50) return 'brown';
  if (h < 70) return L > 70 ? 'peach' : 'orange';
  if (h < 100) return 'yellow';
  if (h < 130) return 'lime';
  if (h < 170) return 'green';
  if (h < 215) return 'teal';
  if (h < 296) return 'blue';
  if (h < 330) return 'violet';
  return 'pink';
}
/** A colour's name as indexes into rules.js's lists, so it reads the same idea in every language. */
export function nameKey(labv, rnd) {
  const [L, a, b] = labv, C = Math.hypot(a, b);
  const tone = L > 74 ? 'light' : L < 38 ? 'dark' : C > 52 ? 'vivid' : C < 22 ? 'muted' : 'mid';
  return { fam: family(labv), noun: Math.floor(rnd() * 4), tone, adj: Math.floor(rnd() * 4) };
}

/* ---------------- Targets ---------------- */
/** A target made from a real recipe of the five paints, never one straight from the tube; with `avoid`, the
 * candidate farthest from those colours (so a day's three are not alike). */
export function makeTarget(seed, avoid = []) {
  const rnd = rng(seed);
  let best = null, found = 0;
  for (let tries = 0; tries < 600; tries++) {
    const a = [0, 0, 0, 0, 0];
    const n = rnd() < 0.5 ? 2 : rnd() < 0.35 ? 3 : 1 + Math.floor(rnd() * 2);
    [0, 1, 2].sort(() => rnd() - 0.5).slice(0, n).forEach(i => { a[i] = 0.3 + rnd() * 1.6; });
    a[3] = rnd() < 0.6 ? rnd() * 3 : 0;
    a[4] = rnd() < 0.4 ? rnd() * 0.15 : 0;
    const tot = a.reduce((s, v) => s + v, 0);
    if (tot < 1.4 || tot > 6 || a.filter(v => v / tot >= 0.08).length < 2) continue;
    const l = labOf(a), far = avoid.length ? Math.min(...avoid.map(o => de2000(o, l))) : 99;
    if (!best || far > best.far) best = { amounts: a, lab: l, hex: hex(mix(a)), far };
    if (++found >= (avoid.length ? 40 : 1)) break;
  }
  best.name = nameKey(best.lab, rnd);
  return best;
}
const keyOf = n => `${n.fam}.${n.noun}.${n.tone}.${n.adj}`;
/** `n` targets from one seed, each farther from the others, no two with the same name. */
export function targets(seed, n) {
  const out = [], avoid = [], names = new Set();
  for (let k = 0; k < n; k++) {
    const t = makeTarget(`${seed}:${k}`, avoid);
    for (let i = 1; names.has(keyOf(t.name)) && i < 12; i++) t.name = nameKey(t.lab, rng(`${seed}:${k}:n${i}`));
    names.add(keyOf(t.name)); avoid.push(t.lab); out.push(t);
  }
  return out;
}
/** The three colours of day `key`, the same on every phone. */
export const dailyTargets = (key = dayKey()) => targets(`daily:${key}`, DAILY_COLORS);

/* ---------------- What a mix says ---------------- */
const FRIENDLY = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80];
/** What one paint added would do best: [{ i, drops, de, score }], best first. */
export function bestAdds(a, tLab, allowed = ALL) {
  const res = [];
  for (const i of allowed) {
    let best = null;
    for (const d of FRIENDLY) { const b = a.slice(); b[i] += d * DROP; const e = de2000(labOf(b), tLab); if (!best || e < best.de) best = { i, drops: d, de: e }; }
    best.score = score(best.de); res.push(best);
  }
  return res.sort((x, y) => x.de - y.de);
}
/** Which paint went over: the one whose cut (by a quarter, a half, three quarters or all) helps most. */
export function worstExcess(a, tLab) {
  let best = null;
  for (let i = 0; i < 5; i++) {
    if (a[i] <= 0) continue;
    for (const f of [0.25, 0.5, 0.75, 1]) {
      const b = a.slice(); b[i] *= 1 - f;
      if (b.reduce((s, v) => s + v, 0) <= 0) continue;
      const d = de2000(labOf(b), tLab);
      if (!best || d < best.de) best = { i, f, de: d };
    }
  }
  return best;
}
/** How a mix differs from the target, as tags: lighter or darker (by how much), more or less vivid, which way it leans. */
export function diagnose(you, t) {
  const out = [], dL = you[0] - t[0];
  if (Math.abs(dL) > 2.5) out.push({ k: dL > 0 ? 'light' : 'dark', m: Math.abs(dL) > 12 ? 2 : Math.abs(dL) > 5 ? 1 : 0 });
  const Cy = Math.hypot(you[1], you[2]), Ct = Math.hypot(t[1], t[2]);
  if (Cy - Ct > 5) out.push({ k: 'vivid', m: Cy - Ct > 15 ? 1 : 0 }); else if (Ct - Cy > 5) out.push({ k: 'dull', m: Ct - Cy > 15 ? 1 : 0 });
  const da = you[1] - t[1], db = you[2] - t[2];
  if (Math.hypot(da, db) > 5 && Ct > 8) {
    const ang = hueDeg([0, da, db]);
    out.push({ k: 'lean', lean: ang < 40 || ang >= 330 ? 'red' : ang < 110 ? 'yellow' : ang < 200 ? 'green' : ang < 290 ? 'blue' : 'violet' });
  }
  return out.slice(0, 2);
}
/**
 * The hint, never a recipe: one paint and roughly how much (`mag` 0 a touch … 3 a lot), in words. No drop counts
 * and no promised score, so the player still judges the amount; from 90 up it names no paint.
 * `kind`: perfect · hair · close · add · excess · compass.
 */
export function hint(amounts, tLab, s) {
  if (s === 100) return { kind: 'perfect' };
  if (s >= 97) return { kind: 'hair' };
  if (s >= 90) return { kind: 'close' };
  const tot = amounts.reduce((x, y) => x + y, 0) || 1, top = bestAdds(amounts, tLab)[0];
  const ex = worstExcess(amounts, tLab), exScore = ex ? score(ex.de) : 0;
  const addGain = top ? top.score - s : 0, exGain = exScore - s;
  if (addGain >= 4 && exGain < addGain + 10) {
    const share = (top.drops * DROP) / tot;
    return { kind: 'add', paint: top.i, mag: share < 0.05 ? 0 : share < 0.15 ? 1 : share < 0.4 ? 2 : 3 };
  }
  if (ex && exGain >= 6) return { kind: 'excess', paint: ex.i, mag: ex.f <= 0.25 ? 1 : ex.f <= 0.5 ? 2 : 3 };
  return { kind: 'compass' };
}
/** The verdict's step: 0 keep trying … 5 a perfect match. */
export const tierOf = s => (s === 100 ? 5 : s >= 95 ? 4 : s >= 85 ? 3 : s >= 75 ? 2 : s >= 60 ? 1 : 0);
/** One mix, all it says. */
export function judge(amounts, target) {
  const l = labOf(amounts), de = de2000(l, target.lab), s = score(de);
  return { lab: l, de, s, hex: hex(mix(amounts)), amounts: amounts.slice(), tags: diagnose(l, target.lab), hint: hint(amounts, target.lab, s), tier: tierOf(s) };
}
/** A family's square for the shared text: a day's three colours read without giving them away. */
export const SQUARE = { red: '🟥', pink: '🟪', orange: '🟧', peach: '🟧', yellow: '🟨', lime: '🟩', green: '🟩', teal: '🟦', blue: '🟦', violet: '🟪', brown: '🟫', grey: '⬜' };
/** The day's card in the shared text: each colour's square and score, 🔥 for 95 or more. */
export const card = (rounds, ts) => rounds.map((r, k) => `${SQUARE[family(ts[k].lab)]} ${r.s}${r.s >= 95 ? '🔥' : ''}`).join('  ');
