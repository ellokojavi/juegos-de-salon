/**
 * Snake (Culebrita): the pure rules, no DOM (C-2). The board has no walls: every edge leads to the opposite one, so
 * the only thing to crash into is what the snake leaves behind. After a few fruits it sheds: the old skin stays on the
 * board, soft for a moment (a way out), then hard and in flower. Cells the skins close off become garden. A butterfly
 * now and then takes the oldest skin away.
 *
 * `step(state, dir)` returns `{ state, events }` and never changes the state it gets; the luck travels in the state,
 * so a seed and its turns replay the same game. Cells are indexes, row * cols + col.
 */
export const COLS = 15, ROWS = 18;
export const LIVES = 3, START_LEN = 4, GROW = 2;
export const SOFT = 12;                         // steps a fresh skin lets the head through
export const BUG_EVERY = 2, BUG_STAYS = 90, BUG_PACE = 3;   // skins between butterflies, steps it stays, steps per flutter
export const POINTS = { fruit: 10, shed: 50, cell: 5, bug: 30 };
export const DIRS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const NAMES = Object.keys(DIRS);
const BACK = { up: 'down', down: 'up', left: 'right', right: 'left' };

/** Fruits until the next shed: 4 for the first skin, one more for each, up to 8. */
export const needFor = sheds => Math.min(4 + sheds, 8);
/** Milliseconds per step: 175 at first, faster with each skin, never under 105. */
export const stepMs = s => Math.max(105, 175 - 7 * s.sheds);

export function hash(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
/** One draw in [0, 1) from the state's luck, which moves on (mulberry32). */
function draw(s) {
  s.luck = (s.luck + 0x6d2b79f5) >>> 0;
  let t = s.luck;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, list) => list[Math.floor(draw(s) * list.length)];

/** The cell one step away, through the edge if it must. */
export function ahead(s, i, dir) {
  const [dx, dy] = DIRS[dir], c = (i % s.cols + dx + s.cols) % s.cols, r = (Math.floor(i / s.cols) + dy + s.rows) % s.rows;
  return r * s.cols + c;
}
const around = (s, i) => NAMES.map(d => ahead(s, i, d));

/** The cells no head can enter: the hard skins. */
export const walls = s => new Set(s.skins.flatMap(k => (k.soft ? [] : k.cells)));
/** What closes the garden off, soft or hard. */
const allSkins = s => new Set(s.skins.flatMap(k => k.cells));

/** The regions the skins leave, as arrays of cells, the largest first. The snake's own body does not divide them. */
export function regions(s, blocked = walls(s)) {
  const seen = new Set(blocked), out = [];
  for (let i = 0; i < s.cols * s.rows; i++) {
    if (seen.has(i)) continue;
    const region = [i];
    seen.add(i);
    for (let k = 0; k < region.length; k++) for (const n of around(s, region[k])) if (!seen.has(n)) { seen.add(n); region.push(n); }
    out.push(region);
  }
  return out.sort((a, b) => b.length - a.length);
}

/**
 * The cells that would flower if the snake shed right now: what its body, but for the part that goes on, and the skins
 * close off between them. The board shows them as buds, which is how the game teaches to close a corner.
 */
export function buds(s) {
  const all = regions(s, new Set([...allSkins(s), ...s.snake.slice(START_LEN)])), had = new Set(s.garden), head = s.snake[0];
  return all.slice(1).filter(r => !r.includes(head)).flat().filter(i => !had.has(i));
}

/** A free cell for a fruit or the butterfly: where the head can get, off the body, never in a dead end if it can help it. */
function spot(s) {
  const head = s.snake[0], blocked = allSkins(s), body = new Set(s.snake);
  // The head may still be standing on the skin it has just shed
  const open = new Set(blocked); open.delete(head);
  const region = regions(s, open).find(r => r.includes(head)) || [];
  const free = region.filter(i => !body.has(i) && !blocked.has(i) && i !== s.fruit && i !== s.bug?.at);
  const roomy = free.filter(i => around(s, i).filter(n => !blocked.has(n)).length >= 3 && !around(s, head).includes(i));
  const list = roomy.length ? roomy : free;
  return list.length ? pick(s, list) : -1;
}

/** Where a new snake comes in: in the largest region, on the straight with the most room ahead. */
function enter(s) {
  const blocked = allSkins(s), region = regions(s, blocked)[0] || [];
  let best = null;
  for (const at of region) for (const dir of NAMES) {
    let run = 0, i = at;
    while (run < Math.max(s.cols, s.rows)) { i = ahead(s, i, dir); if (blocked.has(i) || i === at) break; run++; }
    // The body lies straight behind the head
    const body = [at];
    while (body.length < START_LEN) body.push(ahead(s, body.at(-1), BACK[dir]));
    if (body.some(b => blocked.has(b)) || new Set(body).size < START_LEN) continue;
    const mid = Math.abs(at % s.cols - s.cols / 2) + Math.abs(Math.floor(at / s.cols) - s.rows / 2);
    const score = Math.min(run, 9) * 10 - mid;
    if (!best || score > best.score) best = { score, body, dir };
  }
  return best;
}

export function newGame(seed = 'snake', { cols = COLS, rows = ROWS } = {}) {
  const s = { seed: String(seed), cols, rows, luck: hash(seed), snake: [], dir: 'right', grow: 0, skins: [], laid: [], garden: [], fruit: -1, bug: null,
    eaten: 0, fruits: 0, sheds: 0, bugs: 0, lives: LIVES, score: 0, steps: 0, ate: 0, over: null };
  const at = Math.floor(rows / 2) * cols + Math.floor(cols / 3);
  s.snake = Array.from({ length: START_LEN }, (_, k) => at - k);
  s.fruit = spot(s);
  return s;
}

const copy = s => ({ ...s, snake: [...s.snake], skins: s.skins.map(k => ({ ...k })), laid: [...(s.laid || [])], garden: [...s.garden], bug: s.bug && { ...s.bug } });
/** The turn as it will be taken: a snake does not turn back on its own neck. */
export const turn = (s, dir) => (DIRS[dir] && dir !== BACK[s.dir] ? dir : s.dir);
/** Whether the head may enter a cell. The tail's own cell is free: it leaves as the head arrives, unless it is growing. */
export function open(s, i) {
  if (walls(s).has(i)) return false;
  const at = s.snake.indexOf(i);
  return at < 0 || (at === s.snake.length - 1 && !s.grow);
}

/** The soft skins age; one that hardens closes the regions behind it, which flower. It waits for a head still on it to leave. */
function harden(s, events) {
  let hard = false;
  for (const k of s.skins) if (k.soft && !(k.soft === 1 && k.cells.includes(s.snake[0])) && --k.soft === 0) { hard = true; events.push({ type: 'harden', id: k.id }); }
  if (!hard) return;
  const had = new Set(s.garden), all = regions(s), head = s.snake[0];
  // The largest region is the world, and nothing flowers around the snake itself
  const cells = all.slice(1).filter(r => !r.includes(head)).flat().filter(i => !had.has(i));
  if (cells.length) {
    s.garden.push(...cells);
    s.score += cells.length * POINTS.cell;
    events.push({ type: 'garden', cells, points: cells.length * POINTS.cell });
  }
  // What was closed in with them is out of reach
  const mine = new Set(all.find(r => r.includes(head)) || []);
  if (!mine.has(s.fruit)) s.fruit = spot(s);
  if (s.bug && !mine.has(s.bug.at)) { s.bug = null; events.push({ type: 'bug-gone' }); }
  if (s.sheds % BUG_EVERY === 0 && !s.bug) {
    const at = spot(s);
    if (at >= 0) { s.bug = { at, left: BUG_STAYS }; events.push({ type: 'bug', at }); }
  }
}

/** The butterfly flutters to a free neighbour every few steps, and leaves after a while. */
function flutter(s, events) {
  if (!s.bug) return;
  if (--s.bug.left <= 0) { s.bug = null; events.push({ type: 'bug-gone' }); return; }
  if (s.bug.left % BUG_PACE) return;
  const no = allSkins(s), body = new Set(s.snake);
  const free = around(s, s.bug.at).filter(i => !no.has(i) && !body.has(i) && i !== s.fruit);
  if (free.length) s.bug.at = pick(s, free);
}

/** One step of the game in the direction `dir` (or straight on). A finished game stays as it is. */
export function step(state, dir = state.dir) {
  if (state.over) return { state, events: [] };
  const s = copy(state), events = [];
  s.steps++;
  s.dir = turn(s, dir);
  const at = ahead(s, s.snake[0], s.dir);
  if (!open(s, at)) return crash(s, at, events);
  s.snake.unshift(at);
  if (s.grow) s.grow--; else s.snake.pop();
  if (at === s.fruit) eat(s, events);
  if (s.bug?.at === at) {
    s.bug = null; s.bugs++; s.score += POINTS.bug;
    const old = s.skins.shift();
    events.push({ type: 'catch', at, skin: old || null, points: POINTS.bug });
  }
  harden(s, events);
  flutter(s, events);
  if (s.fruit < 0) s.fruit = spot(s);
  if (s.fruit < 0) { s.over = 'full'; events.push({ type: 'over', how: 'full' }); }
  return { state: s, events };
}

function eat(s, events) {
  s.ate = s.steps; s.eaten++; s.fruits++; s.grow += GROW; s.score += POINTS.fruit;
  events.push({ type: 'eat', at: s.fruit, points: POINTS.fruit });
  s.fruit = -1;
  if (s.eaten >= needFor(s.sheds) && s.snake.length > START_LEN) {
    const skin = { id: s.sheds, cells: s.snake.slice(START_LEN), soft: SOFT + 1 };   // it ages once this same step
    s.snake = s.snake.slice(0, START_LEN);
    s.skins.push(skin);
    s.laid.push({ id: skin.id, cells: skin.cells });   // every skin of the run, also those a crash or the butterfly take: the final picture
    s.sheds++; s.eaten = 0; s.grow = 0; s.score += POINTS.shed;
    events.push({ type: 'shed', skin, points: POINTS.shed });
  }
  s.fruit = spot(s);
}

function crash(s, at, events) {
  s.lives--;
  // The crash breaks the skin it ran into (or the oldest, when it was its own body): the next life starts with more room
  const hit = s.skins.findIndex(k => !k.soft && k.cells.includes(at)), into = hit < 0 ? 'self' : 'skin';
  const broken = s.lives > 0 ? s.skins.splice(Math.max(0, hit), 1)[0] || null : null;
  events.push({ type: 'crash', at, snake: s.snake, into, skin: broken });
  if (s.lives <= 0) { s.over = 'crash'; events.push({ type: 'over', how: 'crash' }); return { state: s, events }; }
  // A new snake, short again: the fruits towards the next skin are lost. Skins still soft set at once
  for (const k of s.skins) k.soft = 0;
  s.eaten = 0; s.grow = 0;
  const way = enter(s);
  if (!way) { s.over = 'full'; events.push({ type: 'over', how: 'full' }); return { state: s, events }; }
  s.snake = way.body; s.dir = way.dir;
  if (!regions(s).find(r => r.includes(s.snake[0]))?.includes(s.fruit) || s.snake.includes(s.fruit)) { s.fruit = -1; s.fruit = spot(s); }
  if (s.bug && s.snake.includes(s.bug.at)) s.bug = null;
  events.push({ type: 'enter' });
  return { state: s, events };
}

/**
 * The turn a careful player would take: the shortest way to the fruit that does not close the way out, else the
 * side with the most room. It plays the cover's demo and the tests; `daring` skips the look ahead, and so does a snake
 * that has gone round for long with no fruit.
 */
export function autopilot(s, { daring = false } = {}) {
  const head = s.snake[0], solid = walls(s), body = new Set(s.snake.slice(0, -1));
  const free = i => !solid.has(i) && !body.has(i);
  const room = i => { const seen = new Set([i]), q = [i]; for (let k = 0; k < q.length && q.length < 80; k++) for (const n of around(s, q[k])) if (free(n) && !seen.has(n)) { seen.add(n); q.push(n); } return q.length; };
  const ways = NAMES.filter(d => d !== BACK[s.dir] && open(s, ahead(s, head, d)));
  if (!ways.length) return s.dir;
  const from = new Map([[s.fruit, 0]]), q = [s.fruit];
  for (let k = 0; k < q.length; k++) for (const n of around(s, q[k])) if (!from.has(n) && (free(n) || n === head)) { from.set(n, from.get(q[k]) + 1); q.push(n); }
  const rated = ways.map(d => { const i = ahead(s, head, d); return { d, room: room(i), far: from.get(i) ?? 999 }; });
  const need = daring || s.steps - s.ate > 150 ? 1 : Math.min(s.snake.length + 6, 60);
  const safe = rated.filter(w => w.room >= need);
  return (safe.length ? safe.sort((a, b) => a.far - b.far) : rated.sort((a, b) => b.room - a.room))[0].d;
}

/** The share card: a square per skin in its colour, the garden's cells and the butterflies. */
const SQUARES = ['🟥', '🟧', '🟨', '🟩', '🟦', '🟪'];
export function card(s) {
  const skins = Array.from({ length: s.sheds }, (_, k) => SQUARES[k % SQUARES.length]).join('');
  return `🐍${skins || '⬛'}${s.garden.length ? ` 🌸×${s.garden.length}` : ''}${s.bugs ? ` 🦋×${s.bugs}` : ''}`;
}
