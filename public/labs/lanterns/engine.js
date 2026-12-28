/**
 * Farolitos: the pure rules, with no DOM (C-2). A chandelier is a tree of beams:
 *   beam { hangs: [{ pos, n, child, items }] }   `pos` is the distance from the pivot (negative: left), `n` its places,
 *   an item is null (an empty place) or { v, fixed, hidden }, and `child` another beam hung under the items.
 * A beam is even when the sum of weight × distance is the same on both sides; a hang weighs all that it carries.
 */

/** The night: its chandeliers, the points it starts with, and what moving a hung lantern and a hint take away. */
/** Which chandeliers a saved night was made with: it goes up when they change, and an older one is not offered. */
export const LEVELS = 3;
export const STAGES = 4, POINTS = 100, MOVE = 5, HINT = 10;
/** The duel: the most any beam bears, lanterns in a hand, and the heaviest one. */
export const DUEL_LIMIT = 5, HAND = 6, DUEL_MAX = 8;
/** The duel's chandelier: four strings, up to DEPTH lanterns each. */
export const STRINGS = 4, DEPTH = 4;

/** A repeatable random (mulberry32). */
export const rngOf = seed => () => {
  seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

/* ---------------- The tree ---------------- */
const h = (pos, n, child = null) => ({ pos, n, child });
const beam = (...hangs) => ({ hangs });
/** Every beam, the lowest first. */
export const beamsOf = (bm, out = []) => { bm.hangs.forEach(x => x.child && beamsOf(x.child, out)); out.push(bm); return out; };
export const hangsOf = root => beamsOf(root).flatMap(x => x.hangs);
export const weight = hg => hg.items.reduce((s, i) => s + (i ? i.v : 0), 0) + (hg.child ? hg.child.hangs.reduce((s, x) => s + weight(x), 0) : 0);
export const torque = bm => bm.hangs.reduce((s, x) => s + x.pos * weight(x), 0);
/** What one side pulls: -1 left, 1 right. */
export const side = (bm, sg) => bm.hangs.reduce((s, x) => s + (Math.sign(x.pos) === sg ? Math.abs(x.pos) * weight(x) : 0), 0);
export const full = bm => bm.hangs.every(x => x.items.every(Boolean) && (!x.child || full(x.child)));
/** Whether something under this string still hides its weight. */
export const veiled = hg => hg.items.some(i => i?.hidden) || (!!hg.child && hg.child.hangs.some(veiled));
export const solved = root => full(root) && beamsOf(root).every(bm => torque(bm) === 0);

/**
 * The ways to hang `values` in the empty places so that every beam is even; the order inside a string is not another
 * way. Stops at `max`. Each one is a Map(hang → its values). `fresh` ignores what the player hung (all but `fixed`);
 * `loose` lets the top beam be uneven.
 */
export function solve(root, values, max = 1, fresh = false, loose = false) {
  const list = [], keep = i => i && (i.fixed || !fresh);
  beamsOf(root).forEach(bm => bm.hangs.forEach((hg, i) => list.push({ hg, bm, last: i === bm.hangs.length - 1, free: hg.items.filter(x => !keep(x)).length })));
  const left = Array(10).fill(0);
  values.forEach(v => left[v]++);
  const w = new Map(), beamW = new Map(), pick = new Map(), out = [];
  const own = new Map(list.map(({ hg }) => [hg, hg.items.reduce((s, i) => s + (keep(i) ? i.v : 0), 0)]));
  const go = k => {
    if (out.length >= max) return;
    if (k === list.length) { out.push(new Map([...pick].map(([hg, vs]) => [hg, [...vs]]))); return; }
    const { hg, bm, last, free } = list[k], got = [];
    const done = () => {
      pick.set(hg, got);
      w.set(hg, got.reduce((s, v) => s + v, own.get(hg)) + (hg.child ? beamW.get(hg.child) : 0));
      if (last) {
        if (!(loose && bm === root) && bm.hangs.reduce((s, x) => s + x.pos * w.get(x), 0) !== 0) return;
        beamW.set(bm, bm.hangs.reduce((s, x) => s + w.get(x), 0));
      }
      go(k + 1);
    };
    const choose = (n, from) => {
      if (!n) return done();
      for (let v = from; v <= 9; v++) if (left[v]) { left[v]--; got.push(v); choose(n - 1, v); got.pop(); left[v]++; }
    };
    choose(free, 1);
  };
  go(0);
  return out;
}

/** How many ways even every low beam and leave the top one uneven: the false leads, which is what makes one hard. */
export const traps = ({ root, values }, max = 99) => solve(root, values, max + 1, false, true).length - 1;

/* ---------------- The night: an easy chandelier, one with beams under beams, the special and the great one ---------------- */
const L = (n, c) => h(-1, n, c), R = (n, c) => h(1, n, c);
// `traps`: the false leads each one has at least, measured by `traps()`. The owner found the night too easy when most
// second chandeliers had none (2026-12-28)
const EASY = { shapes: [() => beam(L(1, beam(L(1), R(1))), R(2))], fixed: 1, traps: 1 };
const NESTED = { shapes: [() => beam(L(1, beam(L(1), R(2))), R(1, beam(L(2), R(1)))), () => beam(L(2, beam(L(1), R(2))), R(1, beam(L(1), R(1))))], fixed: 2, traps: 4 };
/** The last two bring the night's only new idea: one night the distances count, the next some lanterns hide their weight. */
const SPECIALS = {
  distance: [
    { shapes: [() => beam(h(-3, 1), h(-1, 2), h(2, 2)), () => beam(h(-2, 1, beam(L(1), h(2, 1))), h(1, 2), h(3, 1))], fixed: 1, traps: 5 },
    { shapes: [() => beam(h(-2, 2, beam(L(1), h(2, 1))), h(1, 2), h(3, 1)), () => beam(h(-3, 1), h(-1, 2), h(2, 2, beam(h(-2, 1), R(1))))], fixed: 1, traps: 12 },
  ],
  hidden: [
    { shapes: [() => beam(L(2, beam(L(1), R(1))), R(3)), () => beam(L(3), R(2, beam(L(1), R(1))))], fixed: 2, hidden: 2, traps: 3 },
    { shapes: [() => beam(L(2, beam(L(1), R(2))), R(2, beam(L(1), R(1)))), () => beam(L(2, beam(L(1), R(1))), R(2, beam(L(2), R(1))))], fixed: 3, hidden: 3, traps: 4 },
  ],
};
export const specialOf = seed => (seed % 2 ? 'hidden' : 'distance');

/** Hangs a shape at random until it is even, leaves `fixed` lanterns up and takes down the rest: `values`, with one answer. */
function build(shape, fixed, seed0, least, may = () => true) {
  for (let seed = seed0; ; seed++) {
    const r = rngOf(seed), root = shape(), hang = x => { x.items = Array.from({ length: x.n }, () => ({ v: 1 + Math.floor(r() * 9) })); };
    let ok = true;
    for (const bm of beamsOf(root)) {
      let tries = 0;
      do bm.hangs.forEach(hang); while (torque(bm) && ++tries < 400);
      if (torque(bm)) { ok = false; break; }
    }
    if (!ok) continue;
    const places = hangsOf(root).flatMap(x => x.items.map((_, i) => [x, i])), all = places.map(([x, i]) => x.items[i].v);
    if (all.some(v => all.filter(q => q === v).length > 3)) continue;
    for (let i = places.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [places[i], places[j]] = [places[j], places[i]]; }
    const values = [];
    places.forEach(([x, i], k) => { if (k < fixed) x.items[i].fixed = true; else { values.push(x.items[i].v); x.items[i] = null; } });
    // A beam already done at the start is no puzzle, and would show the weights it hides
    if (beamsOf(root).some(full) || !may(root)) continue;
    if (new Set(values).size < 3 || solve(root, values, 2).length !== 1 || traps({ root, values }, least) < least) continue;
    return { root, values: values.sort((a, z) => a - z) };
  }
}

/** Chandelier `i` (0 to 3) of the night `seed`: the same for everyone with that seed. */
export function nightLevel(seed, i) {
  const st = i === 0 ? EASY : i === 1 ? NESTED : SPECIALS[specialOf(seed)][i - 2], r = rngOf(seed * 31 + i * 7717);
  // The first one has a lantern on its low beam, so that one more evens it: the hand that teaches shows just that
  const may = i ? undefined : root => beamsOf(root)[0].hangs.some(x => x.items[0]);
  const m = build(st.shapes[Math.floor(r() * st.shapes.length)], st.fixed, seed * 1009 + i * 50021, st.traps, may);
  hangsOf(m.root).flatMap(x => x.items).filter(Boolean).slice(0, st.hidden || 0).forEach(x => { x.hidden = true; });
  return m;
}
/** What the card of a new idea shows: a beam and the lantern that evens it, hung from its first string. */
export function example(idea) {
  const root = idea === 'distance' ? beam(h(-3, 1), h(1, 1)) : beam(L(1), R(1));
  root.hangs[0].items = [null]; root.hangs[1].items = [idea === 'distance' ? { v: 6, kind: 'fixed' } : { v: 4, kind: 'fixed', hidden: true }];
  return [root, idea === 'distance' ? 2 : 4];
}
/** Today's night: the same for everyone, by the phone's own date. */
export const daySeed = (d = new Date()) => d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();

/** The night in four signs: 🌟 no lantern moved, 🏮 some, 💡 with a hint. */
export const card = stats => stats.slice(0, STAGES).map(s => (s.hints ? '💡' : s.moved ? '🏮' : '🌟')).join('');

/* ---------------- The duel: a chandelier of four strings ---------------- */
export function arena() {
  const root = beam(L(0, beam(L(DEPTH), R(DEPTH))), R(0, beam(L(DEPTH), R(DEPTH))));
  hangsOf(root).forEach(x => { x.items = Array(x.n).fill(null); x.stack = x.n > 0; });
  return root;
}
/** The four strings, left to right. */
export const strings = root => hangsOf(root).filter(x => x.stack);
/** The beam that gave way, if any. */
export const broken = (root, limit) => beamsOf(root).find(bm => Math.abs(torque(bm)) > limit) || null;

/* The duel, seen as { c: the weight of each string, n: its lanterns, hands: [[…], […]], turn } */
const safe = c => Math.abs(c[0] - c[1]) <= DUEL_LIMIT && Math.abs(c[2] - c[3]) <= DUEL_LIMIT && Math.abs(c[0] + c[1] - c[2] - c[3]) <= DUEL_LIMIT;
/** The moves [value, string] that do not bring it down. */
export function duelMoves(s) {
  const out = [];
  for (const v of new Set(s.hands[s.turn])) {
    for (let k = 0; k < STRINGS; k++) if (s.n[k] < DEPTH) { const c = [...s.c]; c[k] += v; if (safe(c)) out.push([v, k]); }
  }
  return out;
}
export function duelPlay(s, [v, k]) {
  const hands = s.hands.map(x => [...x]), c = [...s.c], n = [...s.n];
  hands[s.turn].splice(hands[s.turn].indexOf(v), 1); c[k] += v; n[k]++;
  return { c, n, hands, turn: 1 - s.turn };
}
/** What the position is worth for whoever moves: no safe move is a loss. */
function duelValue(s, depth, a = -1e9, z = 1e9) {
  if (!s.hands[s.turn].length) return 0;
  const ms = duelMoves(s);
  if (!ms.length) return -1000 - depth;
  if (!depth) return ms.length - duelMoves({ ...s, turn: 1 - s.turn }).length;
  let best = -1e9;
  for (const m of ms) { best = Math.max(best, -duelValue(duelPlay(s, m), depth - 1, -z, -a)); a = Math.max(a, best); if (a >= z) break; }
  return best;
}
/** The phone's move: it looks three moves ahead, and one time in seven it plays any safe one, so it can be beaten. */
export function duelBest(s, rnd = Math.random) {
  const ms = duelMoves(s);
  if (!ms.length) return [Math.min(...s.hands[s.turn]), s.n.findIndex(n => n < DEPTH)];
  if (rnd() < 0.15) return ms[Math.floor(rnd() * ms.length)];
  let best = -1e9, pick = ms[0];
  for (const m of ms) { const x = -duelValue(duelPlay(s, m), 2) + rnd() * 0.5; if (x > best) { best = x; pick = m; } }
  return pick;
}
export const duelHand = (rnd = Math.random) => Array.from({ length: HAND }, () => 1 + Math.floor(rnd() * DUEL_MAX)).sort((a, z) => a - z);
