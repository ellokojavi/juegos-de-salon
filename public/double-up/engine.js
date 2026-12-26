/**
 * Double Up: the rules as a pure state machine (C-2): no DOM, no global state, testable in node.
 * Inspired by 2048, by Gabriele Cirulli (https://play2048.co/): a 4×4 board; a swipe slides every tile that
 * way, two equal tiles that meet become one with their sum (each tile merges once per swipe), and every swipe
 * that changes the board adds a 2 (or, one time in ten, a 4) in an empty cell. The game ends when the board is
 * full and no swipe merges anything. The score adds every merged tile's value.
 *
 * Ours (2026-12-22): a game starts with 60 moves, and the first time it makes a 64, 128, 256, 512 and 1024 it is
 * given more (GRANTS); what was left is kept. It ends when the moves run out or the board is stuck.
 *
 * The luck is a seed: the same seed gives the same first tiles and the same draws, so today's board is the same
 * for everyone. The generator's state lives in the game, so a resumed game draws what it would have drawn.
 */

export const SIZE = 4;
export const GOAL = 2048;
export const FOUR_ODDS = 0.1;   // a new tile is a 4 one time in ten
export const DIRS = ['left', 'right', 'up', 'down'];
/** The moves a game starts with, and those each checkpoint gives the first time the game makes that tile. Tuned by
 *  simulating four kinds of player (docs/games/double-up.md «Checkpoints»): change them only after running
 *  tools/generators/double-up-grants.mjs. */
export const START = 60;
export const GRANTS = { 64: 40, 128: 80, 256: 130, 512: 240, 1024: 460 };
const CHECKPOINTS = Object.keys(GRANTS).map(Number);

/** A string seed → a 32-bit number (FNV-1a). */
export function hash(seed) {
  let h = 0x811c9dc5;
  for (const ch of String(seed)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

/** One draw of mulberry32 (rng.js) from the game's own state: [a number in [0, 1), the next state]. */
function draw(a) {
  const next = (a + 0x6D2B79F5) >>> 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

const empties = cells => cells.flatMap((t, i) => (t ? [] : [i]));

/** Adds a 2 or a 4 in an empty cell, drawn from the game's luck. Changes `s`; returns the new tile and its cell. */
function spawn(s) {
  const free = empties(s.cells);
  if (!free.length) return null;
  let r;
  [r, s.luck] = draw(s.luck);
  const at = free[Math.floor(r * free.length)];
  [r, s.luck] = draw(s.luck);
  const tile = { id: s.nextId++, v: r < FOUR_ODDS ? 4 : 2 };
  s.cells[at] = tile;
  return { id: tile.id, v: tile.v, at };
}

/** A new game: the empty board and its first two tiles. `limit` is its moves, which the checkpoints raise (0: no limit, only
 *  when it is stuck). */
export function newGame(seed, limit = START) {
  const s = { seed: String(seed), cells: Array(SIZE * SIZE).fill(null), luck: hash(seed), nextId: 1, score: 0, moves: 0, top: 0, reached: false, over: false, limit };
  spawn(s); spawn(s);
  s.top = maxTile(s);
  return s;
}

/** The cells of each line in the order tiles slide toward: for 'left', each row from its left end. */
export function lines(dir) {
  const out = [];
  for (let k = 0; k < SIZE; k++) {
    const line = [];
    for (let j = 0; j < SIZE; j++) {
      if (dir === 'left') line.push(k * SIZE + j);
      else if (dir === 'right') line.push(k * SIZE + (SIZE - 1 - j));
      else if (dir === 'up') line.push(j * SIZE + k);
      else line.push((SIZE - 1 - j) * SIZE + k);
    }
    out.push(line);
  }
  return out;
}

export const maxTile = s => s.cells.reduce((m, t) => Math.max(m, t ? t.v : 0), 0);

/** Whether a swipe would change the board: an empty cell, or two equal tiles side by side. */
export function canMove(s) {
  if (s.cells.some(t => !t)) return true;
  for (let i = 0; i < s.cells.length; i++) {
    const r = Math.floor(i / SIZE), c = i % SIZE, v = s.cells[i].v;
    if (c < SIZE - 1 && s.cells[i + 1].v === v) return true;
    if (r < SIZE - 1 && s.cells[i + SIZE].v === v) return true;
  }
  return false;
}

/**
 * A swipe. Returns { state, moved, slides, merges, spawned, gained, granted }: `slides` are the tiles that only move
 * ({ id, to }), `merges` the new tiles ({ id, v, at, from: [idA, idB] }, both sliding to `at`), `spawned` the
 * new 2 or 4, `granted` the moves a checkpoint gave. A swipe that changes nothing returns the same state and moved: false (no tile is added).
 */
export function move(state, dir) {
  if (state.over || !DIRS.includes(dir)) return { state, moved: false, slides: [], merges: [], spawned: null, gained: 0, granted: 0 };
  const s = { ...state, cells: state.cells.slice() };
  const slides = [], merges = [];
  let gained = 0, moved = false;
  for (const line of lines(dir)) {
    const tiles = line.map(i => state.cells[i]).filter(Boolean);
    const out = [];
    for (let k = 0; k < tiles.length; k++) {
      const a = tiles[k], b = tiles[k + 1];
      if (b && a.v === b.v) {
        const v = a.v * 2;
        out.push({ id: s.nextId++, v, from: [a.id, b.id] });
        gained += v;
        k++;
      } else out.push(a);
    }
    line.forEach((cell, j) => {
      const t = out[j] || null;
      if (!t) { s.cells[cell] = null; return; }
      if (t.from) { merges.push({ id: t.id, v: t.v, at: cell, from: t.from }); s.cells[cell] = { id: t.id, v: t.v }; moved = true; return; }
      if (state.cells[cell]?.id !== t.id) { slides.push({ id: t.id, to: cell }); moved = true; }
      s.cells[cell] = t;
    });
  }
  if (!moved) return { state, moved: false, slides: [], merges: [], spawned: null, gained: 0, granted: 0 };
  s.score += gained;
  s.moves += 1;
  const spawned = spawn(s);
  s.top = maxTile(s);
  if (s.top >= GOAL) s.reached = true;
  // The checkpoints passed for the first time give their moves before the end is judged: a 64 on the last move goes on
  const granted = s.limit > 0 ? CHECKPOINTS.filter(v => v > state.top && v <= s.top).reduce((n, v) => n + GRANTS[v], 0) : 0;
  if (granted) s.limit += granted;
  s.over = !canMove(s) || (s.limit > 0 && s.moves >= s.limit);
  return { state: s, moved: true, slides, merges, spawned, gained, granted };
}

/** The finished board as a share card: one line per row, a square per tile coloured by its size. */
export function card(s) {
  const sq = v => (!v ? '⬛' : v < 8 ? '🟦' : v < 32 ? '🟩' : v < 128 ? '🟨' : v < 512 ? '🟧' : v < GOAL ? '🟥' : '🟪');
  const rows = [];
  for (let r = 0; r < SIZE; r++) rows.push(s.cells.slice(r * SIZE, (r + 1) * SIZE).map(t => sq(t?.v)).join(''));
  return rows.join('\n');
}

export const isOver = s => s.over;
/** Moves left in a game with a limit (Infinity without one). */
export const movesLeft = s => (s.limit > 0 ? Math.max(0, s.limit - s.moves) : Infinity);
/** The next tile that gives moves, or null once 1024 is made. */
export const nextCheckpoint = s => CHECKPOINTS.find(v => v > s.top) || null;
/** The checkpoints for the share card: those made and the first one missed («64 ✅ 128 ✅ 256 ❌»). */
export const checkpoints = s => CHECKPOINTS.slice(0, CHECKPOINTS.filter(v => v <= s.top).length + 1).map(v => `${v} ${v <= s.top ? '✅' : '❌'}`).join(' ');
/** Why a finished game ended: its moves ran out, or the board is stuck. */
export const endedBy = s => (s.limit > 0 && s.moves >= s.limit ? 'limit' : 'stuck');
