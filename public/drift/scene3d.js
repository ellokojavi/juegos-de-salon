/**
 * Drift: the 3D scene, seen from behind the car (docs/rally/path-2-3d.md). The same interface as the
 * top-down scene.js, so the game picks one or the other and nothing else changes:
 *
 *   escena3d(canvas) → { draw(g, alpha, view), resize(), dispose() } | null (no WebGL: use scene.js)
 *
 * It reads the engine's state and never writes it. The world is built once per stage and setting from
 * the same data the top-down scene draws (the road, its kerbs and its barriers, scenery.js's props,
 * crowds and grandstands, the ramps), so both views show the same stage. Flat-shaded low poly with no textures (gl3d.js): a colour per face, one sun, fog to the
 * horizon, baked shadows. The ground rises into hills only far from the road, where nothing is solid.
 *
 * The world is cut into square chunks, each one buffer, and only the chunks near the camera are drawn.
 * What moves is drawn every frame: the car (wheels that steer, brake lights, a body that leans), the
 * lines' gates (the next one yellow), tyre tracks, a drift's smoke and sparks, the sparks of the barrier.
 *
 * The camera is calm on purpose (the owner is sensitive to camera movement): behind and above the car,
 * following its direction of travel (not its heading, so a slide shows the car's side), eased over
 * about half a second, never rolling, never shaking; its field of view opens a little with speed, eased
 * over almost a second. With reduced motion it is eased twice as much and opens half as far.
 */
import { rollWeather, weatherSky, WEATHERS } from './weather.js';
import { hourOf, hourSky, HOURS } from './daylight.js';
import { SETTINGS, DRIFT_COLOURS, PIT, CROWD, scenery, settingOf, seeded, ISLAND, fanScale, BANNER } from './scenery.js';
import { renderer, Mesh, mat4, rgb } from './gl3d.js';
import { TUNING, opening, lastStretch, mostTurn } from './engine.js';
import { carMeshes, AXLE_Z, TYRE_R } from './car3d.js';
import { heightAt } from './relief.js';
import { current as livery, key as liveryKey, COLOURS as PAINTS, ghostCarKey } from './livery.js';
import { addProp, addStand, addPit, PIT_TOP, personMesh, crewMesh, pitFanMesh, marshalMesh, archMesh, padsMesh, bannerMesh } from './props3d.js';
import { cheer, FLASH_LIFE } from './cheer.js';
import { flybyPlan, flybyPose, birdMesh, frogPlan, frogPose, frogMesh, planGuests, FLY_S, FROG_S } from './flyby.js';
import { ghostLabel } from './ghost-label.js';
import { SWING, SWING_M, left } from './finale.js';
import { paceNotes } from './notes.js';
import { backdrop } from './backdrop.js';
import { highwayOf, highwayMesh, groundAround, northFirs, traffic, trafficMesh, HIGHWAY, TRAFFIC } from './highway.js';
import { profileOf } from './profiles.js';
import { LOCALES } from './rules.js';
import { getLang } from '../assets/js/i18n.js';

/** Per setting: the sky (top, horizon = fog), the sun's direction (x, y, z, unit-ish), the fog's start and end, m. */
const SKY = {
  meadow: { top: '#4f93dc', low: '#cfe3ef', sun: [0.45, -0.4, 0.8], fog: [90, 320] },
  forest: { top: '#3b2448', low: '#e59a68', sun: [0.85, -0.2, 0.35], fog: [70, 280] },
  plain: { top: '#1f2650', low: '#8d8fb4', sun: [-0.6, -0.4, 0.5], fog: [80, 300] },
  // The venues (docs/rally/v2/look.md §4.1, 2026-12-04): dawn, the golden hour, night, a green day
  desert: { top: '#3f6fb5', low: '#ffd9a0', sun: [0.7, 0.3, 0.25], fog: [120, 420] },
  lakes: { top: '#2c4f9e', low: '#ffc46b', sun: [-0.6, 0.5, 0.18], fog: [110, 380] },
  city: { top: '#070b1e', low: '#3a2a5c', sun: [0.3, -0.6, 0.6], fog: [90, 340], dark: 0.55 },
  woods: { top: '#4a8fd8', low: '#d6e8d2', sun: [0.4, -0.3, 0.85], fog: [70, 260] },
  // Isla Mercenario (Mercer Island's shore): a clear summer afternoon over the lake, the sun low in the west
  island: { top: '#3f86d6', low: '#d8e8f2', sun: [-0.55, -0.35, 0.6], fog: [130, 440] },
};
/**
 * What the venues add to the road (2026-12-04): the city's kerb in cyan and magenta and its concrete walls
 * in place of the rail, its lamp posts every LAMP.every m both sides; the lake's water; the underpass.
 */
const VENUE_LOOK = {
  city: { kerb: ['#2ee6d6', '#ff2e88'], wall: '#8a8e98', wallTop: '#b4b8c2', wallBack: '#5e626c', lampPost: '#4a4f5c', lamp: '#fff1c4', glow: '#ffd98a' },
  lake: { water: '#2f6f9e', deep: '#245a86', shine: '#ffd28a', reed: '#5a7a34' },
  tunnel: { deck: '#7a7e88', side: '#5e626c', pillar: '#8a8e98', stripe: '#ffd23f' },
};
// (8.5 m up: the camera rides 6.2 m over the road, and lamps at 7 m crossed the top of the screen as yellow bars)
export const LAMP = { every: 30, out: 1.2, high: 8.5, arm: 1.5 };
/** The colours that are the same everywhere. */
const COLOURS = {
  asphalt: '#4a4a50', line: '#f2f2ee', centre: '#ffd65a', gate: '#ffffff', gateNext: '#ffd23f', post: '#1b1b22',
  chequerDark: '#15151a', chequerLight: '#f4f4f0',
  car: '#ff2e88', carRoof: '#d81f70', stripe: '#ffffff', glass: '#2e2a40', wheel: '#14141a', rim: '#9a9aa4',
  headlight: '#fff6c8', brakeOn: '#ff3b30', brakeOff: '#5a1020',
  ramp: '#8a5a2b', rampEdge: '#c58a4a', rampMark: '#ffffff', rampLip: '#ffd23f', rampFlag: '#ff7a1a', boost: '#6ee7ff',
  water: '#3f86b8', waterDeep: '#2f6c9a', foam: '#e6f4fb', plank: '#8f6d47', plankDark: '#77593a', beam: '#5e452c',
  stone: '#a39a8c', stoneDark: '#7d7468', stoneTop: '#c4bbad',
  spark: '#ffd23f', mark: '#000000', chevron: '#e8232f', chevronMark: '#ffffff',
};
const CAR_L = 4.2, CAR_W = 1.8;
/**
 * The camera: metres behind and above the car, how far ahead it looks, its field of view and how fast it
 * eases. Higher and further back since the redesign (A1, read the road: at 8.5 m behind and 3.8 up the
 * car hid a third of the screen and the bend ahead): the car is smaller and the road shows further on.
 * The field of view opens with speed (`fovFast` at the top speed), eased, so speed reads as speed.
 */
// (11 m behind, 5.2 up and looking 24 m ahead until the rally turn, 2026-12-01: the car took four tenths
// of the screen's width and the next bend showed late; now it is a third smaller and the road shows 30 m on)
const CAM = { back: 12.5, up: 6.2, look: 30, fov: 58 * Math.PI / 180, fovFast: 70 * Math.PI / 180, fovSpeed: 60, ease: 0.22 };
/** A screen this much wider than tall is on its side (style.css: `min-aspect-ratio: 4/3`); there the finish's picture slides right by SIDE_SHIFT of its width. */
const WIDE = 4 / 3, SIDE_SHIFT = 0.17;
/** Upright, how far down the finish's picture slides, a share of its height (under the table, style.css `.dr-stand--final`). */
const DROP = 0.1;
/** Where the car's middle is kept across the screen as the race ends (-1 its left edge, 1 its right): right of the table on a wide screen, inside the edges upright. */
const KEEP_WIDE = [-0.05, 0.75], KEEP_UPRIGHT = [-0.3, 0.3];
/** The road drawn behind a stage's start, m (buildWorld). */
const LEAD = 30;
/** The world's chunks, m a side, and how far around the camera they are drawn. */
const CHUNK = 120;
/** The flag marshal's swing, drawn in this many steps, and how long one swing takes, ms. */
const FLAG_STEPS = 12, FLAG_MS = 900;
const TRACKS = 500, MARK_SLIP = 1.4, DUST = 480, BITS = 128;
// A drift's cloud, each puff at 80 % of the opacity it had: the player still sees the car and the road through
// it, while the cloud still veils the view ahead (the owner, 2026-12-08, from clips at 100, 60, 40 and 25 %)
export const SMOKE_OPACITY = 0.8;
/**
 * A drift's cloud by the charge it has reached (g.driftLevel: 0 before the first level, then 1, 2, 3): how
 * many puffs and how thick, 1 the cloud as it was. Low charges raise less, so a short drift no longer hides
 * the car (the owner, 2026-12-09: «con un poco de derrape ya levanta suficiente polvo… puede tapar un poco
 * al auto»); the third level keeps the full cloud. An array, so a tuning page can set it live.
 */
export const DRIFT_DUST = [0.5, 0.5, 0.65, 1];
/** A ghost nearer the player's car than FADE[0] m is not drawn, and is whole from FADE[1] m: at the start they stand in the same place. */
const GHOST_FADE = [2.5, 8];
/** How far the stream of a ford or under a bridge is drawn either side of the road, m, and how deep its bed is cut, m. */
const STREAM = { reach: 90, wide: 14, bed: 1.8, level: 0.8 };
/** How far either side of a ford the road runs over its stone bridge, m: the stream's water shows within about 10 m (STREAM). */
const CULVERT = 11;
/** How far under the road's surface the ground lies at least, m, across the road, its kerbs and its verges. */
export const UNDER = 0.06;
/** The road's surface over its height (`p.e`, the car's `car.e`), m. */
export const ROAD_TOP = 0.04;
/** The car's base over the road's height, m: its tyres stand on the surface (until 2026-12-03 its base sat
 *  on the road's height itself, the tyres 6 cm into the road, and deeper still into the pits' apron). */
export const RIDE = ROAD_TOP + TYRE_R - AXLE_Z;
const MAX_DPR = 2;
const quiet = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const shade = (col, k) => col.map((v, i) => (i < 3 ? Math.min(1, v * k) : v));

/* ---------------- The world, built once per stage and setting ---------------- */

/** The kerb between the road's edge and the barrier (the engine's `kerb`), and the venue's plain colours until V4 dresses it. */
const VENUE = { kerbRed: '#d8322c', kerbWhite: '#f1efe8', rail: '#c9ced6', railDark: '#9aa1ad', post: '#6b7280', verge: '#3a3d42', apron: PIT.apron };

/** A gentle, seeded ground height far from the road: low hills. */
function hills(seedText) {
  const rnd = seeded(seedText), waves = Array.from({ length: 5 }, () => ({ a: rnd() * Math.PI * 2, k: 0.006 + rnd() * 0.02, p: rnd() * 6, amp: 2 + rnd() * 6 }));
  return (x, y) => waves.reduce((h, w) => h + w.amp * (1 + Math.sin((Math.cos(w.a) * x + Math.sin(w.a) * y) * w.k + w.p)) / 2, 0);
}

/**
 * The pits' surface at (x, y) (`pit` as scenery.js finds it): level with the road's surface beside it, two
 * centimetres over it and over the verge (no flicker where they meet). The pits follow the road's slope along their length, as
 * a building on a hill does (the road climbs or falls up to a metre past a hangar's ends).
 */
export function pitZ(track, pit, x, y) {
  const along = (x - pit.x) * Math.cos(pit.h) + (y - pit.y) * Math.sin(pit.h);
  return heightAt(track, pit.s + along) + ROAD_TOP + 0.02;
}

/** Points over the pits' apron and floor, 1 m or so apart (`pit` as scenery.js finds it): the ground stays under them. */
export function pitFloor(pit) {
  const c = Math.cos(pit.h), s = Math.sin(pit.h), L = pit.len / 2 + 1, D = pit.dep / 2, o0 = -D - pit.apron - 0.2, pts = [];
  for (let a = -L; a <= L + 1e-6; a += L / 20) for (let o = o0; o <= D + 1e-6; o += (D - o0) / 15) pts.push([pit.x + c * a - s * o * pit.side, pit.y + s * a + c * o * pit.side]);
  return pts;
}

/**
 * The world of `track` in `settingName`, its meshes not yet on the GPU: exported for scene3d.test.mjs,
 * which holds it to what it must look like (the ground under the road, the water in its bed, both sides
 * of the road lit alike). `groundZ(x, y)` is the ground's height exactly as its mesh has it; `streams`
 * the water courses, each `{ x, y, h, e, w, bridge, reach }`.
 */
export function buildWorld(track, settingName, roadMark = 1, live = false, seats = null) {
  // The scenery first: it finds the pits, which open the barrier the road is drawn with
  const { cells, stands, pit, marshal, banners, lake, water } = scenery(track, settingName);
  // The pits' crew and the two behind them stand on the apron and the hangar's floor
  if (pit) for (const p of [...pit.crew, ...(pit.fans || [])]) p.z = pitZ(track, pit, p.x, p.y);
  const S = SETTINGS[settingName];
  const sky = SKY[settingName];
  const sunXY = S.sun;   // the top-down shadow's offset: the same direction here
  const chunks = new Map();
  const at = (x, y) => {
    const k = `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`;
    if (!chunks.has(k)) chunks.set(k, { mesh: new Mesh(), x: (Math.floor(x / CHUNK) + 0.5) * CHUNK, y: (Math.floor(y / CHUNK) + 0.5) * CHUNK });
    return chunks.get(k).mesh;
  };
  const wetK = 1;   // (rain left with the redesign; kept as the shade every colour goes through)
  const roads = [track.pts];
  // A road from A to B begins under the car: behind its start LEAD m more of it, drawn only (nothing drives
  // there), so the camera behind the car never looks over bare grass at the start (the car raised up the
  // screen, the panel's `carUp`, showed it; the owner, 2026-12-03)
  if (!track.loop) {
    const p = track.pts[0], lead = [];
    for (let d = LEAD; d > 0; d -= 2) lead.push({ ...p, x: p.x - Math.cos(p.h) * d, y: p.y - Math.sin(p.h) * d, s: -d, k: 0 });
    roads.push([...lead, p]);
  }

  // The ground: a grid of 16 m cells over the stage and well beyond it, each face its own shade
  const all = roads.flat();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of all) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const M = sky.fog[1] + 60, G = 16;
  x0 = Math.floor((x0 - M) / G) * G; y0 = Math.floor((y0 - M) / G) * G; x1 = Math.ceil((x1 + M) / G) * G; y1 = Math.ceil((y1 + M) / G) * G;
  // Distance to the road, coarse: the centreline every 8 m, in a 40 m grid searched outward
  const coarse = new Map();
  all.forEach((p, i) => { if (i % 4) return; const k = `${Math.floor(p.x / 40)},${Math.floor(p.y / 40)}`; if (!coarse.has(k)) coarse.set(k, []); coarse.get(k).push(p); });
  let nearP = null;
  const dist = (x, y) => {
    const cx = Math.floor(x / 40), cy = Math.floor(y / 40);
    let best = Infinity; nearP = null;
    for (let r = 0; r <= 5; r++) {
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        for (const p of coarse.get(`${cx + i},${cy + j}`) || []) { const d = Math.hypot(p.x - x, p.y - y); if (d < best) { best = d; nearP = p; } }
      }
      if (best < (r) * 40) break;
    }
    return best;
  };
  // The height of the ground at (x, y) near the roads: the nearest road point's (relief.js)
  const fine = new Map();
  for (const p of all) { const k = `${Math.floor(p.x / 10)},${Math.floor(p.y / 10)}`; if (!fine.has(k)) fine.set(k, []); fine.get(k).push(p); }
  const elev = (x, y) => {
    const cx = Math.floor(x / 10), cy = Math.floor(y / 10);
    let best = Infinity, e = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of fine.get(`${cx + i},${cy + j}`) || []) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < best) { best = d; e = p.e || 0; } }
    if (e === null) { dist(x, y); e = nearP?.e || 0; }
    return e;
  };
  const hill = hills(`${track.id}:hills`);
  // The streams: one under each bridge and through each ford, across the road, its bed cut into the ground.
  // Each side runs out STREAM.reach m, or less where another stretch of the road passes: it stops short of
  // it (`reach`, right then left), never running across or under another road
  const loopGap = (a, b) => { const d = Math.abs(a - b); return track.loop ? Math.min(d, track.length - d) : d; };
  const otherRoad = (x, y, s, room) => {
    const cx = Math.floor(x / 10), cy = Math.floor(y / 10);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const q of fine.get(`${cx + i},${cy + j}`) || []) {
      if (loopGap(q.s, s) > 60 && Math.hypot(q.x - x, q.y - y) < q.w / 2 + room) return true;
    }
    return false;
  };
  const streams = [...(track.narrow || []).map(n => ({ s: n.s, bridge: true })), ...(track.fords || []).map(f => ({ s: f.s, bridge: false }))].map(st => {
    const p = track.pts.reduce((a, q) => (Math.abs(q.s - st.s) < Math.abs(a.s - st.s) ? q : a));
    const c = Math.cos(p.h), sn = Math.sin(p.h), reach = [-1, 1].map(sd => {
      for (let o = 0; o <= STREAM.reach; o += 2) {
        for (let a = -STREAM.wide * 1.6; a <= STREAM.wide * 1.6; a += 4) if (otherRoad(p.x + c * a - sn * sd * o, p.y + sn * a + c * sd * o, p.s, TUNING.kerb + 8)) return Math.max(0, o - 6);
      }
      return STREAM.reach;
    });
    return { ...st, x: p.x, y: p.y, h: p.h, e: p.e || 0, w: p.w, reach };
  });
  // How deep the bed is at (x, y): full along the stream's middle, none STREAM.wide m either side or past its reach
  const bed = (x, y) => {
    let most = 0;
    for (const st of streams) {
      const dx = x - st.x, dy = y - st.y, along = dx * Math.cos(st.h) + dy * Math.sin(st.h), side = -dx * Math.sin(st.h) + dy * Math.cos(st.h);
      // (cut under the road too: a bridge's deck spans it, and a ford's stream runs under its small stone
      // bridge, the road humped over it, relief.js `hump`; until 2026-12-03 a ford's water lay across the
      // road and its stream stopped at the road's bank: pools that made no sense, the owner)
      const reach = st.reach[side < 0 ? 0 : 1];
      if (Math.abs(side) >= reach) continue;
      most = Math.max(most, (1 - smooth(STREAM.wide * 0.4, STREAM.wide * 1.6, Math.abs(along))) * (1 - smooth(reach * 0.7, reach, Math.abs(side))));
    }
    return most * STREAM.bed;
  };
  const rnd = seeded(`${track.id}:${settingName}:ground`);
  const nx = (x1 - x0) / G, ny = (y1 - y0) / G;
  // H: the ground's height at each corner of the grid; B: how deep a stream's bed cuts it there
  const H = [], B = [];
  // The island's water level: a little under the lowest of the road, which runs along the shore
  const shoreZ = water ? Math.min(...track.pts.map(p => p.e || 0)) - 1.2 : 0;
  // Its highway through the north end, in a trench, and the far shore past it (highway.js)
  const hw = water ? highwayOf(track) : null;
  for (let i = 0; i <= nx; i++) {
    H.push([]); B.push([]);
    // The road's own height near it (sunk a little under the road's skirt), the hills far from it
    for (let j = 0; j <= ny; j++) {
      // (near the road, from its nearest point 2 m apart, not 8: on the slopes of the hills, 8 m apart put
      // the ground up to 0.4 m off, through the shoulder, in steps along it)
      const x = x0 + i * G, y = y0 + j * G, d = dist(x, y), far = smooth(70, 190, d), e = d < 30 ? elev(x, y) : nearP?.e || 0;
      const cut = bed(x, y);
      B[i].push(cut);
      const h = e * (1 - far) + hill(x, y) * far - 0.02 - 0.35 * (1 - smooth(10, 28, d)) - cut;
      // (the island: past the shore, on the lake's side, the ground goes down under the water, `shoreZ`)
      // (on a beach it starts going down a few metres past the road, ISLAND.sand, so the water comes nearer)
      // (and north of the highway, across the water, the far shore's land: none sinks there)
      const sink = water && !water.inside(x, y) ? (water.onBeach(x, y) ? smooth(ISLAND.sand - 2, water.shore - 4, water.edge(x, y)) : smooth(water.shore - 6, water.shore + 6, water.edge(x, y))) * (1 - (hw ? hw.land(x, y) : 0)) : 0;
      const hh = h * (1 - sink) + (shoreZ - 2.5) * sink;
      H[i].push(hh);
    }
  }
  // The ground's height at (x, y) exactly as its mesh has it: the same two triangles per cell
  const groundZ = (x, y) => {
    const fi = (x - x0) / G, fj = (y - y0) / G, i = Math.max(0, Math.min(nx - 1, Math.floor(fi))), j = Math.max(0, Math.min(ny - 1, Math.floor(fj)));
    const u = fi - i, v = fj - j;
    return u >= v ? H[i][j] + (H[i + 1][j] - H[i][j]) * u + (H[i + 1][j + 1] - H[i + 1][j]) * v
      : H[i][j] + (H[i + 1][j + 1] - H[i][j + 1]) * u + (H[i][j + 1] - H[i][j]) * v;
  };
  // The ground never comes up through the road: the grid's corners are 16 m apart and the road curves
  // over the relief between them, so where a cell's flat triangle rose above the road (in a dip, or by
  // another stretch at another height) its corners are lowered until it lies under the road, its kerbs
  // and its verges everywhere (until 2026-12-02, earth and grass showed through the road in patches)
  // (lowers the corners of the cell's triangle under (x, y) until the ground there lies under `top`: 1 if it moved)
  const press = (x, y, top) => {
    const over = groundZ(x, y) - top;
    if (over <= 0) return 0;
    const fi = (x - x0) / G, fj = (y - y0) / G, i = Math.max(0, Math.min(nx - 1, Math.floor(fi))), j = Math.max(0, Math.min(ny - 1, Math.floor(fj)));
    for (const [a, b] of fi - i >= fj - j ? [[i, j], [i + 1, j], [i + 1, j + 1]] : [[i, j], [i + 1, j + 1], [i, j + 1]]) H[a][b] -= over + 0.01;
    return 1;
  };
  for (let pass = 0; pass < 8; pass++) {
    let moved = 0;
    // (and none through the pits' apron and floor: under them wherever they stand)
    if (pit) for (const [x, y] of pitFloor(pit)) moved += press(x, y, pitZ(track, pit, x, y) - PIT_TOP / 2);
    for (const P of roads) for (const p of P) {
      const reach = p.w / 2 + TUNING.kerb + 0.9, top = (p.e || 0) - UNDER;
      for (let o = -reach; o <= reach + 1e-6; o += reach / 6) moved += press(p.x - Math.sin(p.h) * o, p.y + Math.cos(p.h) * o, top);
    }
    if (!moved) break;
  }
  const ground = rgb(S.ground, wetK);
  const patchCols = S.patches.map(p => { const m = p.match(/[\d.]+/g).map(Number); return [m[0] / 255, m[1] / 255, m[2] / 255, m[3]]; });
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = x0 + i * G, y = y0 + j * G;
    const a = [x, y, H[i][j]], b = [x + G, y, H[i + 1][j]], c = [x + G, y + G, H[i + 1][j + 1]], d = [x, y + G, H[i][j + 1]];
    const mix = (pc, k) => [0, 1, 2].map(n => ground[n] * (1 - pc[3] * k) + pc[n] * pc[3] * k);
    const col1 = mix(patchCols[Math.floor(rnd() * patchCols.length)], 1.4 * rnd()), col2 = mix(patchCols[Math.floor(rnd() * patchCols.length)], 1.4 * rnd());
    const m = at(x + G / 2, y + G / 2);
    // (the island's highway: a cell its trench crosses keeps only its ground outside the trench, highway.js)
    if (hw && hw.crosses([a, b, c, d])) { groundAround(m, hw, [[a, b, c], [a, c, d]], col1); continue; }
    // (the island's beach: the cells round the water's edge in sand)
    const beach = water && ((Math.min(a[2], b[2], c[2], d[2]) < shoreZ + 0.6 && Math.max(a[2], b[2], c[2], d[2]) > shoreZ - 1.5) || [a, b, c, d].some(q => water.onBeach(q[0], q[1]) && water.edge(q[0], q[1]) > 1));
    if (beach) { const sand = rgb(S.house.sand, wetK * (0.96 + 0.08 * rnd())); m.tri(a, b, c, sand).tri(a, c, d, sand); continue; }
    m.tri(a, b, c, col1).tri(a, c, d, col2);
  }

  // The road, and what stands at its sides. On tarmac: the asphalt in strips, its lines, a kerb each side
  // rising to the barrier, a steel rail on posts whose spans alternate. On dirt (scenery.js `surface`,
  // the rally turn): earth in strips of its own shades, the two wheel ruts darker, no lines; where the
  // kerb was, loose earth rising to a bank, and on the bank a tape on stakes: the same room, the same
  // barrier (the engine's), another look. On a bridge (a narrow stretch) either gives way to a deck of
  // planks with a wooden rail. Every offset is taken from each end's own width, so the road narrows smoothly.
  const C = Object.fromEntries(Object.entries(VENUE).map(([k, v]) => [k, rgb(v)])), KERB = TUNING.kerb;
  const dirt = S.surface === 'dirt', LANES = 8, RUTS = [2, 5], VL = profileOf(settingName).walls ? VENUE_LOOK.city : null;
  // What glows at night (the city's lamps and windows): drawn unlit, over the fog (`glows`)
  const glows = new Mesh();
  const rj = seeded(`${track.id}:${settingName}:road`);
  const along = (a, b) => { const d = Math.abs(a - b); return track.loop ? Math.min(d, track.length - d) : d; };
  const onDeck = s => (track.narrow || []).some(n => along(s, n.s) <= n.len / 2 + 2);
  // A ford's small stone bridge (the stream under it): the road goes on over it between two low stone parapets
  const onCulvert = s => (track.fords || []).some(f => along(s, f.s) <= CULVERT);
  const tape = [rgb(CROWD.tapeRed), rgb(CROWD.tapeWhite)];
  for (const P of roads) {
    for (let i = 0; i + 1 < P.length; i++) {
      const p = P[i], q = P[i + 1], m = at(p.x, p.y);
      // A point `f(r)` m left of the centre at this step's start (u 0) or end (u 1), z above the road there
      const edge = (f, z, u) => { const r = u ? q : p, o = f(r); return [r.x - Math.sin(r.h) * o, r.y + Math.cos(r.h) * o, z + (r.e || 0)]; };
      const strip = (f0, f1, z, col) => m.quad(edge(f0, z, 0), edge(f0, z, 1), edge(f1, z, 1), edge(f1, z, 0), col);
      const span = ((Math.floor(p.s / 4) % 2) + 2) % 2, deck = onDeck(p.s);   // (0 or 1, also behind a stage's start, s < 0)
      // (the road in strips at most 1.5 m wide: on a bend that also climbs a hill a quad is twisted, and a
      // wide one folded up through the layer 1 cm above it, in steps)
      const shade0 = dirt ? 0.95 + 0.09 * rj() : i % 2 ? 1 : 0.985;
      for (let k = 0; k < LANES; k++) {
        const col = deck ? rgb(i % 2 ? COLOURS.plank : COLOURS.plankDark, 0.96 + 0.08 * ((i * 7 + k * 3) % 5) / 4)
          : !dirt ? [...rgb(S.road, shade0), roadMark]
          : RUTS.includes(k) ? rgb(S.ruts, shade0) : rgb(S.road, shade0 * (k === 0 || k === LANES - 1 ? 1.07 : k === 3 || k === 4 ? 1.04 : 1));
        strip(r => -r.w / 2 + (r.w * k) / LANES, r => -r.w / 2 + (r.w * (k + 1)) / LANES, ROAD_TOP, col);
      }
      if (!dirt && !deck) {
        for (const sd of [-1, 1]) strip(r => sd * (r.w / 2 - 0.45) - 0.09, r => sd * (r.w / 2 - 0.45) + 0.09, 0.05, rgb(COLOURS.line));
        if (Math.floor(p.s / 4) % 2 === 0) strip(() => -0.1, () => 0.1, 0.05, rgb(COLOURS.centre));
      }
      // The shades of the loose earth and the bank, one per step for both sides: drawn per side, the two
      // sides of a dirt road came out in different patches
      const looseK = 0.94 + 0.1 * rj(), bankK = 0.95 + 0.1 * rj();
      for (const sd of [-1, 1]) {
        // Every face is built for the left side and mirrored for the right, which turns it inside out: the
        // right side's are wound back, so their faces turn up and to the road as the left's (the right kerb,
        // shoulder, bank and rail were lit from below, darker than the left)
        const face = sd > 0 ? (a, b, c, d, col) => m.quad(a, b, c, d, col) : (a, b, c, d, col) => m.quad(d, c, b, a, col);
        // Where the pits open it (engine.js openPits) the barrier bends out to the hangar and gives way to
        // the apron in front of it: `op`, `oq` how far out it stands at each end of this step
        const op = opening(track, p.s, sd), oq = opening(track, q.s, sd), full = track.open?.out || 0;
        // A face from d0 m beyond the road's edge at height z0 to d1 at z1, bent out with the barrier
        const out = (d0, z0, d1, z1, col) => face(edge(r => sd * (r.w / 2 + d0 + op), z0, 0), edge(r => sd * (r.w / 2 + d0 + oq), z0, 1), edge(r => sd * (r.w / 2 + d1 + oq), z1, 1), edge(r => sd * (r.w / 2 + d1 + op), z1, 0), col);
        // (the same, not bent out: what lies between the road and the barrier)
        const flat = (d0, z0, d1, z1, col) => face(edge(r => sd * (r.w / 2 + d0), z0, 0), edge(r => sd * (r.w / 2 + d0), z0, 1), edge(r => sd * (r.w / 2 + d1), z1, 1), edge(r => sd * (r.w / 2 + d1), z1, 0), col);
        const open = op > full - 0.05 && oq > full - 0.05 && full > 0;
        const post = (d, zc, hz, r, col) => m.box(p.x - Math.sin(p.h) * sd * (p.w / 2 + d + op), p.y + Math.cos(p.h) * sd * (p.w / 2 + d + op), zc + (p.e || 0), r, r, hz, p.h, col);
        if (onCulvert(p.s) && onCulvert(q.s)) {
          // A ford's bridge: a stone kerb, a low parapet (its inner face, its top) and its outer face falling
          // to the stream, where the bank and the barrier were; they come back past it
          const stone = rgb(COLOURS.stone, i % 2 ? 1 : 0.95), dark = rgb(COLOURS.stoneDark, i % 2 ? 1 : 0.94);
          flat(0, 0.04, KERB, 0.12, rgb(COLOURS.stoneTop, 0.92));
          flat(KERB, 0.12, KERB + 0.15, 0.12, stone);
          flat(KERB + 0.15, 0.12, KERB + 0.15, 0.78, dark);
          flat(KERB + 0.15, 0.78, KERB + 0.65, 0.78, rgb(COLOURS.stoneTop, i % 2 ? 1 : 0.96));
          flat(KERB + 0.65, 0.78, KERB + 0.65, -STREAM.bed - 0.9, stone);
          continue;
        }
        if (deck) {
          // A bridge: a beam along the deck's edge, a wooden rail on posts, and the deck's side falling to the stream
          const beam = rgb(COLOURS.beam), wood = rgb(COLOURS.plank, 1.08);
          flat(0, 0.04, KERB, 0.1, rgb(COLOURS.plankDark, i % 2 ? 0.9 : 0.82));
          flat(KERB, 0.1, KERB + 0.35, 0.1, beam);
          for (const z of [0.5, 0.92]) { flat(KERB + 0.15, z, KERB + 0.15, z + 0.13, wood); flat(KERB + 0.15, z + 0.13, KERB + 0.27, z + 0.13, rgb(COLOURS.plank, 1.2)); }
          if (i % 2 === 0) post(KERB + 0.21, 0.55, 0.55, 0.07, beam);
          flat(KERB + 0.35, 0.1, KERB + 0.35, -STREAM.bed - 0.4, rgb(COLOURS.beam, 0.8));
          continue;
        }
        // (where it opens, the verge is the pits' concrete, widening to the apron)
        const verge = op || oq ? C.apron : dirt ? rgb(S.shoulder, 0.9) : C.verge;
        if (dirt) {
          // Loose earth where the kerb was, rising to the bank's foot; a wheel on it drags, as on the kerb
          flat(0, 0.04, KERB, 0.16, rgb(S.shoulder, looseK));
          flat(KERB, 0.16, KERB + 0.9, 0.05, verge);
          if (op || oq) face(edge(r => sd * (r.w / 2 + KERB + 0.9), 0.05, 0), edge(r => sd * (r.w / 2 + KERB + 0.9), 0.05, 1), edge(r => sd * (r.w / 2 + KERB + 0.9 + oq), 0.05, 1), edge(r => sd * (r.w / 2 + KERB + 0.9 + op), 0.05, 0), verge);
          if (!open) {
            // The bank: its face toward the road, its top, its back falling to the ground; then the tape on its stakes
            const bank = rgb(S.bank, bankK);
            out(KERB + 0.05, 0.16, KERB + 0.55, 0.78, shade(bank, 1.12)); out(KERB + 0.55, 0.78, KERB + 1.0, 0.82, shade(bank, 1.22)); out(KERB + 1.0, 0.82, KERB + 2.0, 0.05, shade(bank, 0.98));
            out(KERB + 0.8, 1.42, KERB + 0.8, 1.56, tape[span % 2]);
            if (i % 2 === 0) post(KERB + 0.8, 1.2, 0.4, 0.035, rgb('#e9e4d6'));
          }
          out(KERB + 2.0, 0.05, KERB + 4.2, -0.7, ground);
          continue;
        }
        // The kerb, red and white in 4 m steps, rising 8 cm to its outer edge; then a dark verge at the barrier's foot
        flat(0, 0.04, KERB, 0.12, VL ? rgb(VL.kerb[span % 2]) : span % 2 ? C.kerbRed : C.kerbWhite);
        flat(KERB, 0.12, KERB + 0.9, 0.05, verge);
        if (op || oq) face(edge(r => sd * (r.w / 2 + KERB + 0.9), 0.05, 0), edge(r => sd * (r.w / 2 + KERB + 0.9), 0.05, 1), edge(r => sd * (r.w / 2 + KERB + 0.9 + oq), 0.05, 1), edge(r => sd * (r.w / 2 + KERB + 0.9 + op), 0.05, 0), verge);
        // The barrier: a rail's inner face, its top and its back, and a post every 4 m (none along the hangar's front)
        const o = KERB + 0.15, col = span % 2 ? C.rail : C.railDark;
        if (!open && VL) {
          // The city's wall: concrete, 1.1 m tall, its inner face, its top, its back (profiles.js `walls`)
          out(o, 0.05, o, 1.1, rgb(VL.wall, span % 2 ? 1 : 0.94)); out(o, 1.1, o + 0.3, 1.1, rgb(VL.wallTop)); out(o + 0.3, 1.1, o + 0.3, 0.05, rgb(VL.wallBack));
        } else if (!open) {
          out(o, 0.42, o, 0.82, col); out(o, 0.82, o + 0.12, 0.82, shade(col, 1.1)); out(o + 0.12, 0.82, o + 0.12, 0.42, shade(col, 0.7));
          if (i % 2 === 0) post(o + 0.2, 0.42, 0.42, 0.07, C.post);
        }
        // A skirt of ground falling from behind the barrier: no gap between the road and the ground over the relief
        out(KERB + 0.9, 0.05, KERB + 4.2, -0.7, ground);
      }
    }
  }

  // The water: every stream's in the bed cut for it (under a bridge, under its deck too), and a ford's
  // across its road, foam where it meets the earth. A stream's water is laid on the ground's own grid, at
  // STREAM.level under the ground as it would be without its bed, in the same two triangles a cell as the
  // ground: it shows exactly where the bed is cut deeper than that, and its edge always meets the bank.
  // (Until 2026-12-02 it was a flat sheet at the road's height, 28 m by 180 m: where the ground fell away,
  // to the hills, to another stretch of road or between the grid's corners, it floated, up to 15 m up.)
  const waters = new Mesh();
  const blue = [...rgb(COLOURS.water), 0.78], deep = [...rgb(COLOURS.waterDeep), 0.86];
  const wet = (i, j) => [x0 + i * G, y0 + j * G, H[i][j] + B[i][j] - STREAM.level];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const under = (a, b) => B[a][b] > STREAM.level;
    if (!under(i, j) && !under(i + 1, j) && !under(i + 1, j + 1) && !under(i, j + 1)) continue;
    const col = (i + j) % 2 ? blue : deep;
    if (under(i, j) || under(i + 1, j) || under(i + 1, j + 1)) waters.tri(wet(i, j), wet(i + 1, j), wet(i + 1, j + 1), col);
    if (under(i, j) || under(i + 1, j + 1) || under(i, j + 1)) waters.tri(wet(i, j), wet(i + 1, j + 1), wet(i, j + 1), col);
  }

  // The island's lake (scenery.js waterOf): flat water at `shoreZ` over every cell of the ground's grid that
  // sinks under it, so its edge is where the ground meets it, all round the island; the sun's glitter on it
  if (water) {
    const rw = seeded(`${track.id}:water`);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      if (Math.min(H[i][j], H[i + 1][j], H[i + 1][j + 1], H[i][j + 1]) > shoreZ) continue;
      const x = x0 + i * G, y = y0 + j * G, deepness = Math.min(1, Math.max(0, (shoreZ - Math.max(H[i][j], H[i + 1][j + 1])) / 2.5));
      const col = [...rgb(deepness > 0.9 ? S.house.deep : S.house.water, 0.97 + 0.06 * rw()), 0.95];
      const q = [[x, y, shoreZ], [x + G, y, shoreZ], [x + G, y + G, shoreZ], [x, y + G, shoreZ]];
      // (none over the highway's trench where it passes by the shore: its walls hold the lake back)
      if (hw && hw.crosses(q)) { groundAround(waters, hw, [[q[0], q[1], q[2]], [q[0], q[2], q[3]]], col); continue; }
      waters.quad(...q, col);
      if (deepness > 0.9 && rw() < 0.18) {
        const gx = x + rw() * G, gy = y + rw() * G, w = 1.2 + rw() * 2.5;
        glows.quad([gx - w, gy - 0.12, shoreZ + 0.03], [gx + w, gy - 0.12, shoreZ + 0.03], [gx + w, gy + 0.12, shoreZ + 0.03], [gx - w, gy + 0.12, shoreZ + 0.03], [...rgb(S.house.shine), 0.55]);
      }
    }
  }
  // The lake (a `lakes` circuit, scenery.js lakeOf): a flat disc of water in the infield, a little under
  // its bank, with a ring of shallows and the sun's glitter on it; reeds round its shore
  if (lake) {
    const z0 = Math.min(...[0, 1, 2, 3, 4, 5, 6, 7].map(k => groundZ(lake.x + Math.cos(k) * lake.r, lake.y + Math.sin(k) * lake.r))) - 0.25;
    const ring = (r, z, col, col2) => { for (let k = 0; k < 40; k++) { const a0 = k / 40 * Math.PI * 2, a1 = (k + 1) / 40 * Math.PI * 2; waters.tri([lake.x, lake.y, z], [lake.x + Math.cos(a0) * r, lake.y + Math.sin(a0) * r, z], [lake.x + Math.cos(a1) * r, lake.y + Math.sin(a1) * r, z], k % 2 ? col : col2); } };
    ring(lake.r + 2, z0 - 0.02, [...rgb(VENUE_LOOK.lake.water), 0.9], [...rgb(VENUE_LOOK.lake.water, 1.04), 0.9]);
    ring(lake.r * 0.8, z0, [...rgb(VENUE_LOOK.lake.deep), 0.95], [...rgb(VENUE_LOOK.lake.deep, 1.05), 0.95]);
    const rl = seeded(`${track.id}:lake`);
    for (let k = 0; k < 26; k++) {
      const a = rl() * Math.PI * 2, d = rl() * lake.r * 0.7, gx = lake.x + Math.cos(a) * d, gy = lake.y + Math.sin(a) * d, w = 1.5 + rl() * 3;
      glows.quad([gx - w, gy - 0.15, z0 + 0.03], [gx + w, gy - 0.15, z0 + 0.03], [gx + w, gy + 0.15, z0 + 0.03], [gx - w, gy + 0.15, z0 + 0.03], [...rgb(VENUE_LOOK.lake.shine), 0.7]);
    }
    for (let k = 0; k < 90; k++) {
      const a = rl() * Math.PI * 2, d = lake.r + 1 + rl() * 3, rx = lake.x + Math.cos(a) * d, ry = lake.y + Math.sin(a) * d, m = at(rx, ry), zr = groundZ(rx, ry);
      m.tri([rx - 0.08, ry, zr], [rx + 0.08, ry, zr], [rx + (rl() - 0.5) * 0.3, ry + (rl() - 0.5) * 0.3, zr + 0.9 + rl() * 0.8], rgb(VENUE_LOOK.lake.reed, 0.9 + 0.2 * rl()));
    }
  }
  // The city's lamp posts (look.md §4.4): every LAMP.every m both sides behind the wall, an arm over the
  // road and a lamp that glows at night (in `glows`), with a pool of light on the road under it
  if (VL) for (let s0 = 6; s0 < track.length; s0 += LAMP.every) {
    const p = track.pts.reduce((a, q) => (Math.abs(q.s - s0) < Math.abs(a.s - s0) ? q : a));
    for (const sd of [-1, 1]) {
      if (opening(track, p.s, sd) || onDeck(p.s)) continue;
      const nxl = -Math.sin(p.h) * sd, nyl = Math.cos(p.h) * sd, o = p.w / 2 + KERB + 0.45 + LAMP.out, e = p.e || 0;
      const bx = p.x + nxl * o, by = p.y + nyl * o, m = at(bx, by), hx = p.x + nxl * (o - LAMP.arm), hy = p.y + nyl * (o - LAMP.arm);
      m.box(bx, by, e + LAMP.high / 2, 0.09, 0.09, LAMP.high / 2, p.h, rgb(VL.lampPost));
      m.box((bx + hx) / 2, (by + hy) / 2, e + LAMP.high, 0.06, LAMP.arm / 2, 0.05, p.h, rgb(VL.lampPost));
      glows.box(hx, hy, e + LAMP.high - 0.1, 0.22, 0.12, 0.05, p.h, [...rgb(VL.lamp), 1]);
      const pool = (r, a) => { for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI * 2, a1 = (k + 1) / 10 * Math.PI * 2; glows.tri([hx, hy, e + 0.07], [hx + Math.cos(a0) * r, hy + Math.sin(a0) * r, e + 0.07], [hx + Math.cos(a1) * r, hy + Math.sin(a1) * r, e + 0.07], [...rgb(VL.glow), a]); } };
      pool(3.2, 0.13);
    }
  }
  // The underpass (a city's `tunnels`): a road crossing over this one on a concrete deck, on pillars
  // behind the walls, its edge striped; the road under it in its shade
  for (const tn of track.tunnels || []) {
    const p = track.pts.reduce((a, q) => (Math.abs(q.s - tn.s) < Math.abs(a.s - tn.s) ? q : a)), T = VENUE_LOOK.tunnel;
    const e = p.e || 0, c = Math.cos(p.h), sn = Math.sin(p.h), half = p.w / 2 + KERB + 3, Z = 6.2, m = at(p.x, p.y);
    const P2 = (a, o, z) => [p.x + c * a - sn * o, p.y + sn * a + c * o, e + z];
    // The deck: across the road, `len` m along it, 1.2 m thick, its far ends running off as the road it carries
    const L = tn.len / 2, W = half + 60;
    m.quad(P2(-L, -W, Z), P2(-L, W, Z), P2(L, W, Z), P2(L, -W, Z), rgb(T.deck, 1.05));
    m.quad(P2(-L, W, Z - 1.2), P2(-L, -W, Z - 1.2), P2(L, -W, Z - 1.2), P2(L, W, Z - 1.2), rgb(T.side, 0.7));
    for (const a of [-L, L]) {
      const [q0, q1, q2, q3] = a < 0 ? [P2(a, W, Z - 1.2), P2(a, W, Z), P2(a, -W, Z), P2(a, -W, Z - 1.2)] : [P2(a, -W, Z - 1.2), P2(a, -W, Z), P2(a, W, Z), P2(a, W, Z - 1.2)];
      m.quad(q0, q1, q2, q3, rgb(T.side));
      for (let k = -W; k < W; k += 4) m.quad(...(a < 0 ? [P2(a - 0.01, k + 2, Z - 0.45), P2(a - 0.01, k + 2, Z - 0.15), P2(a - 0.01, k, Z - 0.15), P2(a - 0.01, k, Z - 0.45)] : [P2(a + 0.01, k, Z - 0.45), P2(a + 0.01, k, Z - 0.15), P2(a + 0.01, k + 2, Z - 0.15), P2(a + 0.01, k + 2, Z - 0.45)]), rgb(T.stripe));
    }
    // Its pillars, both sides behind the walls, and its parapets
    for (const sd of [-1, 1]) for (const a of [-L * 0.6, L * 0.6]) { const [px, py] = P2(a, sd * (half + 0.6), 0); m.box(px, py, e + (Z - 1.2) / 2, 0.7, 0.7, (Z - 1.2) / 2, p.h, rgb(T.pillar)); }
    for (const a of [-L, L]) { const [px, py] = P2(a, 0, 0); m.box(px, py, e + Z + 0.45, 0.15, W, 0.45, p.h, rgb(T.pillar, 1.1)); }
    // The shade under it, on the road
    glows.quad(P2(-L - 2, -p.w / 2, ROAD_TOP + 0.02), P2(-L - 2, p.w / 2, ROAD_TOP + 0.02), P2(L + 2, p.w / 2, ROAD_TOP + 0.02), P2(L + 2, -p.w / 2, ROAD_TOP + 0.02), [0, 0, 0.02, 0.45]);
  }

  // Tufts of grass behind the barrier, where the camera passes close: the detail that
  // gives the ground its scale (the owner, 2026-11-27: «más definición … al entorno»)
  const tuftCols = (S.trees ? [S.trees[0][1], S.trees[1][2], S.bush[1]] : [S.bush[0], S.bush[1], S.rock[0]]).map(c => rgb(c, wetK));
  const rt = seeded(`${track.id}:${settingName}:tufts`);
  // (the ground's skirt starts behind the rail, or behind the bank of a dirt road)
  const skirt0 = dirt ? 2.0 : 0.9;
  // How far (x, y) is from the edge of any road, m: none may land on another road where two pass close
  const offRoad = (x, y) => {
    const cx = Math.floor(x / 10), cy = Math.floor(y / 10);
    let best = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of fine.get(`${cx + i},${cy + j}`) || []) best = Math.min(best, Math.hypot(p.x - x, p.y - y) - p.w / 2);
    return best;
  };
  for (const P of roads) for (let i = 0; i < P.length; i += 2) {
    const p = P[i], nxp = -Math.sin(p.h), nyp = Math.cos(p.h);
    for (const side of [-1, 1]) {
      // Tufts in the grass beyond it: three or four blades leaning out
      for (let k = 0; k < 3; k++) {
        const d = p.w / 2 + KERB + skirt0 + 0.3 + Math.pow(rt(), 1.5) * 9, a = (rt() - 0.5) * 4, hgt = 0.25 + rt() * 0.35;
        const x = p.x + nxp * side * d + Math.cos(p.h) * a, y = p.y + nyp * side * d + Math.sin(p.h) * a;
        const m = at(x, y), col = tuftCols[Math.floor(rt() * tuftCols.length)], blades = 3 + Math.floor(rt() * 2), turn = rt() * 6;
        // On the skirt falling from the shoulder, or on the ground beyond it, whichever is higher
        const keep = offRoad(x, y) > KERB + skirt0 + 0.2 && !(pit && Math.hypot(x - pit.x, y - pit.y) < pit.len / 2 + 10) && !onDeck(p.s) && !onCulvert(p.s) && bed(x, y) < 0.2 && !water?.onBeach(x, y) && !hw?.cut(x, y, 0.3), skirt = (p.e || 0) + 0.05 - 0.75 * Math.min(1, Math.max(0, (d - p.w / 2 - KERB - skirt0) / (4.2 - skirt0)));
        const ez = Math.max(groundZ(x, y), d < p.w / 2 + KERB + 4.2 ? skirt : -Infinity);
        for (let b = 0; b < blades; b++) {
          const ang = turn + b * Math.PI * 2 / blades, lean = 0.12 + rt() * 0.12, wb = 0.05;
          const tip = [x + Math.cos(ang) * lean, y + Math.sin(ang) * lean, ez + hgt * (0.7 + rt() * 0.3)];
          m.sway = live ? { z0: ez, h: 0.6, k: 0.55 } : null;
          if (keep) m.tri([x - Math.sin(ang) * wb, y + Math.cos(ang) * wb, ez + 0.02], [x + Math.sin(ang) * wb, y - Math.cos(ang) * wb, ez + 0.02], tip, col);
          m.sway = null;
        }
      }
    }
  }

  // The ramps: a wedge up to its lip, read as a jump from far (until the rally turn it was a brown band
  // across the road that read as paint): white chevrons up its face, a yellow lip, striped cheeks, and a
  // post with an orange flag at each end of the lip. On a dirt road it is a mound of the road's own earth
  for (const r of track.ramps || []) {
    const m = at(r.x, r.y), c = Math.cos(r.h), s = Math.sin(r.h), e = elev(r.x, r.y);
    const P = (a, o, z) => [r.x + c * a - s * o, r.y + s * a + c * o, z + e];
    const top = 0.9, col = dirt ? rgb(S.bank, 1.25) : rgb(COLOURS.ramp), side = dirt ? rgb(S.bank, 0.85) : rgb(COLOURS.ramp, 0.7);
    const zAt = a => 0.05 + (top - 0.05) * (a + r.len) / r.len;
    m.quad(P(-r.len, -r.half, 0.05), P(0, -r.half, top), P(0, r.half, top), P(-r.len, r.half, 0.05), col);
    m.tri(P(-r.len, -r.half, 0.05), P(0, -r.half, 0.05), P(0, -r.half, top), side);
    m.tri(P(0, r.half, 0.05), P(-r.len, r.half, 0.05), P(0, r.half, top), side);
    m.quad(P(0, -r.half, 0.05), P(0, r.half, 0.05), P(0, r.half, top), P(0, -r.half, top), side);
    // The lip, and the chevrons pointing up the face (five across the road)
    m.quad(P(-0.4, -r.half, zAt(-0.4) + 0.02), P(0, -r.half, top + 0.02), P(0, r.half, top + 0.02), P(-0.4, r.half, zAt(-0.4) + 0.02), rgb(COLOURS.rampLip));
    const mark = rgb(COLOURS.rampMark);
    for (let k = -2; k <= 2; k++) {
      const o = k * r.half * 0.38, a0 = -r.len + 0.7, a1 = -1.0, w = 0.75, t = 0.9;
      const Z = a => zAt(a) + 0.02;
      m.quad(P(a0, o - w, Z(a0)), P(a1, o, Z(a1)), P(a1 - t, o, Z(a1 - t)), P(a0 - t + 0.9, o - w + 0.22, Z(a0 - t + 0.9)), mark);
      m.quad(P(a0, o + w, Z(a0)), P(a0 - t + 0.9, o + w - 0.22, Z(a0 - t + 0.9)), P(a1 - t, o, Z(a1 - t)), P(a1, o, Z(a1)), mark);
    }
    for (const sd of [-1, 1]) {
      const [fx, fy] = P(0, sd * (r.half + 0.5), 0);
      m.box(fx, fy, 1.5 + e, 0.05, 0.05, 1.5, r.h, rgb(COLOURS.post));
      m.box(fx - c * 0.45, fy - s * 0.45, 2.65 + e, 0.45, 0.02, 0.3, r.h, rgb(COLOURS.rampFlag));
    }
  }
  // Baked shadows: a dark disc on the ground, pushed away from the sun (the top-down offset, longer)
  const shadowCol = (() => { const m = S.shadow.match(/[\d.]+/g).map(Number); return [m[0] / 255, m[1] / 255, m[2] / 255, Math.min(0.5, m[3])]; })();
  const shadow = (m, x, y, r, len) => {
    const n = 8, cx = x + sunXY[0] * len, cy = y + sunXY[1] * len;
    // (in the realistic light the discs are apart: only where its real shadows do not reach)
    if (live) { const d = m.discs ||= new Mesh(); d.lift = m.lift; m = d; }
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      m.tri([cx, cy, 0.03], [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, 0.03], [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, 0.03], shadowCol);
    }
  };

  // The props, the crowds and the grandstands
  // Fans face the nearest point of the road (a coarse search: they stand a few metres from it)
  const face = (x, y) => {
    let best = Infinity, p = track.pts[0];
    for (let i = 0; i < track.pts.length; i += 2) { const q = track.pts[i], d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < best) { best = d; p = q; } }
    return Math.atan2(p.y - y, p.x - x);
  };
  // The fans and the grandstands' tiers are listed, not baked: they jump and cheer (cheer.js)
  const fans = [], rows = [];
  const ctx = { S, wetK, fine: live, shadow, face, trackId: track.id, z: 0, fans, rows, seats, newMesh: () => new Mesh(), glow: glows };
  // (nothing grows in a stream's bed: a tree standing in the water of a ford read as a mistake)
  // (and nothing in the highway's trench, nor at its edge, where it would hide the trench from the north face)
  const dryLand = it => !hw?.cut(it.x, it.y, (it.r || 1) + HIGHWAY.open) && (it.kind === 'fan' || it.kind === 'tent' || it.kind === 'van' || bed(it.x, it.y) < 0.3);
  // Each on the ground where it stands (the relief): built from 0 and lifted (Mesh.lift; a fan and a
  // tier take the lift of the mesh they were added with)
  const lifted = (m, x, y, add) => { m.lift = glows.lift = groundZ(x, y); add(m); m.lift = glows.lift = 0; };
  for (const it of [...cells.values()].flat()) if (dryLand(it)) lifted(at(it.x, it.y), it.x, it.y, m => addProp(m, it, ctx));
  // The island's highway (highway.js), under the circuit where it crosses it; the firs of the far shore, on dry land
  if (hw) {
    const xs = track.pts.map(p => p.x);
    highwayMesh(at, hw, { groundZ, offRoad, road: track.pts });
    for (const it of northFirs(hw, track.id, Math.min(...xs) - 300, Math.max(...xs) + 300)) if (hw.land(it.x, it.y) > 0.98 && groundZ(it.x, it.y) > shoreZ + 0.8) lifted(at(it.x, it.y), it.x, it.y, m => addProp(m, it, ctx));
  }

  // Chevron boards on the outside of the tight bends (pace notes of grade 2 and 1, notes.js): red boards
  // with white arrows pointing the way the road goes, facing the car that comes, clear of every prop
  const standing = [...cells.values()].flat().map(it => ({ x: it.x, y: it.y, r: it.r || 1 })).concat(stands.map(st => ({ x: st.x, y: st.y, r: 9 })));
  for (const b of chevronBoards(track)) {
    if (standing.some(o => Math.hypot(o.x - b.x, o.y - b.y) < o.r + 1.4) || offRoad(b.x, b.y) < 1.2) continue;
    lifted(at(b.x, b.y), b.x, b.y, m => addChevron(m, b));
  }
  for (const st of stands) lifted(at(st.x, st.y), st.x, st.y, m => addStand(m, st, ctx));
  // The pits at the road's own height, along its slope, their apron level with the road's surface where the
  // car rolls onto it and stops (until 2026-12-03 they stood flat on the ground at the hangar's middle, up to
  // 0.4 m off the road: the car parked on the apron with its wheels sunk into it, the owner)
  if (pit) {
    const pm = new Mesh(), m = at(pit.x, pit.y);
    addPit(pm, pit);
    for (let i = 0; i < pm.p.length; i += 3) m.p.push(pm.p[i], pm.p[i + 1], pm.p[i + 2] + pitZ(track, pit, pm.p[i], pm.p[i + 1]) - PIT_TOP);
    m.c.push(...pm.c);
  }

  for (const m of chunks.values()) m.mesh.lift = 0;
  // What could stand between the finish's camera and the car: the trees and bushes, as circles
  const tall = [...cells.values()].flat().filter(dryLand).filter(it => it.kind === 'tree' || it.kind === 'fir' || it.kind === 'dead' || it.kind === 'bush').map(it => ({ x: it.x, y: it.y, r: it.r }));
  // The banners, each on the ground where it stands
  const flags = (banners || []).filter(b => bed(b.x, b.y) < 0.2).map(b => ({ ...b, z: groundZ(b.x, b.y) }));
  return { groundZ, bed, streams, track, setting: settingName, S, sky, chunks: [...chunks.values()], fans, rows, seats: seats || [], stands, pit, marshal, tall, bufs: null, elev, waters, glows, lake, shoreZ: water ? shoreZ : null, water, highway: hw, banners: flags, dirt };
}

/** Where a chevron board stands: the outside of each bend of grade 2 or 1, every 12 m or so along it (not in the pits' opening). */
export const CHEVRON = { grade: 2, every: 12, out: 3.2 };
/**
 * What a guest on the ground stands on at pose `bp` of its crossing `plan` (flyby.js frogPlan): the road's top while
 * it is on the road, else the ground's own height there, as its mesh has it (the owner, 2026-12-09: the frog
 * floated over the dunes of Médanos del Alba, set at the car's height).
 */
export function guestFloor(world, plan, bp) {
  const off = Math.hypot(bp.x - plan.x, bp.y - plan.y);
  return off < (plan.w || 8) / 2 + TUNING.kerb ? plan.ground + ROAD_TOP : world.groundZ(bp.x, bp.y);
}

export function chevronBoards(track) {
  const P = track.pts, L = track.length, out = [];
  const pointAt = s => {
    s = track.loop ? ((s % L) + L) % L : Math.min(s, P.at(-1).s);
    let lo = 0, hi = P.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P[mid].s <= s) lo = mid; else hi = mid; }
    return P[lo];
  };
  for (const n of paceNotes(track)) {
    if (n.grade > CHEVRON.grade) continue;
    const len = n.end - n.s, k = Math.max(2, Math.round(len / CHEVRON.every) + 1);
    for (let i = 0; i < k; i++) {
      const p = pointAt(n.s + len * (i + 0.5) / k), side = n.dir === 'L' ? -1 : 1;   // the outside: away from the turn
      const d = p.w / 2 + CHEVRON.out;
      if (opening(track, p.s, side)) continue;   // none where the barrier opens onto the pits
      out.push({ x: p.x - Math.sin(p.h) * d * side, y: p.y + Math.cos(p.h) * d * side, h: p.h, dir: n.dir });
    }
  }
  return out;
}

/** A chevron board facing the car coming along heading `h`, its arrows pointing `dir` (into `m`, from the ground at 0). */
function addChevron(m, b) {
  const c = Math.cos(b.h), s = Math.sin(b.h), red = rgb(COLOURS.chevron), white = rgb(COLOURS.chevronMark), post = rgb(COLOURS.post);
  // Along the board: the driver's left; toward the driver: back along the road
  const lx = -s, ly = c, P = (u, v, f = 0) => [b.x + lx * u - c * f, b.y + ly * u - s * f, v];
  for (const u of [-0.55, 0.55]) m.box(b.x + lx * u + c * 0.06, b.y + ly * u + s * 0.06, 0.55, 0.06, 0.06, 0.55, b.h, post);
  m.box(b.x, b.y, 1.35, 0.05, 0.85, 0.4, b.h, red);
  const d = b.dir === 'L' ? 1 : -1, top = 1.66, mid = 1.35, bot = 1.04, f = 0.06;
  for (const cu of [-0.38, 0.38]) {
    const p1 = P(cu - d * 0.25, top, f), p2 = P(cu - d * 0.02, top, f), p3 = P(cu + d * 0.27, mid, f);
    const p4 = P(cu - d * 0.02, bot, f), p5 = P(cu - d * 0.25, bot, f), p6 = P(cu + d * 0.04, mid, f);
    // (a board for a right-hand bend is the left's mirrored, wound back so its arrows face the car too)
    if (d > 0) m.quad(p1, p2, p3, p6, white).quad(p6, p3, p4, p5, white);
    else m.quad(p6, p3, p2, p1, white).quad(p5, p4, p3, p6, white);
  }
}

/**
 * One gate: two posts and a banner across the road (the finish's is chequered), into `m`. The banner
 * hangs over the camera's way (GATE m up; 3.4 to 3.9 m until the rally turn: the camera, above it,
 * saw it as a yellow stripe lying across the road, which read as paint).
 */
const GATE = [7.3, 8.0];
function gateMesh(gt, finish, e = 0, m = new Mesh()) {
  const c = Math.cos(gt.h), s = Math.sin(gt.h);
  const P = (a, o, z) => [gt.x + c * a - s * o, gt.y + s * a + c * o, z + e];
  for (const o of [-gt.half - 0.3, gt.half + 0.3]) m.box(gt.x - s * o, gt.y + c * o, GATE[1] / 2 + e, 0.14, 0.14, GATE[1] / 2, gt.h, rgb(COLOURS.post));
  const o0 = -gt.half - 0.3, o1 = gt.half + 0.3, [z0, z1] = GATE;
  if (finish) {
    const n = 14;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const a0 = o0 + (o1 - o0) * i / n, a1 = o0 + (o1 - o0) * (i + 1) / n, zz0 = z0 + (z1 - z0) * j / 2, zz1 = z0 + (z1 - z0) * (j + 1) / 2;
      const col = rgb((i + j) % 2 ? COLOURS.chequerDark : COLOURS.chequerLight);
      m.quad(P(0, a0, zz0), P(0, a1, zz0), P(0, a1, zz1), P(0, a0, zz1), col);
      m.quad(P(0.02, a1, zz0), P(0.02, a0, zz0), P(0.02, a0, zz1), P(0.02, a1, zz1), col);
    }
  } else {
    const ban = rgb(COLOURS.gate);
    m.quad(P(0, o0, z0), P(0, o1, z0), P(0, o1, z1), P(0, o0, z1), ban);
    m.quad(P(0.02, o1, z0), P(0.02, o0, z0), P(0.02, o0, z1), P(0.02, o1, z1), ban);
  }
  return m;
}

/**
 * The brake lights' flare, in the car's frame, from the lights' own mesh (`brake`, car3d.js): a soft red halo
 * round each light, wider than it and just behind it, and a glow on the road behind the car (see-through).
 */
export function brakeFlare(brake) {
  const m = new Mesh(), p = brake.p;
  let x = Infinity, z0 = Infinity, z1 = -Infinity, yl = [Infinity, -Infinity], yr = [Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    x = Math.min(x, p[i]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]);
    const side = p[i + 1] < 0 ? yl : yr;
    side[0] = Math.min(side[0], p[i + 1]); side[1] = Math.max(side[1], p[i + 1]);
  }
  if (!Number.isFinite(x)) return m;
  const zc = (z0 + z1) / 2, red = rgb(COLOURS.brakeOn);
  for (const [a, b] of [yl, yr]) {
    const yc = (a + b) / 2, hw = (b - a) / 2;
    // Three layers, each wider and fainter, the core almost white-hot
    for (const [k, alpha, hot] of [[2.6, 0.22, 0], [1.7, 0.4, 0], [1.05, 0.85, 0.45]]) {
      const c = [red[0] + (1 - red[0]) * hot, red[1] + (1 - red[1]) * hot, red[2] + (1 - red[2]) * hot, alpha];
      const w = hw * k + 0.04 * k, h = (z1 - z0) / 2 * k + 0.03 * k, xx = x - 0.02;
      m.quad([xx, yc - w, zc - h], [xx, yc + w, zc - h], [xx, yc + w, zc + h], [xx, yc - w, zc + h], c);
      m.quad([xx, yc - w, zc - h], [xx, yc - w, zc + h], [xx, yc + w, zc + h], [xx, yc + w, zc - h], c);
    }
  }
  // The glow on the road behind: a fan from the bumper, fading out 2.5 m back
  const zr = AXLE_Z - TYRE_R + 0.03, half = Math.max(yr[1], -yl[0]) + 0.2;
  for (let k = 0; k < 6; k++) {
    const t0 = k / 6, t1 = (k + 1) / 6, a = 0.32 * (1 - t0);
    const x0 = x - t0 * 2.5, x1 = x - t1 * 2.5, w0 = half * (1 + t0 * 0.4), w1 = half * (1 + t1 * 0.4);
    m.quad([x0, -w0, zr], [x0, w0, zr], [x1, w1, zr], [x1, -w1, zr], [...red, a]);
  }
  return m;
}

/**
 * The headlights' beams, in the car's frame, from the lights' mesh (`lights`, car3d.js; only its two
 * headlights, low in the nose, not the roof pod): a warm halo round each lens and a pool of light on the
 * road ahead, drawn at night only and only on the player's car (the owner, 2026-12-05: «cuando el circuito
 * es de noche, agrégale luces frontales al auto. No es necesario que le agregues luces a los fantasmas»).
 */
export function headFlare(lights) {
  const m = new Mesh(), p = lights.p;
  let x = -Infinity, z0 = Infinity, z1 = -Infinity, yl = [Infinity, -Infinity], yr = [Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    if (p[i + 2] > 0.8 || Math.abs(p[i + 1]) < 0.3) continue;
    x = Math.max(x, p[i]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]);
    const side = p[i + 1] < 0 ? yl : yr;
    side[0] = Math.min(side[0], p[i + 1]); side[1] = Math.max(side[1], p[i + 1]);
  }
  if (!Number.isFinite(x) || !Number.isFinite(yl[0]) || !Number.isFinite(yr[0])) return m;
  const zc = (z0 + z1) / 2, warm = [1, 0.95, 0.78];
  for (const [a, b] of [yl, yr]) {
    const yc = (a + b) / 2, hw = (b - a) / 2;
    for (const [k, alpha] of [[2.4, 0.2], [1.6, 0.38], [1.05, 0.8]]) {
      const w = hw * k + 0.04 * k, h = (z1 - z0) / 2 * k + 0.03 * k, xx = x + 0.02;
      m.quad([xx, yc - w, zc - h], [xx, yc + w, zc - h], [xx, yc + w, zc + h], [xx, yc - w, zc + h], [...warm, alpha]);
      m.quad([xx, yc - w, zc - h], [xx, yc - w, zc + h], [xx, yc + w, zc + h], [xx, yc + w, zc - h], [...warm, alpha]);
    }
  }
  // The beams on the road: a wide fan from the bumper, 18 m long, in cells so it fades softly ahead and
  // to each side (brightest in the middle, nothing at its edges) and stays see-through over the road
  const zr = AXLE_Z - TYRE_R + 0.05, half = Math.max(yr[1], -yl[0]), N = 20, M = 12, L = 18;
  const along = t => Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.06)) ** 0.7 * (1 - t * 0.4);
  const across = u => (1 - Math.abs(u)) ** 1.1;
  for (let k = 0; k < N; k++) {
    const t0 = k / N, t1 = (k + 1) / N, tm = (t0 + t1) / 2;
    const x0 = x + t0 * L, x1 = x + t1 * L, w0 = half * (1.3 + t0 * 9), w1 = half * (1.3 + t1 * 9);
    for (let j = 0; j < M; j++) {
      const u0 = -1 + 2 * j / M, u1 = -1 + 2 * (j + 1) / M, a = 0.26 * along(tm) * across((u0 + u1) / 2);
      if (a < 0.004) continue;
      const p00 = [x0, u0 * w0, zr], p01 = [x0, u1 * w0, zr], p10 = [x1, u0 * w1, zr], p11 = [x1, u1 * w1, zr];
      m.quad(p00, p10, p11, p01, [...warm, a]);
      m.quad(p00, p01, p11, p10, [...warm, a]);
    }
  }
  return m;
}

/* ---------------- The scene ---------------- */
/** The scene on `canvas`; with `real` (the module realism.js, lab `drift-realism`) lit as it says, at the quality `pace` allows. */
export function escena3d(canvas, { real = null, pace = null } = {}) {
  // Aletazo's bird, once a race (flyby.js): when it starts (race s), its plan once started
  let guests = { g: null, list: [] };
  const BIRD = { body: rgb('#ffd23f'), belly: rgb('#ff9a1a'), beak: rgb('#ff7a1a'), tail: rgb('#ff2e88'), wing: rgb('#2ee6d6'), eye: [1, 1, 1] };
  const FROG = { head: rgb('#5de65a'), leg: rgb('#2eb840'), arm: rgb('#46d654'), shirt: rgb('#2563eb'), band: rgb('#60a5fa'), eye: [1, 1, 1], pupil: rgb('#150726'), cheek: rgb('#ff76a8') };
  let world = null, carBufs = null, carKey = '', gateBufs = null, dyn = null, fanBufs = null, fanKey = '', crewBufs = null, pitFanBufs = null, crewColour = '', flagBufs = null, pickBufs = null, ghostBufs = null, bannerBufs = null, waterBuf = null, glowBuf = null, cheerRun = null, cheerOff = 0, back = null, trafficBufs = null;
  const cars = [], TM = mat4.create();
  const crowd = cheer();
  let R = null;
  const base = renderer(canvas, { two: !!real,
    lost: () => { back = null; world = null; carBufs = null; gateBufs = null; dyn = null; fanBufs = null; fanKey = ''; crewBufs = null; pitFanBufs = null; flagBufs = null; pickBufs = null; ghostBufs = null; bannerBufs = null; waterBuf = null; glowBuf = null; trafficBufs = null; },
    restored: () => { folk = undefined; R?.setup?.(); },
  });
  if (!base) return null;
  // (a phone whose shaders do not build plays with the plain light)
  try { R = real ? real.realistic(base, canvas) : base; } catch (_) { real = null; R = base; }
  let rush = 0, tierNow = null;
  /** A mesh for people: of rounded parts in the realistic light. */
  /** The crowd of articulated people (people.js), or null: the plain light, or a phone without instancing. */
  let folk;
  const people = () => (folk === undefined ? (folk = real ? real.folk(R) : null) : folk);
  /** Who stands near, each moved on by `dt`: the fans, the grandstands' and those who hold the banners. */
  function gather(eye, ca, sa, x, y, t, dt, still) {
    const out = [], style = world.S.crowd, all = (list, reach, stand) => {
      for (const f of list) {
        const dx = f.x - eye[0], dy = f.y - eye[1], d = Math.hypot(dx, dy);
        if (d > reach || (d > 20 && (dx * ca + dy * sa) / d < 0) || (!stand && !f.arms && !crowd.shown(f))) continue;
        const p = f.who ||= Object.assign(real.dress(f.v, f.ph || 0, style, { stand }), f.arms ? { hold: 0, temper: 'waves', arms: true } : {});
        real.act(p, { t, to: wrap(Math.atan2(y - f.y, x - f.x) - f.h), d: Math.hypot(x - f.x, y - f.y), hype: f.crowd?.hype || 0, duck: f.crowd?.duck > 0, still }, dt);
        out.push({ p, x: f.x, y: f.y, z: f.z, h: f.h, d });
      }
    };
    all(world.fans, real.REACH, false); all(world.seats, real.STAND_REACH, true);
    world.holders ||= world.banners.flatMap((b, i) => [-1, 1].map(s => { const a = -0.34, l = s * (BANNER.len / 2 - 0.12), c = Math.cos(b.h), q = Math.sin(b.h); return { x: b.x + c * a - q * l, y: b.y + q * a + c * l, z: b.z, h: b.h, v: (i * 5 + s + 9) & 31, ph: i + s * 0.4, arms: true }; }));
    all(world.holders, real.REACH, false);
    return out;
  }
  const rounded = () => { const m = new Mesh(); if (real) m.round = 1; return m; };
  let W = 0, H = 0, dpr = 1, lastNow = 0;
  // One name label per ghost (the rivals race three: rivals.js)
  const labels = [], labelAt = i => (labels[i] ||= ghostLabel(canvas));
  /** The forward speed (m/s along the nose) above which the camera follows the travel. */
  const CAM_FORWARD = 1;
  const cam = { a: Math.PI / 2, ready: false, x: 0, y: 0, z: 0, fov: CAM.fov };
  const springs = real ? real.suspension() : null, pose = { air: 0, run: 0, across: 0, roll: 0, pitch: 0, heave: 0, lastVf: 0, lastVs: 0, spin: 0, grade: 0 };
  const vp = mat4.create(), proj = mat4.create(), view = mat4.create(), M = mat4.create(), MW = mat4.create(), MF = mat4.create();
  // Tyre tracks: a ring of segments [x1, y1, x2, y2]; dust, sparks and smoke: fixed pools
  const marks = new Float32Array(TRACKS * 4), markZ = new Float32Array(TRACKS);
  // (where the car's middle was drawn last, for `carAt`)
  let shownAt = null;
  let head = 0, count = 0, prevRear = null, lastG = null, lastCar = null, seenTouches = 0, owed = 0, scrapeOwed = 0;
  const puffs = Array.from({ length: DUST }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 1, life: 1, r: 1, col: null }));
  const bits = Array.from({ length: BITS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 1, life: 1, r: 0.15, col: null }));
  let nextPuff = 0, nextBit = 0, sparkOwed = 0;
  // The turbo's reward: `kick` (1 at the moment it fires, easing to 0) widens the view and pulls the
  // camera back as the car leaps away; `lastBoost` sees it fire (the scene reads the state, not events)
  let kick = 0, kickLevel = 0, lastBoost = 0, trailOwed = 0;
  // The race's weather (weather.js): rolled at each new race, the look only; its rain round the camera
  let weather = 'clear', hour = hourOf();
  const drops = Array.from({ length: 220 }, () => ({ x: 0, y: 0, z: -1e9 }));

  function resize() {
    // (its laid-out size, not its box on the screen: a race drawn on its side, orient.js, has them swapped)
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(real ? real.TIERS[pace.tier].scale : MAX_DPR, globalThis.devicePixelRatio || 1);
    tierNow = pace?.tier;
    W = Math.max(1, canvas.clientWidth || r.width); H = Math.max(1, canvas.clientHeight || r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  resize();

  /** The far backdrop (backdrop.js) at the player's hour: the volcano ahead of a stage, anywhere round a circuit. */
  function backOf(track, setting, hour) {
    const end = track.pts.at(-1), ahead = track.loop ? null : Math.atan2(end.y - track.pts[0].y, end.x - track.pts[0].x);
    const bd = backdrop({ setting, seed: track.id, far: SKY[setting].fog[1] + 40, ahead, hour });
    return { solid: R.buffer(bd.solid), glow: R.buffer(bd.glow), haze: R.buffer(bd.haze), clouds: R.buffer(bd.clouds), peaks: bd.peaks, volcano: bd.volcano, m: mat4.create(), hour };
  }

  function settle(track, hour) {
    const setting = settingOf(track);
    if (world && world.track === track && world.setting === setting) {
      // (the same world at another hour: only its backdrop is built again)
      if (back && back.hour !== hour) { ['solid', 'glow', 'haze', 'clouds'].forEach(k => R.free(back[k])); back = backOf(track, setting, hour); }
      return world;
    }
    if (world) { world.chunks.forEach(c => { R.free(c.buf); R.free(c.discs); }); world.rows.forEach(r => { R.free(r.calm); R.free(r.up); }); if (waterBuf) R.free(waterBuf); if (glowBuf) R.free(glowBuf); }
    if (back) ['solid', 'glow', 'haze', 'clouds'].forEach(k => R.free(back[k]));
    world = buildWorld(track, setting, real ? real.ROAD_MARK : 1, !!real, people() ? [] : null);
    // The far backdrop (backdrop.js): the volcano ahead of a stage, anywhere round a circuit
    back = backOf(track, setting, hour);
    for (const c of world.chunks) { c.buf = R.buffer(c.mesh); c.discs = c.mesh.discs ? R.buffer(c.mesh.discs) : null; c.mesh = null; }
    waterBuf = world.waters.count ? R.buffer(world.waters) : null; world.waters = null;
    glowBuf = world.glows.count ? R.buffer(world.glows) : null; world.glows = null;
    for (const r of world.rows) { r.calm = R.buffer(r.calm); r.up = R.buffer(r.up); }
    crowd.setup(world.fans, world.stands);
    // Every fan variant, calm and cheering: 32 × 2 small meshes drawn where each fan stands
    // The pit crew (calm, cheering) and the flag marshal (at rest, then 12 steps of a swing)
    crewParts();
    if (!pickBufs) pickBufs = { arch: R.buffer(archMesh(new Mesh())) };
    if (!flagBufs) flagBufs = [R.buffer(marshalMesh(new Mesh(), null)), ...Array.from({ length: FLAG_STEPS }, (_, i) => R.buffer(marshalMesh(new Mesh(), i / FLAG_STEPS)))];
    // (dressed as the setting dresses its people, scenery.js `crowd`: made again when the setting changes;
    // calm, cheering, and ducking when the car hits the barrier in front of them)
    if (!fanBufs || fanKey !== setting) {
      fanBufs?.forEach(set => set.forEach(b => R.free(b)));
      fanKey = setting;
      fanBufs = Array.from({ length: 32 }, (_, v) => (real ? [false, true, 'duck', 'clap'] : [false, true, 'duck']).map(st => R.buffer(personMesh(rounded(), v, st, world.S.crowd))));
    }
    // The ghosts' cars: the player's shape in the colour each driver raced in (livery.js ghostColour; pale
    // until 2026-12-02), every paint built here with the world, not in the race's first frames; see-through,
    // so none reads as the player's own car
    // (the plain ones; a ghost in a design gets its car the first time it is drawn: ghostCar)
    ghostBufs ||= Object.fromEntries(Object.keys(PAINTS).map(c => [ghostCarKey(c, 'plain'), Object.fromEntries(Object.entries(carMeshes({ colour: c, number: 0, name: '' })).map(([k, m]) => [k, R.buffer(m)]))]));
    gateBufs?.forEach(b => R.free(b));
    gateBufs = track.gates.map((gt, i) => R.buffer(gateMesh(gt, i === track.gates.length - 1, track.pts[gt.i]?.e || 0)));
    carParts();
    if (!dyn) dyn = { marks: R.buffer(null, true), parts: R.buffer(null, true), confetti: R.buffer(null, true), pads: R.buffer(null, true) };
    return world;
  }

  /**
   * Where the finish's camera ends, as an angle round the car's stop in the pits: across the road and
   * ahead of it, the first of a few angles whose view of the stop no tree or bush stands in.
   */
  function finishView(pit) {
    const { x, y } = pit.stop, R = 10.5;
    let best = null, most = -Infinity;
    for (const t of [1.15, 0.9, 1.4, 0.65, 1.7, 2]) {
      const a = pit.h - pit.side * t, ex = x + Math.cos(a) * R, ey = y + Math.sin(a) * R;
      // The nearest a tree's crown comes to the line from the camera to the car
      let clear = Infinity;
      for (const it of world.tall) {
        if (Math.abs(it.x - x) > R + 6 || Math.abs(it.y - y) > R + 6) continue;
        const dx = x - ex, dy = y - ey, u = Math.max(0, Math.min(1, ((it.x - ex) * dx + (it.y - ey) * dy) / (dx * dx + dy * dy)));
        clear = Math.min(clear, Math.hypot(ex + dx * u - it.x, ey + dy * u - it.y) - it.r);
      }
      if (clear > 0.8) return a;
      if (clear > most) { most = clear; best = a; }
    }
    return best;
  }

  /** The pit crew's buffers (calm, cheering), in the player's car's colour: made again when it changes (livery.js). */
  /** A ghost's car in its colour and design, built once and kept with the plain ones (made again when the GL context is). */
  function ghostCar(colour, pattern, co) {
    const k = ghostCarKey(colour, pattern, co);
    return ghostBufs[k] ||= Object.fromEntries(Object.entries(carMeshes({ colour, number: 0, name: '', pattern, co })).map(([n, m]) => [n, R.buffer(m)]));
  }
  function crewParts() {
    const c = PAINTS[livery().colour] || PAINTS.pink;
    if (crewBufs && crewColour === c) return;
    crewBufs?.forEach(pair => pair.forEach(b => R.free(b)));
    pitFanBufs?.forEach(pair => pair.forEach(b => R.free(b)));
    crewColour = c;
    crewBufs = Array.from({ length: 5 }, (_, v) => [R.buffer(crewMesh(rounded(), v, false, c)), R.buffer(crewMesh(rounded(), v, true, c))]);
    pitFanBufs = Array.from({ length: 2 }, (_, v) => [R.buffer(pitFanMesh(rounded(), v, false, c)), R.buffer(pitFanMesh(rounded(), v, true, c))]);
  }
  /** The car's buffers, made again when the player picks another colour or number (livery.js). */
  function carParts() {
    const lv = livery();
    if (carBufs && carKey === liveryKey(lv)) return;
    if (carBufs) Object.values(carBufs).forEach(b => R.free(b));
    carKey = liveryKey(lv);
    const parts = carMeshes(lv);
    if (real) for (const k of ['body', 'glass', 'trim', 'wheelFront', 'wheelBack']) parts[k].weld(38);
    carBufs = Object.fromEntries(Object.entries(parts).map(([k, m]) => [k, R.buffer(m)]));
    carBufs.flare = R.buffer(brakeFlare(parts.brake));
    carBufs.beams = R.buffer(headFlare(parts.lights));
    // The crowd's banners carry what the car carries, the profile's flag and name, each with its own cheer
    // (rules.js `cheers`, in the page's language; props3d.js)
    bannerBufs?.forEach(b => R.free(b));
    const cheers = (LOCALES[getLang()] || LOCALES.es).ui.cheers;
    bannerBufs = cheers.map((c, i) => R.buffer(bannerMesh(new Mesh(), lv, c, i, !people())));
  }

  function draw(g, alpha = 0, viewOpts = {}, ghost = null) {
    if (!W || !H || R.lost) return;
    const now = globalThis.performance?.now() ?? 0;
    const dt = Math.min(0.1, lastNow ? (now - lastNow) / 1000 : 0);
    // (how the phone keeps up says how much of the realistic light it gets: realism.js)
    const style = real && real.TIERS[g.mode === 'play' && lastNow ? pace.frame(now - lastNow) : pace.tier];
    if (real && pace.tier !== tierNow) resize();
    lastNow = now;
    // The hour by the player's clock (daylight.js), read at each new race; the 🔧 panel can pick one to look at
    if (g !== lastG) hour = HOURS[viewOpts.hour] ? viewOpts.hour : hourOf();
    const car = g.car, { S, sky: base } = settle(g.track, hour);
    carParts(); crewParts();
    if (g !== lastG) {
      lastG = g; weather = rollWeather(viewOpts.weather); drops.forEach(d => { d.z = -1e9; }); head = 0; count = 0; prevRear = null; lastCar = null; cam.ready = false;
      seenTouches = g.touches || 0;
      for (const p of [...puffs, ...bits]) p.age = p.life;
      crowd.reset(g.touches || 0);
      springs?.reset(); pose.air = pose.across = pose.along = 0;
    }
    const sky = weatherSky(hourSky(base, hour), weather), WX = WEATHERS[weather];
    const x = car.px + (car.x - car.px) * alpha, y = car.py + (car.y - car.py) * alpha;
    const h = car.ph + wrap(car.h - car.ph) * alpha;
    const c = Math.cos(h), s = Math.sin(h);
    const z = Math.max(0, car.z || 0);
    // The last lap, for the crowd (cheer.js): a circuit's last, or the last third of a road from A to B
    const final = lastStretch(g);
    crowd.update({ x, y, vx: car.vx, vy: car.vy, drifting: !!car.drifting && g.mode === 'play', touches: g.touches || 0, final, colour: PAINTS[livery().colour] || PAINTS.pink }, dt, quiet());
    // The ground under the car (relief.js), and its slope along the car's nose
    const ge = car.e || 0, rp = g.track.pts[g.idx] || g.track.pts[0];
    const slopeA = z > 0 ? 0 : Math.atan((rp.g || 0) * Math.cos(h - rp.h));
    if (dt > 0) pose.grade += (slopeA - pose.grade) * (1 - Math.exp(-dt / 0.08)); else pose.grade = slopeA;

    // The body leans: it rolls out of a turn and pitches under braking, a few degrees, eased
    const vf = car.vx * c + car.vy * s, vs = -car.vx * s + car.vy * c;
    if (dt > 0) {
      const af = (vf - pose.lastVf) / dt, yawRate = car.speed > 1 ? (vf * (car.steer || 0)) : 0;
      const k = 1 - Math.exp(-dt / 0.18);
      // Turning right (steer +1) the body rolls onto its left side: a negative roll
      pose.roll += (Math.max(-0.07, Math.min(0.07, -yawRate * 0.0018)) - pose.roll) * k;
      pose.pitch += (Math.max(-0.05, Math.min(0.05, -af * 0.004)) - pose.pitch) * k;
      if (springs) {
        // (what the engine's turn asks of the tyres, m/s²; its steps are even, a frame's own difference is not)
        pose.across += ((car.turn || 0) * (car.v || 0) - pose.across) * (1 - Math.exp(-dt / 0.06));
        pose.along = (pose.along || 0) + (af - (pose.along || 0)) * (1 - Math.exp(-dt / 0.06)); pose.run += car.speed * dt;
        springs.step(dt, { along: pose.along, across: pose.across, kerb: car.surface === 'kerb' && !(z > 0) && car.speed > 6, run: pose.run, land: pose.air > 0 && !(z > 0) ? pose.air : 0, still: quiet() });
        pose.air = z > 0 ? Math.max(0.01, -(car.vz || 0)) : 0;
        pose.roll = springs.roll; pose.pitch = springs.pitch; pose.heave = springs.heave;
      }
    }
    pose.lastVf = vf; pose.lastVs = vs;
    // The wheels turn as the car runs, and spin faster than it moves when it pulls away hard
    if (dt > 0) {
      const pull = (car.throttle || 0) * Math.max(0, 1 - car.speed / 15) * 22;
      pose.spin = (pose.spin + (vf / 0.36 + pull) * dt) % (Math.PI * 2);
    }

    // The camera: the direction of travel, eased; behind and above, looking ahead of the car. It follows
    // only while the car goes forward (FORWARD m/s along its nose): stopping, standing, backing up or
    // sliding sideways it holds still, never turning with the car or swinging to where it slides (the
    // owner, 2026-11-27 and 2026-11-29: «presionar hacia abajo por un tiempo extendido significa andar en
    // reversa. Esto no debe cambiar el ángulo de la cámara»; below 2 m/s it used to turn to the nose, and
    // a slide while backing up swung it round)
    const travel = car.speed > 2 ? Math.atan2(car.vy, car.vx) : h;
    const k = cam.ready ? 1 - Math.exp(-dt / (CAM.ease * (quiet() ? 2 : 1))) : 1;
    if (!cam.ready) cam.a = h;
    else if (vf > CAM_FORWARD) cam.a = wrap(cam.a + wrap(travel - cam.a) * k);
    // Up and down with the road (half a jump's height), never under the ground behind the car
    const tz = ge + z * 0.5;
    cam.z = cam.ready ? cam.z + (tz - cam.z) * Math.min(1, k * 2) : tz;
    // The field of view opens with speed (half as much with reduced motion), eased over about a second
    const fovWant = CAM.fov + (CAM.fovFast - CAM.fov) * Math.min(1, Math.max(0, vf) / CAM.fovSpeed) * (quiet() ? 0.5 : 1);
    cam.fov = cam.ready ? cam.fov + (fovWant - cam.fov) * (1 - Math.exp(-dt / 0.8)) : fovWant;
    // The turbo's kick on top: the view opens 5°, 8° or 12° at once and settles (half with reduced motion)
    cam.ready = true;
    let eye, target;
    const pit = world.pit;
    if (g.mode === 'done' && pit) {
      // After the finish (finale.js): the camera swings round the car, slowly, from behind it to across
      // the road, ahead of it, lower, looking at the car with the pits' crew behind it
      // It turns as the car comes in to the pits (the last SWING_M m), never faster than over SWING s
      cam.fin ||= { u: 0, a1: finishView(pit) };
      const want = smooth(0, 1, 1 - left(g, pit) / SWING_M);
      cam.fin.u = Math.min(want, cam.fin.u + dt / SWING);
      const u = smooth(0, 1, cam.fin.u);
      const a0 = cam.a + Math.PI, a1 = cam.fin.a1;
      const a = a0 + wrap(a1 - a0) * u, r = CAM.back + (10.5 - CAM.back) * u, up = CAM.up + (3 - CAM.up) * u;
      const ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r;
      eye = [ex, ey, Math.max(up + cam.z, world.elev(ex, ey) + 1.4)];
      // From ahead of the car to the car itself, a little toward the pits
      const nx = -Math.sin(pit.h) * pit.side, ny = Math.cos(pit.h) * pit.side;
      const lookAt = CAM.look * (1 - u);
      target = [x + Math.cos(cam.a) * lookAt + nx * 2.5 * u, y + Math.sin(cam.a) * lookAt + ny * 2.5 * u, 0.6 + 0.5 * u + cam.z];
    } else {
      cam.fin = null;
      // The car leaps away from the camera when the turbo fires, and the camera catches up
      const back = CAM.back + kick * kick * kickLevel * 0.9 * (quiet() ? 0 : 1);
      const ca0 = Math.cos(cam.a), sa0 = Math.sin(cam.a), ex = x - ca0 * back, ey = y - sa0 * back;
      eye = [ex, ey, Math.max(CAM.up + cam.z, world.elev(ex, ey) + 1.6)];
      target = [x + ca0 * CAM.look, y + sa0 * CAM.look, 0.4 + cam.z];
    }
    // Where the camera looks, flat: what is behind it is not drawn
    const look = Math.atan2(target[1] - eye[1], target[0] - eye[0]), ca = Math.cos(look), sa = Math.sin(look);
    const punch = kick * kick * [0, 5, 8, 12][kickLevel] * Math.PI / 180 * (quiet() ? 0.5 : 1);
    mat4.perspective(proj, cam.fov + punch, W / H, 1, base.fog[1] + 40);
    // The car raised up the screen by `carUp` % (the panel; tuning.js): the picture slides up, the camera's
    // angle stays, the sky gives way and the thumb rests under the car (the owner, 2026-12-03)
    // As the race ends (as the finish's camera turns, `fin` 0 → 1) the finish's table takes its place
    // (style.css): on a wide screen at the left, so the picture slides right (SIDE_SHIFT of its width);
    // upright, over the middle, so the raise eases out and the picture slides down (DROP of its height):
    // the car by the pits stays in sight under it (with the raise it stood behind the table)
    const fin = cam.fin ? smooth(0, 1, cam.fin.u) : 0, wide = W / H > WIDE;
    proj[9] = -2 * Math.min(0.3, Math.max(0, (viewOpts.carUp || 0) / 100)) * (1 - fin) + (wide ? 0 : 2 * DROP * fin);
    proj[8] = wide ? -2 * SIDE_SHIFT * fin : 0;
    mat4.lookAt(view, eye, target, [0, 0, 1]);
    mat4.multiply(vp, proj, view);
    // (and the car kept in the frame as the finish's camera turns: upright the screen is narrow, and the car
    // rolling to the pits ran out of it for a second and a half; the picture slides after it, as far as it
    // left the band, so it follows the car's own smooth path)
    if (fin > 0) {
      const w = vp[3] * x + vp[7] * y + vp[11] * (ge + 0.8) + vp[15], nx = (vp[0] * x + vp[4] * y + vp[8] * (ge + 0.8) + vp[12]) / w;
      const [lo, hi] = wide ? KEEP_WIDE : KEEP_UPRIGHT, out = nx - Math.min(hi, Math.max(lo, nx));
      if (out) { proj[8] += out; mat4.multiply(vp, proj, view); }
    }
    shownAt = [x, y, ge + z + 0.8];

    // What the car leaves: tyre tracks while it slides or brakes hard, dust from loose ground
    const moved = !lastCar || lastCar.x !== car.x || lastCar.y !== car.y;
    lastCar = { x: car.x, y: car.y };
    const rear = [-1, 1].map(side => [x - c * CAR_L * 0.3 - s * side * CAR_W * 0.42, y - s * CAR_L * 0.3 + c * side * CAR_W * 0.42]);
    if (moved) {
      const marking = (car.slip > MARK_SLIP || (car.brake > 0.6 && car.speed > 4)) && !(z > 0);
      if (marking && prevRear) {
        for (let w = 0; w < 2; w++) {
          const o = head * 4;
          marks[o] = prevRear[w][0]; marks[o + 1] = prevRear[w][1]; marks[o + 2] = rear[w][0]; marks[o + 3] = rear[w][1]; markZ[head] = ge;
          head = (head + 1) % TRACKS; count = Math.min(TRACKS, count + 1);
        }
      }
      prevRear = marking ? rear : null;
      // Smoke from the rear tyres in a drift (white, low: the camera is behind the car, and smoke
      // between them would hide it); a little dust from a wheel on the kerb
      // On a dirt road it is dust, the road's own colour, and it never stops: a thin trail at speed, a cloud
      // in a drift (the rally turn: on tarmac a drift showed little; on earth it is seen from far)
      const dirt = world.dirt, onGround = !(z > 0);
      const smoking = !!car.drifting && onGround, kerb = car.surface === 'kerb' && onGround && car.speed > 6;
      const trail = dirt && onGround && !smoking && car.speed > 12;
      // How tight the turn is (`bend`, 0 straight to 1 all the tyres hold): a wide sweeper raises a little,
      // a hairpin a cloud, more puffs, bigger, thrown back off the rear wheels; a drift's puff lives 1.1 s at
      // most (it was 2.5: the puffs stack, so the screen stays white until the last one dies; the owner,
      // 2026-12-06: the cloud that covers the screen stays, but short)
      const bend = Math.min(1, Math.abs(car.turn || 0) / Math.max(mostTurn(car, car.speed), 1e-3)) ** 1.3;
      const more = 0.25 + 2.75 * bend, big = 0.7 + 1.1 * bend, fling = 1.5 + 7 * bend;
      let rate = smoking ? (dirt ? 85 : 70) * more : kerb ? (dirt ? 30 : 14) : trail ? 22 * Math.min(1, car.speed / 40) * (0.4 + 2.6 * bend) : 0;
      const thin = smoking ? DRIFT_DUST[g.driftLevel || 0] ?? 1 : 1;
      rate *= thin;
      if (quiet()) rate /= 2;
      owed += rate * dt;
      const dustCol = S.dust.map(v => v / 255);
      while (owed >= 1) {
        owed -= 1;
        const p = puffs[nextPuff]; nextPuff = (nextPuff + 1) % DUST;
        const [rwx, rwy] = rear[nextPuff % 2];
        // each puff a little off the tyre, turned its own way: no row of identical tiles
        const wx = rwx + (Math.random() - 0.5) * 0.5, wy = rwy + (Math.random() - 0.5) * 0.5;
        p.spin = Math.random() * Math.PI * 2; p.fire = false;
        if (smoking && dirt) Object.assign(p, { x: wx, y: wy, z: 0.15 + ge, vx: car.vx * 0.12 - c * fling + (Math.random() - 0.5) * 3, vy: car.vy * 0.12 - s * fling + (Math.random() - 0.5) * 3, vz: 0.4 + Math.random() * 0.7 * big, age: 0, life: (0.7 + Math.random() * 0.4) * (0.8 + 0.2 * bend), r: (0.4 + Math.random() * 0.3) * big, col: dustCol, alpha: (0.35 + 0.3 * bend) * SMOKE_OPACITY * (0.5 + 0.5 * thin), grow: 5 * big });
        else if (trail && !kerb) Object.assign(p, { x: wx, y: wy, z: 0.15 + ge, vx: car.vx * 0.1 - c * fling * 0.6 + (Math.random() - 0.5) * 1.5, vy: car.vy * 0.1 - s * fling * 0.6 + (Math.random() - 0.5) * 1.5, vz: 0.3 + Math.random() * 0.4, age: 0, life: (0.7 + Math.random() * 0.5) * (0.8 + 0.6 * bend), r: (0.3 + Math.random() * 0.2) * big, col: dustCol, alpha: 0.22 + 0.25 * bend, grow: 3 * big });
        else if (smoking) Object.assign(p, { x: wx, y: wy, z: 0.12 + ge, vx: car.vx * 0.1 - c * fling + (Math.random() - 0.5) * 2.5, vy: car.vy * 0.1 - s * fling + (Math.random() - 0.5) * 2.5, vz: 0.25 + Math.random() * 0.5, age: 0, life: (0.7 + Math.random() * 0.4) * (0.8 + 0.2 * bend), r: (0.3 + Math.random() * 0.25) * big, col: [0.93, 0.93, 0.95], alpha: (0.3 + 0.25 * bend) * SMOKE_OPACITY * (0.5 + 0.5 * thin), grow: 4.5 * big });
        else Object.assign(p, { x: wx, y: wy, z: 0.2 + ge, vx: car.vx * 0.15 + (Math.random() - 0.5) * 2, vy: car.vy * 0.15 + (Math.random() - 0.5) * 2, vz: 0.5 + Math.random() * 0.6, age: 0, life: 0.6 + Math.random() * 0.5, r: 0.25 + Math.random() * 0.3, col: dustCol, alpha: 0.4, grow: 1.4 });
      }
    }
    // The drift's sparks from the rear wheels, the colour of the level its charge has reached (white
    // until the first): the charge read on the car itself (fewer with reduced motion)
    if (car.drifting && !(z > 0) && dt > 0) {
      sparkOwed += (g.driftLevel ? 26 : 10) * dt * (quiet() ? 0.4 : 1);
      const col = rgb(DRIFT_COLOURS[g.driftLevel]);
      while (sparkOwed >= 1) {
        sparkOwed -= 1;
        const b = bits[nextBit]; nextBit = (nextBit + 1) % BITS;
        const [wx, wy] = rear[nextBit % 2], a = Math.random() * Math.PI * 2;
        Object.assign(b, { x: wx, y: wy, z: ge + 0.15, floor: ge, vx: car.vx * 0.2 + Math.cos(a) * 2.5, vy: car.vy * 0.2 + Math.sin(a) * 2.5, vz: 1.5 + Math.random() * 2.5, age: 0, life: 0.25 + Math.random() * 0.25, r: 0.09, col, grow: 0, alpha: 1, fall: true });
      }
    }
    // The barrier: a stream of sparks from the side that slides along it, and a burst at a hit (on a dirt
    // road, off its bank, clods of its earth)
    const side = car.scraping || 0, sparkCol = world.dirt ? S.dust.map(v => v / 255 * 0.8) : rgb(COLOURS.spark);
    const spark = (n, v0) => {
      const sx = x - s * side * CAR_W / 2, sy = y + c * side * CAR_W / 2;
      for (let i = 0; i < n; i++) {
        const b = bits[nextBit]; nextBit = (nextBit + 1) % BITS;
        const a = Math.random() * Math.PI * 2, v = v0 * (0.4 + Math.random() * 0.6);
        Object.assign(b, { x: sx + c * (Math.random() - 0.5) * 2.4, y: sy + s * (Math.random() - 0.5) * 2.4, z: 0.5 + ge + z, floor: ge, vx: car.vx * 0.5 + Math.cos(a) * v, vy: car.vy * 0.5 + Math.sin(a) * v, vz: 1.5 + Math.random() * 3, age: 0, life: 0.25 + Math.random() * 0.35, r: world.dirt ? 0.12 : 0.09, col: sparkCol, grow: 0, alpha: 1, fall: true });
      }
    };
    if (side && car.speed > 4 && dt > 0) { scrapeOwed += 70 * dt * (quiet() ? 0.4 : 1); while (scrapeOwed >= 1) { scrapeOwed -= 1; spark(1, 3); } }
    if ((g.touches || 0) > seenTouches) { seenTouches = g.touches; if (side) spark(quiet() ? 8 : 18, 8); }
    // The turbo fires: a burst from the exhaust in its level's colour (a ball of fire and a ring of
    // sparks, bigger each level), and the camera kicks; while it burns, sparks trail behind the car
    const bx = x - c * (CAR_L / 2 + 0.4), by = y - s * (CAR_L / 2 + 0.4), bz = ge + z + 0.6;
    if (g.boost > lastBoost + 0.05 && g.boostLevel) {
      kick = 1; kickLevel = g.boostLevel;
      const L = g.boostLevel, col = rgb(DRIFT_COLOURS[L]), few = quiet() ? 0.4 : 1;
      for (let i = 0; i < Math.round((14 + 14 * L) * few); i++) {
        const b = bits[nextBit]; nextBit = (nextBit + 1) % BITS;
        const a = Math.random() * Math.PI * 2, v = (5 + 3 * L) * (0.5 + Math.random() * 0.5);
        Object.assign(b, { x: bx, y: by, z: bz, floor: ge, vx: car.vx * 0.6 + Math.cos(a) * v, vy: car.vy * 0.6 + Math.sin(a) * v, vz: 1 + Math.random() * (2 + L), age: 0, life: 0.35 + Math.random() * 0.3, r: 0.1 + 0.02 * L, col, grow: 0, alpha: 1, fall: true });
      }
      for (let i = 0; i < 3 + L; i++) {
        const p = puffs[nextPuff]; nextPuff = (nextPuff + 1) % DUST;
        const pc = i < 2 ? [1, 0.97, 0.88] : col;
        Object.assign(p, { fire: true, x: bx - c * i * 0.5, y: by - s * i * 0.5, z: bz, vx: car.vx * 0.7 + (Math.random() - 0.5) * 3, vy: car.vy * 0.7 + (Math.random() - 0.5) * 3, vz: 0.4 + Math.random(), age: 0, life: 0.3 + 0.08 * L + Math.random() * 0.15, r: 0.7 + 0.3 * L, col: pc, alpha: 0.95, grow: 2.5 + 0.7 * L });
      }
    }
    lastBoost = g.boost;
    kick = Math.max(0, kick - dt / 0.6);
    if (g.boost > 0 && dt > 0) {
      trailOwed += (12 + 10 * g.boostLevel) * dt * (quiet() ? 0.4 : 1);
      const col = rgb(DRIFT_COLOURS[g.boostLevel] || COLOURS.boost);
      while (trailOwed >= 1) {
        trailOwed -= 1;
        const b = bits[nextBit]; nextBit = (nextBit + 1) % BITS;
        Object.assign(b, { x: bx + (Math.random() - 0.5) * 0.6, y: by + (Math.random() - 0.5) * 0.6, z: bz, floor: ge, vx: car.vx * 0.55 + (Math.random() - 0.5) * 3, vy: car.vy * 0.55 + (Math.random() - 0.5) * 3, vz: Math.random() * 1.5, age: 0, life: 0.2 + Math.random() * 0.2, r: 0.08, col, grow: 0, alpha: 1, fall: true });
      }
    }
    for (const p of [...puffs, ...bits]) {
      if (p.age >= p.life) continue;
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vx *= 0.95; p.vy *= 0.95;
      if (p.fall) { p.vz -= 12 * dt; const f = (p.floor || 0) + 0.05; if (p.z < f) { p.z = f; p.vz *= -0.3; } }
    }

    // Drawing
    const skyTop = rgb(sky.top), low = rgb(sky.low);
    const sunL = Math.hypot(...sky.sun) / (sky.sunK ?? 1), sun = sky.sun.map(v => v / sunL);
    // The ambient light: the horizon's colour from above, the ground's own from below
    const ambient = [low.map(v => (0.36 + 0.34 * v) * (sky.dark || 1)), rgb(world.S.ground).map(v => (0.3 + 0.3 * v) * (sky.dark || 1))];
    const light = real && real.lightOf({ hour, dark: !!SKY[settingOf(g.track)]?.dark, hide: WX.hide, top: skyTop, low });
    // Where a point is on the picture (0 to 1 across and up), and where the road goes, 60 m ahead: it and the car stay sharp in a turbo
    const on = (px, py, pz, or) => { const w = vp[3] * px + vp[7] * py + vp[11] * pz + vp[15]; return w > 1 ? [((vp[0] * px + vp[4] * py + vp[8] * pz + vp[12]) / w + 1) / 2, ((vp[1] * px + vp[5] * py + vp[9] * pz + vp[13]) / w + 1) / 2] : or; };
    const P = g.track.pts, i60 = (g.idx || 0) + Math.round(60 * P.length / g.track.length), q60 = P[g.track.loop ? i60 % P.length : Math.min(P.length - 1, i60)];
    const ahead = on(q60.x, q60.y, (q60.e || 0) + 1, [9, 9]);
    // The turbo's rush: in slowly, out at once as a drift or a bend begins (none with reduced motion)
    const rushWant = real && g.mode === 'play' ? real.rushOf({ boost: g.boost, speed: car.speed, drifting: !!car.drifting, ahead: ahead[0], still: quiet() }) : 0;
    rush += (rushWant - rush) * (1 - Math.exp(-dt / (rushWant < rush ? 0.05 : 0.3)));
    if (people()) folk.set(gather(eye, ca, sa, x, y, now / 1000, dt, quiet()), !style.paint);
    // The shadows (realism.js): the world's round the car, drawn again only as it moves on; the car's own every frame
    if (style?.shadows) R.shadows({ key: world, at: [x + ca * 48, y + sa * 48, ge], car: [x, y, ge + z + 0.5], sun: sky.sun, world: (draw, [cx, cy], r, view_) => {
      const near = (px, py, pad) => Math.hypot(px - cx, py - cy) < r + pad;
      for (const ch of world.chunks) if (near(ch.x, ch.y, CHUNK * 0.75)) draw(ch.buf);
      for (const q of world.rows) if (near(q.x, q.y, 12)) draw(q.calm);
      if (folk) folk.cast(view_);
      else for (const f of world.fans) if (crowd.shown(f) && near(f.x, f.y, 0)) draw(fanBufs[f.v % 32][0], mat4.pose(MF, f.x, f.y, f.z, f.h));
    }, mine: draw => {
      mat4.pose(M, x, y, ge + RIDE + z + pose.heave, h, pose.pitch - pose.grade, pose.roll);
      for (const k of ['body', 'glass', 'trim']) draw(carBufs[k], M);
      mat4.pose(M, x, y, ge + RIDE + z, h, -pose.grade);
      for (const [fx, front] of [[CAR_L * 0.31, true], [-CAR_L * 0.3, false]]) for (const side of [-1, 1]) {
        mat4.pose(MW, fx, side * (CAR_W / 2 - 0.05), 0.36, 0, 0); mat4.multiply(MW, M, MW);
        draw(front ? carBufs.wheelFront : carBufs.wheelBack, MW);
      }
    } });
    R.begin({ vp, eye, sun, fog: sky.fog, fogColour: low, skyTop, horizon: 0.1, ambient, look: style, light, view, proj, time: now / 1000, wet: WX.wet, hide: WX.hide, pass: [x, y, quiet() ? 0 : Math.min(1, car.speed / 45)], still: quiet(), post: !!light?.dusk || g.boost > 0 || rush > 0.02 });
    // The far backdrop round the camera, on the ground's height here: unfogged, then the world over it
    const mountains = () => R.draw(back.solid, { m: back.m, fog: WX.hide }), sheer = () => {
      R.draw(back.glow, { m: back.m, fog: WX.hide, lit: 0, glow: !!light?.night });
      R.draw(back.haze, { m: back.m, fog: WX.hide, lit: 0.6, depth: false });
      if (!style?.clouds) R.draw(back.clouds, { m: back.m, fog: WX.hide, lit: 0.6, depth: false });
    };
    if (back) mat4.pose(back.m, eye[0], eye[1], cam.z);
    if (back && !real) { mountains(); sheer(); R.clearDepth(); }
    // The chunks near the camera and not behind it
    const reach = sky.fog[1] + CHUNK * 0.75, seen = [];
    for (const ch of world.chunks) {
      const dx = ch.x - eye[0], dy = ch.y - eye[1], d = Math.hypot(dx, dy);
      if (d > reach) continue;
      if (d > CHUNK && (dx * ca + dy * sa) / d < -0.3) continue;
      seen.push([d, ch]);
    }
    // (the realistic light's pixels cost more: near to far, so what is hidden is never lit, and the backdrop last)
    if (real) seen.sort((a, b) => a[0] - b[0]);
    for (const [, ch] of seen) R.draw(ch.buf, { grain: 1, shine: WX.wet });
    if (real) for (const [, ch] of seen) if (!style.shadows || !R.shadowed(ch.x, ch.y, CHUNK * 0.5)) R.draw(ch.discs, { grain: 1, depth: false });
    if (real) R.behind(() => back && mountains(), () => back && sheer());
    // The island's highway: its cars going both ways, each one near enough to be seen (highway.js)
    if (world.highway) {
      if (!trafficBufs) trafficBufs = TRAFFIC.paints.map((_, v) => { const lights = new Mesh(); return { body: R.buffer(trafficMesh(new Mesh(), v, lights)), lights: R.buffer(lights) }; });
      for (const q of traffic(world.highway, now / 1000, cars)) {
        if (Math.hypot(q.x - eye[0], q.y - eye[1]) > sky.fog[1]) continue;
        mat4.pose(TM, q.x, q.y, q.z, q.h, q.pitch);
        R.draw(trafficBufs[q.v].body, { m: TM, shine: 0.5 });
        R.draw(trafficBufs[q.v].lights, { m: TM, lit: 0, glow: !!light?.night });
      }
    }
    // The water of the fords and the streams, see-through over what is under it
    if (waterBuf) R.draw(waterBuf, { shine: 0.8, water: 1 });
    // What glows (the city's lamps, the lake's glitter, the underpass's shade): unlit, see-through
    if (glowBuf) R.draw(glowBuf, { lit: 0, fog: 0.4, depth: false, glow: !!light?.night });
    // The people: each fan near the camera where it stands, lifted while it jumps, its arms up when the
    // car is near; each grandstand tier rises to its feet in a wave
    const FAN_REACH = 110, F = MF;
    if (folk) folk.draw();
    else for (const f of world.fans) {
      // (those who come for the last lap are not there before it)
      if (!crowd.shown(f)) continue;
      const dx = f.x - eye[0], dy = f.y - eye[1], d = Math.hypot(dx, dy);
      if (d > FAN_REACH || (d > 20 && (dx * ca + dy * sa) / d < 0)) continue;
      const st = crowd.state(f);
      if (real) {
        const to = wrap(Math.atan2(y - f.y, x - f.x) - f.h), near = Math.hypot(x - f.x, y - f.y);
        const does = st === 'calm' && near < real.CLAP_FAR && !quiet() ? 'clap' : st;
        const mv = real.fanMoves({ to, d: near, now, ph: f.ph || 0, state: does, hype: f.crowd?.hype || 0, still: quiet() || st === 'duck' });
        mat4.pose(F, f.x, f.y, f.z + crowd.lift(f, now), f.h + mv.turn, 0, mv.lean);
        R.draw(fanBufs[f.v % 32][st === 'duck' ? 2 : st === 'cheer' ? 1 : does === 'clap' ? 3 : 0], { m: F, fan: mv.fan, tall: fanScale(f.v % 32) });
        continue;
      }
      mat4.pose(F, f.x, f.y, f.z + crowd.lift(f, now), f.h);
      R.draw(fanBufs[f.v % 32][st === 'duck' ? 2 : st === 'cheer' ? 1 : 0], { m: F });
    }
    // The banners in front of the crowds: the player's flag and name, a different cheer on each and from
    // another one each run (the owner, 2026-12-03: «cuando el usuario lo vea siempre sea distinto»)
    if (cheerRun !== g) { cheerRun = g; cheerOff = Math.floor(Math.random() * 1000); }
    for (const [i, b] of (bannerBufs?.length ? world.banners : []).entries()) {
      const dx = b.x - eye[0], dy = b.y - eye[1], d = Math.hypot(dx, dy);
      if (d > FAN_REACH * 1.3 || (d > 20 && (dx * ca + dy * sa) / d < 0)) continue;
      mat4.pose(F, b.x, b.y, b.z, b.h);
      R.draw(bannerBufs[(cheerOff + i) % bannerBufs.length], { m: F, lit: 0.45 });
    }
    for (const r of world.rows) {
      const dx = r.x - eye[0], dy = r.y - eye[1];
      if (Math.hypot(dx, dy) > reach) continue;
      const e = quiet() ? 0 : crowd.excite(r.x, r.y), wave = e * Math.abs(Math.sin(now / 170 - r.t * 0.9));
      mat4.pose(F, 0, 0, wave * 0.3, 0);
      R.draw(wave > 0.2 ? r.up : r.calm, { m: F });
    }
    // The pits' crew: on the apron facing the road, cheering and hopping once the car has come in
    // (finale.js); the marshal by the line, swinging the chequered flag as the car comes to it
    const done = g.mode === 'done';
    if (world.pit) {
      const pit = world.pit, toRoad = pit.h - pit.side * Math.PI / 2;
      const crewLook = (q, at, i, glad = false) => real.fanMoves({ to: wrap(Math.atan2(y - q.y, x - q.x) - at), d: Math.hypot(x - q.x, y - q.y), now, ph: i * 1.7, state: glad ? 'cheer' : 'calm', still: quiet() }).fan;
      const home = done && Math.hypot(pit.stop.x - x, pit.stop.y - y) < 30 && car.speed < 12;
      pit.crew.forEach((cw, i) => {
        if (Math.hypot(cw.x - eye[0], cw.y - eye[1]) > FAN_REACH) return;
        const hop = home && i && !quiet() ? 0.18 * Math.abs(Math.sin(now / 160 + i * 1.3)) : 0;
        mat4.pose(F, cw.x, cw.y, cw.z + hop, toRoad);
        R.draw(crewBufs[i][home && i ? 1 : 0], { m: F, fan: real && crewLook(cw, toRoad, i), tall: 1 });
      });
      // The two behind the crew: hands on hips while the car is out, jumping and cheering once it is in
      (pit.fans || []).forEach((f, i) => {
        if (Math.hypot(f.x - eye[0], f.y - eye[1]) > FAN_REACH) return;
        const hop = home && !quiet() ? 0.22 * Math.abs(Math.sin(now / 150 + i * 2.1)) : 0;
        mat4.pose(F, f.x, f.y, f.z + hop, toRoad);
        R.draw(pitFanBufs[i][home ? 1 : 0], { m: F, fan: real && crewLook(f, toRoad, i + 5, home), tall: 0.97 });
      });
    }
    if (world.marshal) {
      const mk = world.marshal, L = g.track.length;
      if (Math.hypot(mk.x - eye[0], mk.y - eye[1]) < FAN_REACH * 1.5) {
        // (the chequered flag only on the last lap)
        const last = (g.lap || 0) >= (g.track.laps || 1) - 1 && g.gate >= g.track.gates.length - 1 && g.progress > L - 200;
        const waving = (done || last) && !quiet() ? 1 + Math.floor(((now % FLAG_MS) / FLAG_MS) * FLAG_STEPS) : done || last ? 1 : 0;
        mat4.pose(F, mk.x, mk.y, world.elev(mk.x, mk.y), mk.h);
        R.draw(flagBufs[waving], { m: F });
      }
    }
    // What lies on the road (pickups.js): the pads, their chevrons sliding up the road (still for a
    // player who asked for less motion), and the arch over its pad; a pad is paint, there every lap
    const pads = (g.track.pickups || []);
    if (pads.length) {
      const near = pk => Math.hypot(pk.x - eye[0], pk.y - eye[1]) < FAN_REACH * 2;
      R.upload(dyn.pads, padsMesh(new Mesh(), pads, quiet() ? 0 : now, world.elev, near));
      R.draw(dyn.pads, { lit: 0 });
      for (const pk of pads) if (pk.kind === 'arch' && near(pk)) { mat4.pose(F, pk.x, pk.y, world.elev(pk.x, pk.y), pk.h); R.draw(pickBufs.arch, { m: F }); }
    }
    // The tyre tracks, rebuilt from the ring
    if (count) {
      const m = new Mesh(), col = [0, 0, 0, 0.32];
      for (let i = 0; i < count; i++) {
        const o = ((head - 1 - i + TRACKS) % TRACKS) * 4;
        const ax = marks[o], ay = marks[o + 1], bx = marks[o + 2], by = marks[o + 3];
        const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l * 0.12, ny = (bx - ax) / l * 0.12, mz = 0.065 + markZ[o / 4];
        m.quad([ax - nx, ay - ny, mz], [bx - nx, by - ny, mz], [bx + nx, by + ny, mz], [ax + nx, ay + ny, mz], col);
      }
      R.upload(dyn.marks, m);
      R.draw(dyn.marks, { lit: 0, depth: false });
    }
    // The gates: the next one yellow, the others white, the finish chequered. A passed one stays standing
    // (the owner, 2026-12-10: one that vanished as the car went under it «se ve falso»)
    g.track.gates.forEach((gt, i) => {
      const finish = i === g.track.gates.length - 1;
      R.draw(gateBufs[i], { tint: finish ? [1, 1, 1, 1] : i === g.gate ? [...rgb(COLOURS.gateNext), 1] : [1, 1, 1, 0.85], lit: 0 });
    });

    // The car: its shadow on the ground (further below while it flies), then its body and parts
    mat4.pose(M, x, y, ge + 0.02, h, -pose.grade);
    R.draw(carBufs.shadow, { m: M, lit: 0, tint: [1, 1, 1, Math.max(0.25, 1 - z * 0.25) * (style?.shadows ? 0.6 : 1)], depth: false });
    mat4.pose(M, x, y, ge + RIDE + z + pose.heave, h, pose.pitch - pose.grade + (z > 0 && car.vz ? -car.vz * 0.02 : 0), pose.roll);
    R.draw(carBufs.body, { m: M, shine: 0.55, car: 1 });
    R.draw(carBufs.trim, { m: M, shine: 0.25 });
    R.draw(carBufs.glass, { m: M, shine: 1, car: 1.5 });
    R.draw(carBufs.lights, { m: M, lit: 0, glow: !!light?.night });
    const braking = car.brake > 0.05 && vf > 0.5;
    R.draw(carBufs.brake, { m: M, lit: 0, tint: [...rgb(braking ? COLOURS.brakeOn : COLOURS.brakeOff), 1], glow: braking });
    // With no brake cue on the screen (the 🔧 panel's 🚫), the brake lights say it: a red halo round each
    // light and a red glow on the road behind, as strong as the brake (the owner, 2026-12-04: «más notoriedad
    // a las luces rojas de freno al frenar para cuando la opción 🚫 Nada está activa»)
    if (braking && viewOpts.cue === 'none' && carBufs.flare) R.draw(carBufs.flare, { m: M, lit: 0, depth: false, tint: [1, 1, 1, 0.45 + 0.55 * Math.min(1, car.brake)] });
    // At night, by the player's clock or on a night venue (the city), the headlights light the road ahead
    if ((hour === 'night' || SKY[settingOf(g.track)]?.dark) && carBufs.beams) R.draw(carBufs.beams, { m: M, lit: 0, depth: false });
    // The wheels: the front ones turn with the steering (steer +1 is right: the heading decreases)
    const steerA = -(car.steer || 0) * 0.5;
    // (on its springs the body moves and the wheels stay on the road)
    if (springs) mat4.pose(M, x, y, ge + RIDE + z, h, -pose.grade + (z > 0 && car.vz ? -car.vz * 0.02 : 0));
    for (const [fx, front] of [[CAR_L * 0.31, true], [-CAR_L * 0.3, false]]) for (const side of [-1, 1]) {
      mat4.pose(MW, fx, side * (CAR_W / 2 - 0.05), 0.36, front ? steerA : 0, pose.spin);
      mat4.multiply(MW, M, MW);
      R.draw(front ? carBufs.wheelFront : carBufs.wheelBack, { m: MW, shine: 0.3 });
    }

    // The ghost (ghost.js): the record's car, see-through and pale, where it was at this time. One clean
    // body: its depth is laid first and its colour drawn over it, so only its nearest faces show (drawn
    // see-through in one pass, its far side and wheels showed through it, like a second car). It fades
    // as it comes between the camera and the car, so it never fills the screen just behind the car.
    // Over it, the driver's name when it is a real player's run (ghost-label.js). Up to three of them
    // (the rivals, rivals.js), each drawn so.
    const ghosts = [].concat(ghost || []);
    ghosts.forEach((ghost, gi) => {
    let named = false;
    if (Math.hypot(ghost.x - x, ghost.y - y) > 0.5) {
      const tx = x - eye[0], ty = y - eye[1], d2 = tx * tx + ty * ty || 1;
      const along = ((ghost.x - eye[0]) * tx + (ghost.y - eye[1]) * ty) / d2;   // 1 at the car, 0 at the camera
      // …and as it comes near the player's own car: at the start the ghosts stand where the player does, and
      // three see-through cars on top of the player's read as a blur for the first ten seconds
      // …and past its finish, as it runs on and goes (`vanish`, game.js ghostPose)
      const fade = Math.min(1, Math.max(0, (along - 0.45) / 0.4)) * smooth(GHOST_FADE[0], GHOST_FADE[1], Math.hypot(ghost.x - x, ghost.y - y)) * (ghost.vanish ?? 1);
      if (fade > 0) {
        const GT = [1, 1, 1, 0.62 * fade], paint = PAINTS[ghost.colour] ? ghost.colour : 'pink';
        const bufs = ghostCar(paint, ghost.pattern || 'plain', ghost.co);
        mat4.pose(MF, ghost.x, ghost.y, ghost.z + RIDE, ghost.h, ghost.pitch);
        const wheels = fn => { for (const [fx, front] of [[CAR_L * 0.31, true], [-CAR_L * 0.3, false]]) for (const side of [-1, 1]) {
          mat4.pose(MW, fx, side * (CAR_W / 2 - 0.05), 0.36, 0, 0); mat4.multiply(MW, MF, MW); fn(front ? bufs.wheelFront : bufs.wheelBack);
        } };
        for (const part of ['body', 'trim', 'glass']) R.draw(bufs[part], { m: MF, colour: false });
        wheels(b => R.draw(b, { m: MW, colour: false }));
        for (const part of ['body', 'trim', 'glass']) R.draw(bufs[part], { m: MF, tint: GT, depth: false });
        wheels(b => R.draw(b, { m: MW, tint: GT, depth: false }));
        if (ghost.name) {
          const p = [ghost.x, ghost.y, ghost.z + 2.1, 1], q = [0, 0, 0, 0];
          for (let r = 0; r < 4; r++) q[r] = vp[r] * p[0] + vp[4 + r] * p[1] + vp[8 + r] * p[2] + vp[12 + r] * p[3];
          if (q[3] > 0.1) { labelAt(gi).show(ghost.name, (q[0] / q[3] + 1) / 2 * W, (1 - q[1] / q[3]) / 2 * H, fade); named = true; }
        }
      }
    }
    if (!named) labels[gi]?.hide();
    });
    for (let i = ghosts.length; i < labels.length; i++) labels[i]?.hide();

    // The particles last: camera-facing squares, with the boost's flame behind the car
    // The race's guests (flyby.js): Aletazo's bird and Croc's frog, each once at most, at a random open spot
    // on every track (viewOpts.guest: 'bird' or 'frog' shows that one 2 s in, for a test or a look)
    if (g.mode === 'play') {
      if (guests.g !== g) {
        const forced = viewOpts.guest ? [{ kind: viewOpts.guest, t: 2 }] : null;
        guests = { g, list: (forced || planGuests(g.track.pts)).map(q => ({ ...q, plan: null, gone: false, unseen: 0 })) };
      }
      // (its spot reached: a circuit's car starts at the end of the lap's numbering, so the spot is a window, not a mark)
      const ts = g.t / 1000, sNow = g.progress || 0;
      for (const q of guests.list) {
        if (q.gone) continue;
        const frog = q.kind === 'frog';
        if (!q.plan && (q.t != null ? ts >= q.t : ts > 3 && sNow >= q.s && sNow < q.s + 60)) q.plan = { ...(frog ? frogPlan : flybyPlan)(g.track.pts, g.idx || 0, ge, Math.random() < 0.5 ? 1 : -1, car.speed || 0), t0: ts };
        if (!q.plan) continue;
        const bp = (frog ? frogPose : flybyPose)(q.plan, ts - q.plan.t0);
        if (!bp) continue;
        // The frog stands on what is under it: the road while on it, then the ground's own height beside it
        // (the owner, 2026-12-09: it floated over the dunes of Médanos del Alba)
        if (frog && world) bp.z += guestFloor(world, q.plan, bp) - q.plan.ground;
        // Once across, it goes only out of sight: behind the camera or off the screen for a moment (never vanishing in view)
        if (ts - q.plan.t0 > (frog ? FROG_S : FLY_S)) {
          const w = vp[3] * bp.x + vp[7] * bp.y + vp[11] * bp.z + vp[15];
          const nx = (vp[0] * bp.x + vp[4] * bp.y + vp[8] * bp.z + vp[12]) / w, ny = (vp[1] * bp.x + vp[5] * bp.y + vp[9] * bp.z + vp[13]) / w;
          q.unseen = w > 0.1 && Math.abs(nx) < 1.25 && Math.abs(ny) < 1.25 ? 0 : q.unseen + dt;
          if (q.unseen > 0.3 || ts - q.plan.t0 > 40) { q.gone = true; continue; }
        }
        if (!dyn.bird) dyn.bird = R.buffer(null, true);
        R.upload(dyn.bird, frog ? frogMesh(new Mesh(), bp, FROG) : birdMesh(new Mesh(), bp, BIRD)); R.draw(dyn.bird, {});
      }
    }
    const rx = -sa, ry = ca;                       // the camera's right, flat
    // (the realistic light draws the smoke and the fire apart from the rest: `into` says which)
    const m = new Mesh(), smoke = style?.smoke ? new Mesh() : m, fire = real ? new Mesh() : m;
    let into = m;
    // A soft puff: ten sides facing the camera, its colour at the centre and clear at its rim (the
    // look's spike, V0: no texture needed); a spark keeps its edge
    // facing the camera fully (its up tilted with the camera's pitch, so a puff seen from above is round,
    // not a squashed slice); a soft one in two rings, its alpha falling as a curve, not a straight cone
    const fl = Math.hypot(target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]) || 1;
    const fz = (target[2] - eye[2]) / fl, fh = Math.sqrt(Math.max(0, 1 - fz * fz));
    const ux = -ca * fz, uy = -sa * fz, uz = fh;     // the camera's up: right × forward
    const square = (px, py, pz, r, col, soft, spin = 0) => {
      const N = soft ? 16 : 6, P = (i, k) => { const a = spin + i / N * Math.PI * 2, cx = Math.cos(a) * r * k, cy = Math.sin(a) * r * k; return [px + rx * cx + ux * cy, py + ry * cx + uy * cy, pz + uz * cy]; };
      if (!soft) { for (let i = 0; i < N; i++) into.tri([px, py, pz], P(i, 1), P(i + 1, 1), col); return; }
      const mid = [col[0], col[1], col[2], col[3] * 0.55], rim = [col[0], col[1], col[2], 0];
      for (let i = 0; i < N; i++) {
        into.tri([px, py, pz], P(i, 0.5), P(i + 1, 0.5), [col, mid, mid]);
        into.tri(P(i, 0.5), P(i, 1), P(i + 1, 1), [mid, rim, rim]).tri(P(i, 0.5), P(i + 1, 1), P(i + 1, 0.5), [mid, rim, mid]);
      }
    };
    for (const p of puffs) {
      if (p.age >= p.life) continue;
      const u = p.age / p.life;
      // it swells fast and then slows, and thins late: a cloud that hangs, not a tile that fades
      const r2 = p.r * (1 + (1 - (1 - u) ** 2) * (p.grow || 0)), a = (p.alpha ?? 1) * Math.min(1, u * 8) * (1 - u * u);
      // (the ball of fire as a turbo starts stays a plain puff: as light it whitened the road ahead)
      into = p.fire ? m : smoke;
      square(p.x, p.y, p.z, r2, [...p.col, a], true, p.spin || 0);
    }
    into = m;
    for (const p of bits) {
      if (p.age >= p.life) continue;
      square(p.x, p.y, p.z, p.r, [...p.col, 1 - p.age / p.life], false);
    }
    if (g.boost > 0) {
      into = fire;   // (as light it adds up, each puff over the last: fainter, so it never hides the car)
      const fl = rgb(DRIFT_COLOURS[g.boostLevel] || COLOURS.boost), bx = x - c * (CAR_L / 2 + 0.4), by = y - s * (CAR_L / 2 + 0.4);
      // The flame: longer and wider each level, a white-hot core at the pipe, flickering
      const L = g.boostLevel || 1, n = 3 + 2 * L, w = 0.35 + 0.1 * L + kick * 0.4;
      for (let i = 0; i < n; i++) {
        const u = i / n, r = w * (1 - u * 0.75) * (0.85 + Math.random() * 0.3);
        square(bx - c * i * 0.42, by - s * i * 0.42, ge + z + 0.6, r, [...fl, (real ? 0.55 : 0.95) * (1 - u)], true);
      }
      square(bx, by, ge + z + 0.6, w * (real ? 0.35 : 0.5), [1, 0.98, 0.9, real ? 0.6 : 0.9], true);
    }
    // The rain (weather.js): thin streaks falling round the camera, slanted by the wind and the car's speed
    if (WX.drops && dt >= 0) {
      const n = quiet() ? WX.drops >> 2 : WX.drops, fall = 26, len = 1.1, col = [0.82, 0.87, 0.95, 0.32];
      for (let i = 0; i < n; i++) {
        const d = drops[i];
        d.z -= fall * dt;
        const ddx = d.x - eye[0], ddy = d.y - eye[1];
        if (d.z < eye[2] - 4 || ddx * ddx + ddy * ddy > 26 * 26) {
          const a = Math.random() * Math.PI * 2, rr = 2 + Math.random() * 22, fwd = ca * 10, side = sa * 10;
          d.x = eye[0] + fwd + Math.cos(a) * rr; d.y = eye[1] + side + Math.sin(a) * rr; d.z = eye[2] - 4 + Math.random() * 14;
        }
        const tx = -car.vx * 0.03 + 0.15, ty = -car.vy * 0.03, w = 0.025;
        m.quad([d.x - rx * w, d.y - ry * w, d.z], [d.x + rx * w, d.y + ry * w, d.z], [d.x + rx * w + tx, d.y + ry * w + ty, d.z + len], [d.x - rx * w + tx, d.y - ry * w + ty, d.z + len], col);
      }
    }
    if (smoke !== m && smoke.count) { R.upload(dyn.smoke ||= R.buffer(null, true), smoke); R.draw(dyn.smoke, { lit: 0, depth: false, smoke: 1, floor: ge }); }
    if (m.count) { R.upload(dyn.parts, m); R.draw(dyn.parts, { lit: 0, depth: false }); }
    if (fire !== m && fire.count) { R.upload(dyn.fire ||= R.buffer(null, true), fire); R.draw(dyn.fire, { lit: 0, depth: false, glow: true, add: true }); }
    confetti(rx, ry);
    if (real) R.end({ at: ahead, car: on(x, y, ge + z + 0.7, [0.5, 0.3]), rush });
  }

  /**
   * The crowd's confetti (small squares turning as they flutter), streamers (ribbons along their tails)
   * and the photographers' flashes (a white glow facing the camera with a four-pointed glint, gone in a
   * tenth of a second: cheer.js).
   */
  function confetti(rx, ry) {
    if (!crowd.parts.length && !crowd.flashes.length && !crowd.smoke.length) return;
    const m = new Mesh();
    // The flares' smoke: soft puffs in the car's colour, growing and thinning as they rise
    for (const p of crowd.smoke) {
      const u = p.age / p.life, r = p.r * (1 + 2.6 * u), col = rgb(p.col), a = 0.55 * (1 - u) * Math.min(1, u * 8), N = 9;
      const P = k => { const t = k / N * Math.PI * 2; return [p.x + rx * Math.cos(t) * r, p.y + ry * Math.cos(t) * r, p.z + Math.sin(t) * r]; };
      for (let i = 0; i < N; i++) m.tri([p.x, p.y, p.z], P(i), P(i + 1), [[...col, a], [...col, 0], [...col, 0]]);
    }
    for (const f of crowd.flashes) {
      const u = f.age / FLASH_LIFE, a = 1 - u, N = 10;
      const ring = (r, col, rim) => { for (let i = 0; i < N; i++) {
        const P = k => { const t = k / N * Math.PI * 2; return [f.x + rx * Math.cos(t) * r, f.y + ry * Math.cos(t) * r, f.z + Math.sin(t) * r]; };
        m.tri([f.x, f.y, f.z], P(i), P(i + 1), [col, rim, rim]);
      } };
      ring(3.2, [1, 1, 0.95, 0.6 * a], [1, 1, 0.95, 0]);
      ring(0.6, [1, 1, 1, a], [1, 1, 1, 0.5 * a]);
      // The glint: a thin cross, across and up
      const L = 2.6 * (0.7 + 0.3 * a), w = 0.06, glint = [1, 1, 1, 0.9 * a], tip = [1, 1, 1, 0];
      m.tri([f.x - rx * L, f.y - ry * L, f.z], [f.x, f.y, f.z + w], [f.x, f.y, f.z - w], [tip, glint, glint]);
      m.tri([f.x + rx * L, f.y + ry * L, f.z], [f.x, f.y, f.z - w], [f.x, f.y, f.z + w], [tip, glint, glint]);
      m.tri([f.x, f.y, f.z + L], [f.x - rx * w, f.y - ry * w, f.z], [f.x + rx * w, f.y + ry * w, f.z], [tip, glint, glint]);
      m.tri([f.x, f.y, f.z - L * 0.6], [f.x + rx * w, f.y + ry * w, f.z], [f.x - rx * w, f.y - ry * w, f.z], [tip, glint, glint]);
    }
    for (const p of crowd.parts) {
      const fade = Math.min(1, (p.life - p.age) / (p.life * 0.25)), col = rgb(p.col), sh = 0.55 + 0.45 * Math.abs(Math.cos(p.spin));
      const tint = [col[0] * sh, col[1] * sh, col[2] * sh, fade];
      if (p.kind === 'confetti') {
        const w = p.w, cs = Math.cos(p.spin), sn = Math.sin(p.spin);
        const A = [rx * w * cs, ry * w * cs, w * sn], B = [-ry * w * 0.7 * sn, rx * w * 0.7 * sn, w * 0.7 * cs];
        const P = (a, b) => [p.x + A[0] * a + B[0] * b, p.y + A[1] * a + B[1] * b, p.z + A[2] * a + B[2] * b];
        m.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), tint);
      } else if (p.tail.length > 1) {
        const pts = [[p.x, p.y, p.z], ...p.tail];
        for (let j = 0; j + 1 < pts.length; j++) {
          const w0 = p.w * (0.35 + 0.65 * Math.abs(Math.sin(p.spin + j * 0.8))), w1 = p.w * (0.35 + 0.65 * Math.abs(Math.sin(p.spin + (j + 1) * 0.8)));
          const [a, b] = [pts[j], pts[j + 1]];
          m.quad([a[0] - rx * w0, a[1] - ry * w0, a[2]], [a[0] + rx * w0, a[1] + ry * w0, a[2]], [b[0] + rx * w1, b[1] + ry * w1, b[2]], [b[0] - rx * w1, b[1] - ry * w1, b[2]], tint);
        }
      }
    }
    if (m.count) { R.upload(dyn.confetti, m); R.draw(dyn.confetti, { lit: 0 }); }
  }

  function dispose() {
    labels.forEach(l => l?.dispose()); labels.length = 0;
    if (world && !R.lost) { world.chunks.forEach(ch => { R.free(ch.buf); R.free(ch.discs); }); world.rows.forEach(r => { R.free(r.calm); R.free(r.up); }); if (waterBuf) R.free(waterBuf); if (glowBuf) R.free(glowBuf); }
    R.dispose();
  }

  /** Where the car's middle is on the screen (CSS px from the canvas's top left), as last drawn; null before. */
  function carAt() {
    if (!shownAt) return null;
    const [x, y, z] = shownAt, w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    const nx = (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w, ny = (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w;
    return { x: (nx + 1) / 2 * W, y: (1 - ny) / 2 * H };
  }
  return { draw, resize, dispose, carAt, kind: '3d', real: !!real, stats: () => ({ real: real ? { tier: pace.tier, people: folk?.count || null, fps: pace.fps, scale: dpr, post: R.posting(), rush } : null, guests: guests.list.map(q => ({ kind: q.kind, s: q.s, on: !!q.plan && !q.gone, gone: q.gone })), weather, hour, backdrop: back ? { peaks: back.peaks, volcano: !!back.volcano, solid: back.solid?.count || 0, glow: back.glow?.count || 0, haze: back.haze?.count || 0 } : null, chunks: world?.chunks.length || 0, flashes: crowd.flashes.length, smoke: crowd.smoke.length, banners: world?.banners.length || 0, dirt: !!world?.dirt, fans: world ? world.fans.filter(f => crowd.shown(f)).length : 0, ducking: world ? world.fans.filter(f => crowd.state(f) === 'duck').length : 0 }), camAngle: () => cam.a };
}
