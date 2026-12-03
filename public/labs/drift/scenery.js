/**
 * Drift: the settings and their scenery. What the scenes draw around the road, behind its barriers,
 * and nothing the engine reads.
 *
 * A setting is a palette and the props that grow in it. Three, as the plan asks:
 *
 *   meadow  a green meadow by day, a dirt road through it
 *   forest  a burnt forest at sunset: dead trees, stumps, long warm shadows, a dirt road
 *   plain   a plain at dusk: bushes, hay bales, rocks, lone trees, a blue tint; the one paved road
 *
 * The road's `surface` (the rally turn, the owner, 2026-12-01: «cambiarías el pavimento por tierra para
 * que sea más parecido a una experiencia de rally»): 'dirt' is a road of earth with wheel ruts, no
 * painted lines, an earth bank and a tape on stakes where the kerb and the rail stood, and dust from
 * the wheels; 'tarmac' the paved road with its lines, kerb and rail, as rallies have both. Only a look:
 * the car drives the same on both (one set of values, engine.js), so a time means the same on every
 * circuit. Each setting dresses its people its own way too (`crowd`: the shirts, the hats).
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
import { openPits, opening, TUNING } from './engine.js';

/** Every colour of a setting, declared once (DESIGN.md §4: what is drawn inside the canvas is the game's). */
/** The drift's levels' colours, for both scenes (none yet, 1, 2, 3): its sparks and its turbo's flame, as the HUD's gauge (style.css: cyan, orange, purple). */
export const DRIFT_COLOURS = ['#fff4d6', '#2ee6d6', '#ff7a1a', '#8a4dff'];

export const SETTINGS = {
  meadow: {
    surface: 'dirt',
    ground: '#3f6b34', patches: ['rgba(90, 140, 70, 0.16)', 'rgba(40, 80, 35, 0.18)', 'rgba(140, 150, 80, 0.14)'],
    shoulder: '#8a7450', road: '#a37c4e', ruts: '#8a653c', bank: '#7d6040', lines: null, centre: null,
    crowd: { shirts: ['#ff2e88', '#ffd23f', '#3ad1ff', '#ffffff', '#ff7a1a', '#7ee06a', '#b38cff', '#e8443a'], hat: 'brim', hats: ['#e9d9a8', '#f4f1e6', '#c9a86a', '#ffd23f'] },
    shadow: 'rgba(10, 30, 10, 0.35)', sun: [0.55, -0.45],
    trees: [['#2e5a26', '#3f7532', '#5a9444'], ['#28502a', '#356b38', '#4f8a4d'], ['#3a5e22', '#4e7a2c', '#6c9a3c']],
    bush: ['#4d7d36', '#66984a'], rock: ['#8f8b80', '#b3afa4'], hay: null, dead: null,
    props: { tree: 0.55, bush: 0.3, rock: 0.15 }, density: 1,
    dust: [205, 185, 140], tint: null, tyre: 'rgba(70, 52, 32, A)',
  },
  forest: {
    surface: 'dirt',
    ground: '#3a2c21', patches: ['rgba(20, 14, 10, 0.25)', 'rgba(120, 110, 100, 0.14)', 'rgba(90, 60, 35, 0.2)'],
    shoulder: '#5e4a3a', road: '#7a5a40', ruts: '#644732', bank: '#57402e', lines: null, centre: null,
    crowd: { shirts: ['#c8642a', '#8a3b2a', '#e0a23a', '#5a6b3a', '#f1efe8', '#b5503c', '#3f5a6b', '#d98a4a'], hat: 'beanie', hats: ['#b5503c', '#f1efe8', '#3f5a6b', '#e0a23a'] },
    shadow: 'rgba(20, 8, 0, 0.45)', sun: [1.5, -0.35],
    trees: null, bush: ['#4a3b22', '#6a5530'], rock: ['#6f665c', '#968a7a'], hay: null,
    dead: { trunk: '#1d1712', branch: '#2b221b', ember: '#c8642a' },
    props: { dead: 0.6, stump: 0.2, rock: 0.2 }, density: 1.2,
    dust: [190, 150, 110], tint: 'rgba(255, 120, 40, 0.13)', tyre: 'rgba(30, 20, 12, A)',
  },
  plain: {
    surface: 'tarmac',
    ground: '#556238', patches: ['rgba(120, 120, 60, 0.16)', 'rgba(50, 65, 35, 0.18)', 'rgba(150, 140, 90, 0.14)'],
    shoulder: '#77705c', road: '#4a4a50', ruts: null, lines: 'rgba(245, 245, 240, 0.8)', centre: 'rgba(255, 214, 90, 0.85)',
    crowd: { shirts: ['#3a4a8a', '#6a5acd', '#e8e8f0', '#ff7a1a', '#2ec4b6', '#8a8fa8', '#c94f7c', '#ffd23f'], hat: 'cap', hats: ['#e8443a', '#ffffff', '#1c1c22', '#3ad1ff', '#ffd23f'] },
    shadow: 'rgba(10, 10, 30, 0.4)', sun: [-1.1, -0.7],
    // (lone trees, and half again as much of everything, since the rally turn: it read as empty and unfinished)
    trees: [['#2c4a3a', '#3a6149', '#4f7c5c'], ['#30503a', '#44694a', '#5d8a60']], bush: ['#566b32', '#73884a'], rock: ['#8a857a', '#aaa596'], hay: ['#c9a54a', '#a7843a'], dead: null,
    props: { bush: 0.4, hay: 0.22, rock: 0.2, tree: 0.18 }, density: 1.15,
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
/** A fan's height, by its variant: 0.94 to 1.06 of a person's. */
export const fanScale = v => 0.94 + ((v * 7) % 5) * 0.03;
/** A raised hand (props3d.js `person`, arms up): `up` m above the feet, `out` m to each side of the body, both times the fan's height. */
export const HAND = { up: 1.95, out: 0.297 };
export const CROWD = {
  shirts: ['#ff2e88', '#ffd23f', '#3ad1ff', '#ffffff', '#ff7a1a', '#7ee06a', '#b38cff', '#e8443a'],
  skin: ['#f1c9a5', '#d9a47a', '#a8724c', '#6e4a32'],
  hair: ['#2a1e16', '#5a3a22', '#c8a060', '#1a1a1a', '#8a8a8a'], caps: ['#e8443a', '#ffffff', '#1c1c22', '#3ad1ff', '#ffd23f'],
  flags: ['#ff2e88', '#ffd23f', '#3ad1ff', '#7ee06a'],
  tape: 'rgba(255, 60, 60, 0.9)', tapeRed: '#e8332e', tapeWhite: '#f4f1e6',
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

/** A camp's tent or van: how far its middle stands from the road's edge, m, and the room it takes (a radius, m). */
export const CAMP = { out: 9.5, r: 3, every: [170, 260] };
/**
 * A banner in front of a crowd: its length along the road, m, how far from the road's edge it hangs, and
 * its cloth's bottom and top, m: high on its poles, so it shows over the barrier and the people from the
 * camera behind the car (the owner, 2026-12-01: «los carteles de apoyo al jugador son altos para hacerse
 * visibles por sobre las barreras»; until then 0.95 to 2.05).
 */
export const BANNER = { len: 4.6, out: 4.6, z0: 2.0, z1: 3.5 };   // (held up by two fans since 2026-12-03: its foot just over their heads)

/** The props' size range, m (radius). */
const SIZE = { tree: [2.2, 4.2], dead: [1.6, 3], bush: [0.9, 1.8], rock: [0.6, 1.4], hay: [0.9, 1.1], stump: [0.5, 0.8] };

/**
 * Where the people stand on `track`: `{ stands, crowd, clear, pit, marshal }`. `stands` are the
 * grandstands (`{ x, y, h, side, len, dep, v }`, a rectangle along the road, on the road's left (side 1)
 * or right), `crowd` the fans, as props; `clear` the circles no tree may
 * grow in; on a circuit, `pit` the pits' hangar past the line (`{ x, y, h, side, len, dep, s, crew, fans, stop }`,
 * null if no room) and `marshal` the flag marshal by the line (`{ x, y, h, side }`). From its own seed,
 * so the trees stay put.
 *
 * Since the rally turn (the owner, 2026-12-01: «que el público … se cambie en su forma de celebrar o
 * verse para que sea más refrescante»), from a seed of their own so nobody above moved:
 *   - a fan with `late: true` comes for the last lap only (the last third of a road from A to B): the
 *     crowd at each bend is half again as big the second time round;
 *   - `banners` (`{ x, y, h }`, facing the road): a cloth between two poles in front of every other
 *     crowd, which the scene paints with the player's flag and name;
 *   - `camps` (`{ kind: 'tent' | 'van', x, y, h, r, v }`): along the straights, every CAMP.every m or
 *     so, a gazebo or a parked van with a few people by the tape, as on a rally stage.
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
  const spots = [];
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
    spots.push({ p, side });
  }
  // What the rally turn added, from its own seed
  const more = seeded(`${track.id}:camp`), banners = [], camps = [];
  const fan = (q, late) => ({ kind: 'fan', x: q.x, y: q.y, r: 0.5, v: Math.floor(more() * 32), ph: more() * Math.PI * 2, ...(late ? { late: true } : {}) });
  spots.forEach(({ p, side }, k) => {
    // Those who come for the last lap: half as many again, filling the crowd's edges
    const n = 8 + Math.floor(more() * 5);
    for (let f = 0; f < n; f++) {
      const q = at(p, side, p.w / 2 + 6.5 + more() * 4.5, (more() - 0.5) * 22);
      if (edge(q.x, q.y) > 4.5 && !byPit(q)) crowd.push(fan(q, true));
    }
    // A banner in front of every other crowd, between the barrier and the people
    const b = at(p, side, p.w / 2 + BANNER.out);
    if (k % 2 === 0 && edge(b.x, b.y) > BANNER.out - 0.6 && !byPit(b) && !opening(track, p.s, side)) banners.push({ x: b.x, y: b.y, h: p.h - side * Math.PI / 2 });
  });
  // The camps, along the straights: a gazebo or a van, and its people at the tape
  const taken = q => clear.some(c => Math.hypot(c.x - q.x, c.y - q.y) < c.r + CAMP.r + 2);
  for (let s = 220 + more() * 80; s < track.length - 120; s += CAMP.every[0] + more() * (CAMP.every[1] - CAMP.every[0])) {
    const p = near(s), first = more() < 0.5 ? 1 : -1, kind = more() < 0.55 ? 'tent' : 'van', v = Math.floor(more() * 8), n = 3 + Math.floor(more() * 3);
    const spread = Array.from({ length: n }, () => [4.8 + more() * 1.6, (more() - 0.5) * 7]);
    // (on the side drawn first, or across the road where that one has no room)
    const fits = sd => { const q = at(p, sd, p.w / 2 + CAMP.out); return edge(q.x, q.y) >= CAMP.out - 1 && !taken(q) && !byPit(q) && !opening(track, p.s, sd); };
    const side = [first, -first].find(fits);
    if (Math.abs(p.k) > 1 / 70 || !side) continue;
    const c = at(p, side, p.w / 2 + CAMP.out), who = spread.map(([d, a]) => at(p, side, p.w / 2 + d, a));
    camps.push({ kind, x: c.x, y: c.y, h: p.h - side * Math.PI / 2, r: CAMP.r, v });
    clear.push({ x: c.x, y: c.y, r: CAMP.r + 3.5 });
    for (const q of who) if (edge(q.x, q.y) > 4.5) crowd.push(fan(q, false));
  }
  return { stands, crowd, clear, pit, marshal, banners, camps };
}

/**
 * The scenery of `track` in `setting`: `{ patches, cells, stands, pit, marshal, banners }`, the ground's
 * patches and the props by grid cell, each `{ kind, x, y, r, v }` (`v` picks a colour variant), with the
 * people's (`people`): the fans and the camps are among the props.
 */
export function scenery(track, setting) {
  const S = SETTINGS[setting] || SETTINGS.meadow;
  const rnd = seeded(`${track.id}:${setting}`);
  const edge = edgeDistance(track);
  const kinds = Object.entries(S.props);
  const pick = () => { let u = rnd(); for (const [k, p] of kinds) { if ((u -= p) <= 0) return k; } return kinds[0][0]; };
  const cells = new Map(), patches = new Map();
  const put = (map, item) => { const k = key(item.x, item.y); if (!map.has(k)) map.set(k, []); map.get(k).push(item); };
  const { stands, crowd, clear, pit, marshal, banners, camps } = people(track, edge);
  for (const it of [...crowd, ...camps]) put(cells, it);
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
  return { patches, cells, stands, pit, marshal, banners };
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
