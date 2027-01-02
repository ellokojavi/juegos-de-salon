/**
 * Faroles: the pure rules, with no DOM (C-2). A chandelier is a tree of beams:
 *   beam { hangs: [{ pos, n, child, items }] }   `pos` is the distance from the pivot (negative: left), `n` its places,
 *   an item is null (an empty place) or { v, fixed, hidden }, and `child` another beam hung under the items.
 * A beam is even when the sum of weight × distance is the same on both sides; a hang weighs all that it carries.
 */

/** Which chandeliers a saved night was made with: it goes up when they change, and an older one is not offered. */
export const LEVELS = 5;
/** The night: four minutes for eight chandeliers; a hint takes seconds away. */
export const STAGES = 8, NIGHT_S = 240, HINT_S = 15;
/** What each one gives, more than the one before: 100 in all, the most a night can be. */
export const WORTH = [8, 10, 11, 12, 13, 14, 15, 17];
/** What the one left halfway gives when time is up: up to half of it, by its even beams, so that being about to finish counts. */
export const partial = (root, i) => { const all = beamsOf(root); return Math.floor(WORTH[i] / 2 * all.filter(bm => torque(bm) === 0 && bm.hangs.every(x => weight(x) > 0)).length / all.length); };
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

/* ---------------- The night: eight chandeliers, and six ways to play them ---------------- */
const L = (n, c) => h(-1, n, c), R = (n, c) => h(1, n, c);
/**
 * Each chandelier: its shapes, the lanterns already up (`fixed`) and the false leads it has at least (`traps`). What makes
 * it another game: `far`, the distances count; `spare`, one lantern to hang belongs nowhere; `hidden`, so many hide their
 * weight; `mixed`, all are up and in the wrong places; `silent`, the beams do not say what each side weighs. The first two
 * are for anybody; from the third on they are for whoever solved the eight before with a minute left (the owner, 2026-12-28).
 */
export const NIGHT = [
  { id: 'easy', shapes: [() => beam(L(1, beam(L(1), R(1))), R(2))], fixed: 1, traps: 1 },
  { id: 'nested', shapes: [() => beam(L(1, beam(L(1), R(2))), R(1, beam(L(1), R(1)))), () => beam(L(1, beam(L(1), R(1))), R(1, beam(L(2), R(1))))], fixed: 2, traps: 2 },
  { id: 'far', far: true, shapes: [() => beam(h(-2, 1, beam(L(1), h(2, 1))), h(1, 2), h(3, 1)), () => beam(h(-3, 1), h(-1, 2), h(2, 1, beam(h(-2, 1), R(1))))], fixed: 1, traps: 6 },
  { id: 'spare', spare: true, shapes: [() => beam(L(1, beam(L(1), R(2))), R(1, beam(L(1), R(1)))), () => beam(L(1, beam(L(1), R(1))), R(1, beam(L(2), R(1))))], fixed: 1, traps: 12 },
  { id: 'secret', hidden: 3, shapes: [() => beam(L(2, beam(L(1), R(2))), R(4)), () => beam(L(4), R(2, beam(L(2), R(1))))], fixed: 3, traps: 9 },
  { id: 'mixed', mixed: true, far: true, shapes: [() => beam(h(-2, 1, beam(L(1), h(2, 1))), h(1, 2), h(3, 1)), () => beam(h(-3, 1), h(-1, 2), h(2, 1, beam(h(-2, 1), R(1))))], fixed: 0, traps: 6 },
  { id: 'silent', silent: true, spare: true, shapes: [() => beam(L(2, beam(L(1), R(2))), R(1, beam(L(1), R(1)))), () => beam(L(1, beam(L(1), R(1))), R(2, beam(L(2), R(1))))], fixed: 2, traps: 14 },
  { id: 'great', far: true, silent: true, spare: true, shapes: [() => beam(h(-2, 2, beam(L(1), h(2, 2))), h(1, 1), h(3, 1)), () => beam(h(-3, 1), h(-1, 1), h(2, 2, beam(h(-2, 2), R(1))))], fixed: 1, traps: 20 },
];

/** Hangs a shape at random until it is even, leaves some lanterns up and takes down the rest: `values`, with one answer. */
function build(st, shape, seed0) {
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
    shuffle(places, r);
    const values = [];
    places.forEach(([x, i], k) => { if (k < st.fixed) x.items[i].fixed = true; else { values.push(x.items[i].v); x.items[i] = null; } });
    // A beam already done at the start is no puzzle, and would show the weights it hides
    if (beamsOf(root).some(full)) continue;
    // The first one has a lantern on its low beam, so that one more evens it: the hand that teaches shows just that
    if (st.id === 'easy' && !beamsOf(root)[0].hangs.some(x => x.items[0])) continue;
    if (st.spare) values.push(1 + Math.floor(r() * 9));
    if (new Set(values).size < 3 || solve(root, values, 2).length !== 1 || traps({ root, values }, st.traps) < st.traps) continue;
    return { root, values: values.sort((a, z) => a - z), r };
  }
}
function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Chandelier `i` (0 to 7) of the night `seed`, the same for everyone with that seed: `start`, where each value hangs at first (mixed). */
export function nightLevel(seed, i) {
  const st = NIGHT[i], pick = rngOf(seed * 31 + i * 7717);
  const { root, values, r } = build(st, st.shapes[Math.floor(pick() * st.shapes.length)], seed * 1009 + i * 50021);
  hangsOf(root).flatMap(x => x.items).filter(Boolean).slice(0, st.hidden || 0).forEach(x => { x.hidden = true; });
  let start = null;
  if (st.mixed) {
    const places = hangsOf(root).flatMap((x, k) => x.items.map((t, n) => (t ? null : [k, n])).filter(Boolean)), hangs = hangsOf(root);
    // In the wrong places: no beam is even at first
    for (;;) {
      start = shuffle([...places], r);
      start.forEach(([k, n], q) => { hangs[k].items[n] = { v: values[q] }; });
      const wrong = beamsOf(root).every(bm => torque(bm) !== 0);
      start.forEach(([k, n]) => { hangs[k].items[n] = null; });
      if (wrong) break;
    }
  }
  return { root, values, start };
}
/** What the card of a new way shows: a beam, the lanterns to hang and the move that evens it, `[value, string, place]`. */
export function example(id) {
  const fix = (v, more) => ({ v, kind: 'fixed', ...more });
  const [root, items, tray, move] = {
    far: [beam(h(-3, 1), h(1, 1)), [[null], [fix(6)]], [2], [2, 0, 0]],
    spare: [beam(L(1), R(1)), [[null], [fix(5)]], [3, 5], [5, 0, 0]],
    secret: [beam(L(1), R(1)), [[null], [fix(4, { hidden: true })]], [4], [4, 0, 0]],
    silent: [beam(L(2), R(1)), [[null, fix(2)], [fix(5)]], [3], [3, 0, 0]],
    mixed: [beam(L(2), R(1)), [[null, fix(2)], [null]], [6, 4], [4, 0, 0]],
  }[id];
  root.hangs.forEach((x, k) => { x.items = items[k]; });
  return { root, tray, move };
}
/** Today's night: the same for everyone, by the phone's own date. */
export const daySeed = (d = new Date()) => d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();

/** The night in eight signs: 🏮 solved, 💡 solved with a hint, ⚫ not reached. */
export const card = stats => Array.from({ length: STAGES }, (_, i) => (!stats[i]?.done ? '⚫' : stats[i].hints ? '💡' : '🏮')).join('');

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
