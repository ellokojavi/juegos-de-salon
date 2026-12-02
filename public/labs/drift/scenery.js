/**
 * Drift: the settings and their scenery. What the scenes draw around the road, behind its barriers,
 * and nothing the engine reads.
 *
 * A setting is a palette and the props that grow in it. Three, as the plan asks:
 *
 *   meadow  a green meadow by day
 *   forest  a burnt forest at sunset: dead trees, stumps, long warm shadows
 *   plain   a plain at dusk: bushes, hay bales, rocks, a blue tint
 *
 * (docs/rally/v2/look.md §4 replaces them in phase V4: a desert, lakes, a city.)
 *
 * The props come from a seeded generator fed by the stage's id and the setting, so everyone sees the
 * same trees on the same stage (the scene's own random, never the engine's: it decides nothing a
 * time depends on). They stand behind the barrier, and are stored in a coarse grid so the scene
 * draws only the cells in view.
 *
 * And the people (the owner, 2026-11-27: «agregar gente y gradas»): a crowd on the outside of the
 * bends, behind the barrier, grandstands round the line and halfway, the pits and a flag marshal.
 * The same for every setting.
 */
import { openPits, TUNING } from './engine.js';

/** Every colour of a setting, declared once (DESIGN.md §4: what is drawn inside the canvas is the game's). */
/** The drift's levels' colours, for both scenes (none yet, 1, 2, 3): its sparks and its turbo's flame, as the HUD's gauge (style.css: cyan, orange, purple). */
export const DRIFT_COLOURS = ['#fff4d6', '#2ee6d6', '#ff7a1a', '#8a4dff'];

export const SETTINGS = {
  meadow: {
    ground: '#3f6b34', patches: ['rgba(90, 140, 70, 0.16)', 'rgba(40, 80, 35, 0.18)', 'rgba(140, 150, 80, 0.14)'],
    shoulder: '#7f7d72', road: '#57575c', ruts: null, lines: 'rgba(250, 250, 245, 0.85)', centre: 'rgba(255, 214, 90, 0.9)',
    shadow: 'rgba(10, 30, 10, 0.35)', sun: [0.55, -0.45],
    trees: [['#2e5a26', '#3f7532', '#5a9444'], ['#28502a', '#356b38', '#4f8a4d'], ['#3a5e22', '#4e7a2c', '#6c9a3c']],
    bush: ['#4d7d36', '#66984a'], rock: ['#8f8b80', '#b3afa4'], hay: null, dead: null,
    props: { tree: 0.55, bush: 0.3, rock: 0.15 }, density: 1,
    dust: [205, 185, 140], tint: null, tyre: 'rgba(70, 52, 32, A)',
  },
  forest: {
    ground: '#3a2c21', patches: ['rgba(20, 14, 10, 0.25)', 'rgba(120, 110, 100, 0.14)', 'rgba(90, 60, 35, 0.2)'],
    shoulder: '#655d53', road: '#4b4643', ruts: null, lines: 'rgba(245, 235, 220, 0.8)', centre: 'rgba(255, 200, 80, 0.85)',
    shadow: 'rgba(20, 8, 0, 0.45)', sun: [1.5, -0.35],
    trees: null, bush: ['#4a3b22', '#6a5530'], rock: ['#6f665c', '#968a7a'], hay: null,
    dead: { trunk: '#1d1712', branch: '#2b221b', ember: '#c8642a' },
    props: { dead: 0.6, stump: 0.2, rock: 0.2 }, density: 1.2,
    dust: [190, 150, 110], tint: 'rgba(255, 120, 40, 0.13)', tyre: 'rgba(30, 20, 12, A)',
  },
  plain: {
    ground: '#556238', patches: ['rgba(120, 120, 60, 0.16)', 'rgba(50, 65, 35, 0.18)', 'rgba(150, 140, 90, 0.14)'],
    shoulder: '#77705c', road: '#4a4a50', ruts: null, lines: 'rgba(245, 245, 240, 0.8)', centre: 'rgba(255, 214, 90, 0.85)',
    shadow: 'rgba(10, 10, 30, 0.4)', sun: [-1.1, -0.7],
    trees: null, bush: ['#566b32', '#73884a'], rock: ['#8a857a', '#aaa596'], hay: ['#c9a54a', '#a7843a'], dead: null,
    props: { bush: 0.5, hay: 0.25, rock: 0.25 }, density: 0.75,
    dust: [150, 150, 150], tint: 'rgba(40, 40, 120, 0.22)', tyre: 'rgba(20, 20, 24, A)',
  },
};
export const SETTING_NAMES = Object.keys(SETTINGS);

/** The crowd's colours, the same in every setting: shirts, skin, hair, caps, flags, the grandstands. */
/**
 * A fan's pose at rest, by its variant (0…31): 0 arms down, 1 both up, 2 a flag, 3 a photographer (a
 * camera or a phone up to the face: cheer.js fires its flash), 4 hands on hips. One fan in four takes
 * photos (the owner, 2026-12-01: «público que saca fotos en las esquinas … con flashes, combinándolos
 * con los que lanzan serpentina»); the rest cheer and throw.
 */
export const fanPose = v => [0, 1, 2, 3, 4, 3, 1, 2][(v >> 2) & 7];
export const PHOTO = 3;
export const CROWD = {
  shirts: ['#ff2e88', '#ffd23f', '#3ad1ff', '#ffffff', '#ff7a1a', '#7ee06a', '#b38cff', '#e8443a'],
  skin: ['#f1c9a5', '#d9a47a', '#a8724c', '#6e4a32'],
  hair: ['#2a1e16', '#5a3a22', '#c8a060', '#1a1a1a', '#8a8a8a'], caps: ['#e8443a', '#ffffff', '#1c1c22', '#3ad1ff', '#ffd23f'],
  flags: ['#ff2e88', '#ffd23f', '#3ad1ff', '#7ee06a'],
  tape: 'rgba(255, 60, 60, 0.9)',
  stand: '#5b6270', step: '#7a8291', roof: '#c8323c', rail: '#e8e8ea',
};

/** The pits' look: the team's suits and helmets, the hangar, its banner, the tyres, the tool chests. */
export const PIT = {
  overalls: '#ff2e88', legs: '#2a2a33', cap: '#ffd23f', board: '#ffd23f', gloves: '#1c1c22', helmet: '#ff2e88', visor: '#15202e', band: '#ffffff',
  wall: '#d9dce2', wallDark: '#9aa0aa', roof: '#5b6270', floor: '#8d929b', apron: '#a9adb4', line: '#ffd23f',
  banner: '#ff2e88', bannerText: '#ffffff', tyre: '#1c1c22', chest: '#c8323c', chestTop: '#e04a52',
  marshal: '#ff8a1e', marshalLegs: '#2a2f45', fanLegs: '#f2f2f4', fanHair: ['#f6dc86', '#16141a'], platform: '#7a8291', flagDark: '#15151a', flagLight: '#f4f4f0',
};

/** A bend tighter than this (m of radius) gets a crowd on its outside. */
const CROWD_RADIUS = 80;

/** The scene's own seeded random (mulberry32). */
export function seeded(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The size of a grid cell, m. */
export const CELL = 40;
const key = (x, y) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;

/** How far a point is from the road's edge, m (negative on the road), from a grid of the centreline's points. */
function edgeDistance(track) {
  const grid = new Map();
  for (const p of track.pts) {
    const k = key(p.x, p.y);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(p);
  }
  return (x, y) => {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    let best = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const p of grid.get(`${cx + i},${cy + j}`) || []) {
        const d = Math.hypot(p.x - x, p.y - y) - p.w / 2;
        if (d < best) best = d;
      }
    }
    return best;
  };
}

/** The props' size range, m (radius). */
const SIZE = { tree: [2.2, 4.2], dead: [1.6, 3], bush: [0.9, 1.8], rock: [0.6, 1.4], hay: [0.9, 1.1], stump: [0.5, 0.8] };

/**
 * Where the people stand on `track`: `{ stands, crowd, clear, pit, marshal }`. `stands` are the
 * grandstands (`{ x, y, h, side, len, dep, v }`, a rectangle along the road, on the road's left (side 1)
 * or right), `crowd` the fans, as props; `clear` the circles no tree may
 * grow in; on a circuit, `pit` the pits' hangar past the line (`{ x, y, h, side, len, dep, s, crew, fans, stop }`,
 * null if no room) and `marshal` the flag marshal by the line (`{ x, y, h, side }`). From its own seed,
 * so the trees stay put.
 */
export function people(track, edge = edgeDistance(track)) {
  const rnd = seeded(`${track.id}:crowd`);
  const P = track.pts, stands = [], crowd = [], clear = [];
  const at = (p, side, d, along = 0) => ({ x: p.x - Math.sin(p.h) * side * d + Math.cos(p.h) * along, y: p.y + Math.cos(p.h) * side * d + Math.sin(p.h) * along });
  // The grandstands: by the start line and by the finish, on the side with room for them
  const LEN = 22, DEP = 7;
  const near = s0 => { const s = track.loop ? ((s0 % track.length) + track.length) % track.length : s0; return P.reduce((a, q) => (Math.abs(q.s - s) < Math.abs(a.s - s) ? q : a), P[0]); };
  const box = (c, h, len, dep) => [c, ...[-1, 1].flatMap(a => [-1, 1].map(b => ({ x: c.x + Math.cos(h) * a * len / 2 - Math.sin(h) * b * dep / 2, y: c.y + Math.sin(h) * a * len / 2 + Math.cos(h) * b * dep / 2 })))];
  const free = (c, r) => stands.every(st => Math.hypot(st.x - c.x, st.y - c.y) > r + st.len / 2 + 2);
  const stand = (p, side) => {
    const c = at(p, side, p.w / 2 + 6 + DEP / 2);
    if (!box(c, p.h, LEN, DEP).every(q => edge(q.x, q.y) > 4) || !free(c, LEN / 2)) return false;
    stands.push({ x: c.x, y: c.y, h: p.h, side, len: LEN, dep: DEP, v: stands.length });
    clear.push({ x: c.x, y: c.y, r: LEN / 2 + 4 });
    return true;
  };
  // A point-to-point stage: one by the start and one by the finish
  if (!track.loop) for (const s0 of [24, track.gates[track.gates.length - 1].s - 4]) { const p = near(s0); stand(p, 1) || stand(p, -1); }
  // A circuit (the finish is the start line): grandstands round the line, before it and after it, on
  // both sides where there is room (the owner, 2026-11-28: «más bandejas de galería … alrededor de la
  // línea de meta, tanto antes como después de ella»), and one halfway round
  else {
    for (const s0 of [-54, -27, 24, 51]) for (const side of [1, -1]) stand(near(s0), side);
    const p = near(track.length / 2); stand(p, 1) || stand(p, -1);
  }
  // A circuit's pits (the owner, 2026-11-28: «que el auto pare junto a un grupo de gente técnica, como
  // un hangar de pits al lado de la pista»): a hangar past the line, on the side with room, its open
  // front toward the road behind an apron where the crew waits; the car stops on the road beside it
  // (finale.js). And by the line, a marshal on a stand who waves the chequered flag.
  let pit = null, marshal = null;
  if (track.loop) {
    const HL = 18, HD = 10, APRON = 5;
    for (const s0 of [125, 150, 100, 180]) {
      const p = near(s0);
      for (const side of [-1, 1]) {
        const c = at(p, side, p.w / 2 + APRON + HD / 2);
        if (pit || !box(c, p.h, HL, HD).every(q => edge(q.x, q.y) > APRON - 0.5) || !free(c, HL / 2)) continue;
        // The barrier opens along the hangar's front (engine.js openPits): the car drives off the road
        // onto the apron and stops in its box, in front of the crew waiting at the garage's mouth
        const crew = [-4.8, -2.4, 0, 2.4, 4.8].map((a, n) => ({ ...at(p, side, p.w / 2 + APRON + 0.6 + (n % 2) * 0.8, a), v: n }));
        // Behind the crew, between them, the two who cheer the driver (props3d.js pitFanMesh)
        const fans = [-1.3, 1.3].map((a, n) => ({ ...at(p, side, p.w / 2 + APRON + 3, a), v: n }));
        const stop = at(p, side, p.w / 2 + APRON - 2.5);
        pit = { x: c.x, y: c.y, h: p.h, side, len: HL, dep: HD, apron: APRON, s: p.s, w: p.w, crew, fans, stop: { ...stop, h: p.h }, off: p.w / 2 + APRON - 2.5 };
        clear.push({ x: c.x, y: c.y, r: HL / 2 + 3 });
      }
      if (pit) break;
    }
    openPits(track, pit && { s: pit.s, side: pit.side, len: HL + 2, taper: 12, out: APRON - TUNING.kerb });
    // On the approach, where the driver sees him coming
    const p = near(-14);
    for (const side of [1, -1]) {
      const q = at(p, side, p.w / 2 + 2.6);
      if (marshal || edge(q.x, q.y) < 1.5 || !free(q, 1)) continue;
      // Facing the cars as they come, half toward the road: the flag reads from the driver's seat
      marshal = { x: q.x, y: q.y, h: p.h - side * Math.PI * 0.75, side };
      clear.push({ x: q.x, y: q.y, r: 2 });
    }
  }
  // No crowd crowding the pits: the crew has them to itself
  const byPit = q => pit && Math.hypot(q.x - pit.x, q.y - pit.y) < pit.len / 2 + 12;
  // The crowds: at the middle of every tight bend, on its outside, where a car that goes wide would go
  for (let i = 0; i < P.length; i++) {
    if (Math.abs(P[i].k) < 1 / CROWD_RADIUS) continue;
    let j = i;
    while (j + 1 < P.length && Math.sign(P[j + 1].k) === Math.sign(P[i].k) && Math.abs(P[j + 1].k) >= 1 / CROWD_RADIUS) j++;
    const p = P[(i + j) >> 1], side = -Math.sign(p.k);
    i = j;
    if (p.s < 60) continue;
    // The people, behind the barrier (the row of bales left with v2: the barrier is there)
    const n = 16 + Math.floor(rnd() * 9);
    for (let f = 0; f < n; f++) {
      const q = at(p, side, p.w / 2 + 6.5 + rnd() * 3.5, (rnd() - 0.5) * 15);
      if (edge(q.x, q.y) > 4.5 && !byPit(q)) crowd.push({ kind: 'fan', x: q.x, y: q.y, r: 0.5, v: Math.floor(rnd() * 32), ph: rnd() * Math.PI * 2 });
    }
    const c = at(p, side, p.w / 2 + 8);
    clear.push({ x: c.x, y: c.y, r: 12 });
  }
  return { stands, crowd, clear, pit, marshal };
}

/**
 * The scenery of `track` in `setting`: `{ patches, cells }`, the ground's patches and the props by
 * grid cell, each `{ kind, x, y, r, v }` (`v` picks a colour variant).
 */
export function scenery(track, setting) {
  const S = SETTINGS[setting] || SETTINGS.meadow;
  const rnd = seeded(`${track.id}:${setting}`);
  const edge = edgeDistance(track);
  const kinds = Object.entries(S.props);
  const pick = () => { let u = rnd(); for (const [k, p] of kinds) { if ((u -= p) <= 0) return k; } return kinds[0][0]; };
  const cells = new Map(), patches = new Map();
  const put = (map, item) => { const k = key(item.x, item.y); if (!map.has(k)) map.set(k, []); map.get(k).push(item); };
  const { stands, crowd, clear, pit, marshal } = people(track, edge);
  for (const it of crowd) put(cells, it);
  const free = (x, y, r) => clear.every(c => Math.hypot(c.x - x, c.y - y) > c.r + r);
  const P = track.pts;
  for (let i = 0; i < P.length; i += 2) {
    const p = P[i], nx = -Math.sin(p.h), ny = Math.cos(p.h);
    for (const side of [-1, 1]) {
      // Props: up to two every 4 m on each side, most of them near the road where the player sees them
      for (let tries = 0; tries < 2; tries++) {
        if (rnd() >= 0.8 * S.density) continue;
        const kind = pick();
        const r = SIZE[kind][0] + rnd() * (SIZE[kind][1] - SIZE[kind][0]);
        const d = p.w / 2 + 4.5 + r + Math.pow(rnd(), 2) * 50;
        const along = (rnd() - 0.5) * 4;
        const x = p.x + nx * side * d + Math.cos(p.h) * along, y = p.y + ny * side * d + Math.sin(p.h) * along;
        // Behind the barrier everywhere (it stands 1.5 m from the road's edge), also where another bend passes near
        if (edge(x, y) > r + 4 && free(x, y, r)) put(cells, { kind, x, y, r, v: Math.floor(rnd() * 3) });
      }
      // The ground's patches: under everything, the road paints over them
      if (rnd() < 0.5) {
        const d = p.w / 2 + rnd() * 60;
        put(patches, { x: p.x + nx * side * d, y: p.y + ny * side * d, r: 2 + rnd() * 4, v: Math.floor(rnd() * 3) });
      }
    }
  }
  return { patches, cells, stands, pit, marshal };
}

/** The items of `map` in the cells within `reach` of (cx, cy), into `out`. */
export function near(map, cx, cy, reach, out = []) {
  out.length = 0;
  const x0 = Math.floor((cx - reach) / CELL), x1 = Math.floor((cx + reach) / CELL);
  const y0 = Math.floor((cy - reach) / CELL), y1 = Math.floor((cy + reach) / CELL);
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
    const items = map.get(`${i},${j}`);
    if (items) for (const it of items) out.push(it);
  }
  return out;
}

/** The setting a stage is drawn in, its weather: always the stage's own (the lab panel's pick is gone, 2026-11-29). */
export const settingOf = track => (SETTINGS[track.setting] ? track.setting : 'meadow');
