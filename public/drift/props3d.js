/**
 * Drift: what stands around the road in 3D, drawn into a world chunk's mesh (the owner, 2026-11-27:
 * «aumenta el detalle y definición de las personas que se ven en la pista y en los objetos alrededor»).
 * Only the look: where each thing stands and which are solid stays in scenery.js, so the circuits'
 * pars do not move.
 *
 *   addProp(m, it, ctx)   a tree, a dead tree, a stump, a bush, a rock, a hay bale or a fan
 *   addStand(m, st, ctx)  a grandstand: three tiers of seated fans, a roof on posts, a rail and a banner
 *   bannerMesh(m, livery) the crowd's banner for the player: their flag and name on a cloth between two poles
 *
 * A fan is dressed as its setting dresses its people (scenery.js `crowd`: the shirts, and sun hats in
 * the meadow, wool hats in the burnt forest, caps on the plain), and has a third state besides calm and
 * cheering: ducking, hands on the head, when the car hits the barrier in front of it (cheer.js).
 *
 * `ctx` is { S (the setting), wetK, shadow(m, x, y, r, len), face(x, y) (the heading toward the
 * road), trackId, z (the ground's height there, 0 on a flat circuit) }. Every height below is above z.
 * With `fans: []` the fans are listed instead of baked (the scene draws them jumping, personMesh), and
 * with `rows: []` and `newMesh()` each grandstand tier's people get their own meshes (seated and
 * standing), so the scene can lift them in a wave.
 */
import { rgb } from '../assets/js/stage3d/gl3d.js';
import { CROWD, PIT, BANNER, seeded, fanPose, PHOTO, fanScale, HAND } from './scenery.js';
import { runs, carText, bannerText } from './font5x7.js';
import { flagGrid, runsOf } from './flagpix.js';
import { COLOURS as PAINTS, flagOf } from './livery.js';
import { ARCH_HALF, CHEV, padLook } from './pickups.js';

const LOOK = {
  trunk: '#4a3424', trunkDark: '#3a281b', jeans: ['#2a2f45', '#3a3a40', '#4a3a2c', '#24345a'], shoe: '#1a1a1e',
  phone: '#15151a', screen: '#bfe8ff', strap: '#c9a248',
  boot: '#1c1c20', sole: '#f2f2f2', patch: '#ffd23f', gun: '#2a2a30', socket: '#a8acb4', hose: '#d42a2a',
  tyre: '#1a1a1e', rim: '#b8bcc4', hub: '#5a5e68', lips: '#c0394f', eyes: '#1d1a22', pom: '#ffd23f',
  banner: ['#ff2e88', '#ffd23f', '#3ad1ff'], bannerText: '#ffffff', seat: '#3a4050',
};
const col = (list, i) => rgb(list[i % list.length]);

/** One person standing at (x, y) facing `h`: legs, hips, a jacket, arms in one of five poses, a head with hair or a cap. */
function person(m, x, y, z, h, v, k = 1, cheering = false, outfit = null, style = null) {
  const c = Math.cos(h), s = Math.sin(h);
  // Ducking (the car hit the barrier in front of them): smaller, as crouched, hands on the head
  const duck = cheering === 'duck';
  if (duck) k *= 0.8;
  const shirts = style?.shirts || CROWD.shirts;
  // A point `f` m forward (toward the road), `l` m to the person's left, `u` m up
  const P = (f, l, u) => [x + c * f - s * l, y + s * f + c * l, z + u * k];
  // (in the realistic light, `m.round`, the head, the body and the limbs are rounded; what is thin stays a plate)
  const box = (f, l, u, hf, hl, hu, colour) => { const [bx, by, bz] = P(f, l, u), big = Math.min(hf, hl, hu) >= 0.035; m[m.round && big ? 'pill' : 'box'](bx, by, bz, hf * k, hl * k, hu * k, h, colour, Math.max(hf, hl) > 0.085 ? 8 : 6); };
  // A pit crew's overalls and caps, or a fan's own clothes
  // (a pit crew's `suit`: one piece from the neck to the ankles, gloves, and a full-face helmet)
  const suit = !!outfit?.suit;
  // (slimmer, a cinched waist: the two who cheer in the pits, pitFanMesh)
  const slim = outfit?.long ? 0.84 : 1;
  const shirt = outfit ? rgb(outfit.shirt) : col(shirts, v), legs = outfit ? rgb(outfit.legs) : col(LOOK.jeans, v >> 1);
  const skin = suit ? rgb(outfit.gloves) : col(CROWD.skin, v >> 3), face = col(CROWD.skin, v >> 3);
  const shoe = rgb(LOOK.shoe), dark = outfit ? rgb(outfit.shirt, 0.72) : rgb(shirts[v % shirts.length], 0.72);
  // (a short skirt, `outfit.skirt`: the legs bare under it; the two who cheer in the pits)
  const skirt = !!outfit?.skirt;
  // (which part of the body what follows is, for the realistic light to move it: gl3d.js Mesh.part)
  const tag = part => { if (m.round) m.part = part; };
  // Legs, apart; shoes pointing at the road
  for (const l of [-0.09 * slim, 0.09 * slim]) {
    box(0, l, 0.42, 0.08 * slim, 0.075 * slim, 0.38, skirt ? face : legs);
    if (suit) {
      // Race boots with a white sole, and a knee pad
      box(0.02, l, 0.11, 0.1, 0.082, 0.1, rgb(LOOK.boot)); box(0.04, l, 0.015, 0.125, 0.085, 0.015, rgb(LOOK.sole));
      box(0.078, l, 0.5, 0.012, 0.065, 0.065, rgb(LOOK.boot));
    } else box(0.04, l, 0.04, 0.12, 0.08, 0.04, shoe);
  }
  // The hips, or a short flared skirt over them, to mid-thigh
  if (skirt) { box(0, 0, 0.84, 0.135 * slim, 0.2 * slim, 0.12, [legs, rgb(outfit.legs, 0.85)]); box(0, 0, 0.73, 0.145 * slim, 0.21 * slim, 0.015, rgb(outfit.shirt)); }
  else box(0, 0, 0.86, 0.11 * slim, 0.18 * slim, 0.08, legs);
  // The jacket: the body, a darker collar and a zip down its front
  if (slim < 1) {
    // Fitted: narrow at the waist with a white belt, wider at the chest
    box(0, 0, 1.06, 0.1, 0.14, 0.14, [shirt, shirt]); box(0, 0, 0.96, 0.105, 0.145, 0.025, rgb(LOOK.sole));
    box(0, 0, 1.34, 0.115, 0.17, 0.14, [shirt, shirt]);
  } else box(0, 0, 1.2, 0.12, 0.2, 0.28, [shirt, shirt]);
  box(0, 0, 1.47, 0.1 * slim, 0.16 * slim, 0.03, [dark, dark]);
  box(0.125, 0, 1.2, 0.005, 0.015, 0.26, [dark, dark]);
  if (suit) {
    // The suit's white band round the waist and down each leg's side, and the helmet: a shell in the
    // team's colour, a white stripe over the top, a dark visor toward the road
    const band = rgb(outfit.band);
    box(0, 0, 0.95, 0.115, 0.185, 0.025, band);
    for (const l of [-0.17, 0.17]) box(0, l, 0.45, 0.04, 0.012, 0.36, band);
    // Sponsor patches on the chest and a big one across the back, a black fireproof collar
    box(0.124, 0.09, 1.32, 0.004, 0.055, 0.035, band); box(0.124, -0.09, 1.32, 0.004, 0.05, 0.03, rgb(LOOK.patch));
    box(-0.124, 0, 1.28, 0.004, 0.14, 0.07, band); box(-0.126, 0, 1.28, 0.003, 0.11, 0.025, rgb(LOOK.patch));
    box(0, 0, 1.52, 0.065, 0.065, 0.05, rgb(LOOK.boot));
    tag(1);
    // The helmet, rounded by layers: a wider shell at the ears, a crown, a chin bar under the visor,
    // the visor wrapping round the sides, a glint on it and the team stripe over the top
    const helmet = rgb(outfit.helmet), shade = rgb(outfit.helmet, 0.8), visor = rgb(outfit.visor);
    box(0, 0, 1.68, 0.13, 0.13, 0.13, [helmet, shade]);
    box(-0.005, 0, 1.82, 0.115, 0.11, 0.025, [helmet, shade]);
    box(-0.005, 0, 1.855, 0.09, 0.085, 0.015, [helmet, shade]);
    box(0.11, 0, 1.575, 0.035, 0.1, 0.035, [shade, shade]);
    box(0.13, 0, 1.715, 0.012, 0.1, 0.045, visor);
    for (const l of [-0.12, 0.12]) box(0.085, l * 1.04, 1.715, 0.045, 0.008, 0.04, visor);
    box(0.143, 0.045, 1.735, 0.003, 0.03, 0.008, rgb('#ffffff'));
    box(-0.01, 0, 1.87, 0.12, 0.03, 0.006, band);
  } else {
  box(0, 0, 1.53, 0.05, 0.05, 0.04, face);
  tag(1);
  // The head: a face with a nose, then hair or a cap with its peak toward the road
  box(0, 0, 1.68, 0.1, 0.095, 0.12, face);
  box(0.11, 0, 1.66, 0.02, 0.02, 0.025, face);
  const hat = outfit ? 'cap' : style?.hat || 'cap', hats = style?.hats || CROWD.caps;
  if (outfit?.long) {
    // Long hair: a crown, a fringe, and the length down the back past the shoulders, strands by the cheeks
    const hair = rgb(outfit.long), shade = rgb(outfit.long, 0.9);
    box(-0.01, 0, 1.8, 0.108, 0.108, 0.035, [hair, shade]);
    box(0.085, 0, 1.765, 0.025, 0.09, 0.025, [hair, shade]);
    box(-0.095, 0, 1.52, 0.03, 0.115, 0.27, [hair, shade]);
    for (const l of [-0.1, 0.1]) box(-0.01, l, 1.62, 0.085, 0.018, 0.16, [hair, shade]);
    // Lips and two eyes toward the road
    box(0.102, 0, 1.635, 0.004, 0.025, 0.007, rgb(LOOK.lips));
    for (const l of [-0.035, 0.035]) box(0.102, l, 1.7, 0.004, 0.012, 0.01, rgb(LOOK.eyes));
  } else if (!outfit && hat === 'brim' && v % 3 === 0) {
    // A sun hat: a low crown on a wide brim
    box(0, 0, 1.79, 0.2, 0.2, 0.012, col(hats, v >> 2)); box(-0.01, 0, 1.84, 0.1, 0.1, 0.045, col(hats, v >> 2));
  } else if (!outfit && hat === 'beanie' && v % 2 === 0) {
    // A wool hat: pulled down over the ears, a turned-up band, a bobble
    const wool = col(hats, v >> 2);
    box(-0.01, 0, 1.8, 0.108, 0.106, 0.055, wool); box(-0.01, 0, 1.755, 0.113, 0.111, 0.02, rgb(hats[(v >> 2) % hats.length], 0.8)); box(-0.01, 0, 1.875, 0.03, 0.03, 0.03, wool);
  } else if (outfit || (hat === 'cap' && v % 3 === 0)) {
    const cap = outfit ? rgb(outfit.cap) : col(hats, v >> 2);
    box(-0.01, 0, 1.81, 0.11, 0.105, 0.04, cap); box(0.13, 0, 1.775, 0.07, 0.085, 0.01, cap);
  } else {
    const hair = col(CROWD.hair, v >> 1);
    box(-0.02, 0, 1.8, 0.105, 0.105, 0.03, hair); box(-0.08, 0, 1.7, 0.04, 0.1, 0.09, hair);
  }
  }
  // The arms: 0 down, 1 both up (cheering), 2 one up with a flag, 3 a camera or a phone up to the face
  // (scenery.js `fanPose`), 4 hands on hips, 5 the lollipop board out, 6 the marshal's, 7 a tool at the waist
  // Cheering (the car near): whoever had their arms down or on their hips throws them up
  const calm = outfit ? outfit.pose : fanPose(v), pose = duck ? 8 : cheering && calm !== 2 && calm !== 3 && calm !== 5 ? 1 : calm;
  for (const side of [1, -1]) {
    if (pose === 6 && side < 0) continue;   // the marshal's right arm: drawn with the flag (marshalMesh)
    const l = side * 0.27 * (slim < 1 ? 0.88 : 1);
    tag(pose === PHOTO ? 1 : side > 0 ? 2 : 3);   // (a camera goes with the eyes)
    if (pose === 8) {
      // Ducking: the arms up and bent in, the hands over the head
      box(0.02, l * 0.95, 1.58, 0.055, 0.055, 0.17, shirt); box(0, l * 0.55, 1.86, 0.06, 0.1, 0.04, shirt); box(0, l * 0.2, 1.87, 0.055, 0.06, 0.035, skin);
    } else if (pose === 1 || (pose === 2 && side > 0)) {
      box(0, l * 1.05, 1.68, 0.055 * slim, 0.055 * slim, 0.22, shirt); box(0, l * 1.1, HAND.up, 0.05, 0.05, 0.06, skin);
      // Pom-poms, in the hands of the two who cheer in the pits
      // (a fluffy ball: small tufts round a core, every other one in the car's colour)
      if (slim < 1 && pose === 1) {
        const tufts = [[0, 0, 0], [0.06, 0.04, 0.03], [-0.05, 0.05, -0.02], [0.04, -0.06, -0.03], [-0.04, -0.04, 0.05], [0, 0, 0.08], [0.06, -0.01, -0.07], [-0.06, 0.01, 0.07]];
        tufts.forEach(([f, d, u], i) => box(f, l * 1.1 + d, 2.07 + u, 0.045, 0.045, 0.045, i % 2 ? [shirt, shirt] : [rgb(LOOK.pom), rgb(LOOK.pom, 0.85)]));
      }
      if (pose === 2) {
        const [bx, by, bz] = P(0, l * 1.1, 2.25);
        m.box(bx, by, bz, 0.012 * k, 0.012 * k, 0.3 * k, h, rgb('#e8e8ea'));
        box(0, l * 1.1 + 0.25, 2.35, 0.006, 0.24, 0.15, col(CROWD.flags, v));
      }
    } else if (pose === PHOTO) {
      // Both forearms up to the face, holding it there: a camera (half of them, a lens toward the road)
      // or a phone held up flat, its screen toward the fan
      box(0.08, l * 0.8, 1.42, 0.05, 0.05, 0.14, shirt); box(0.17, l * 0.45, 1.6, 0.1, 0.045, 0.045, shirt);
      box(0.26, l * 0.3, 1.66, 0.04, 0.04, 0.04, skin);
      if (side > 0 && v % 2) {
        box(0.3, 0, 1.69, 0.05, 0.11, 0.065, rgb(LOOK.phone)); box(0.3, 0.06, 1.77, 0.035, 0.035, 0.02, rgb(LOOK.phone));
        box(0.39, -0.02, 1.68, 0.05, 0.045, 0.045, rgb('#2a2a30')); box(0.445, -0.02, 1.68, 0.006, 0.035, 0.035, rgb('#6a8ab0'));
        box(0.33, 0.07, 1.77, 0.012, 0.02, 0.015, rgb('#f4f4f4'));
      } else if (side > 0) {
        box(0.3, 0, 1.72, 0.008, 0.075, 0.12, rgb(LOOK.phone)); box(0.29, 0, 1.72, 0.004, 0.065, 0.105, rgb(LOOK.screen));
      }
    } else if (pose === 5 && side > 0) {
      // The lollipop: the arm out toward the road, a stick and a round board facing the car
      box(0.22, l * 0.9, 1.4, 0.2, 0.05, 0.05, shirt); box(0.44, l * 0.9, 1.4, 0.05, 0.05, 0.05, skin);
      box(0.46, l * 0.9, 1.75, 0.015, 0.015, 0.35, rgb('#e8e8ea'));
      box(0.46, l * 0.9, 2.2, 0.02, 0.22, 0.22, [rgb(outfit?.board || '#ffd23f'), rgb(outfit?.board || '#ffd23f')]);
    } else if (pose === 4 || pose === 5) {
      box(0.02, l * 1.02, 1.22, 0.055, 0.05, 0.14, shirt); box(0.02, l * 0.82, 1.03, 0.05, 0.05, 0.05, skin);
    } else if (pose === 7) {
      // Holding a tool at the waist (crewMesh): the forearms forward, then the tool once
      const wide = outfit.hold === 'tyre' ? 1.1 : 0.7;
      box(0.03, l, 1.27, 0.05, 0.05, 0.13, shirt); box(0.15, l * wide, 1.12, 0.11, 0.045, 0.045, shirt);
      box(0.27, l * wide, 1.1, 0.04, 0.04, 0.04, skin);
      if (side < 0) continue;
      if (outfit.hold === 'gun') {
        // The wheel gun: a body, a grip, a socket toward the car and its red air hose to the ground
        const g = rgb(LOOK.gun);
        box(0.33, 0, 1.12, 0.1, 0.045, 0.055, g); box(0.29, 0, 1.03, 0.025, 0.03, 0.06, g);
        box(0.45, 0, 1.12, 0.025, 0.028, 0.028, rgb(LOOK.socket));
        box(0.22, 0, 0.56, 0.015, 0.015, 0.5, rgb(LOOK.hose)); box(-0.2, 0, 0.03, 0.42, 0.018, 0.018, rgb(LOOK.hose));
      } else if (outfit.hold === 'tyre') {
        // A fresh tyre on its rim, held up flat against the belly, the rim toward the road
        box(0.37, 0, 1.05, 0.1, 0.27, 0.27, [rgb(LOOK.tyre), rgb(LOOK.tyre)]);
        box(0.473, 0, 1.05, 0.005, 0.16, 0.16, rgb(LOOK.rim)); box(0.48, 0, 1.05, 0.004, 0.05, 0.05, rgb(LOOK.hub));
      }
    } else {
      box(0, l, 1.12, 0.055, 0.055, 0.25, shirt); box(0, l, 0.82, 0.05, 0.05, 0.06, skin);
    }
  }
  tag(0);
}

/**
 * A fan of variant `v` (0…31) at the origin facing +x, calm or cheering: the scene draws it each frame
 * where the fan stands, lifted while it jumps.
 */
export function personMesh(m, v, cheering, style = null) { person(m, 0, 0, 0, 0, v, fanScale(v), cheering, null, style); return m; }

/** The camps' colours: a gazebo's roof and a van's body, by variant. */
const CAMP_COLS = ['#e8443a', '#3ad1ff', '#ffd23f', '#f4f1e6', '#7ee06a', '#ff7a1a', '#2f6bff', '#b38cff'];

/** The fans who hold the banners up: those whose arms go both up when they cheer (scenery.js `fanPose`). */
const HOLDERS = Array.from({ length: 32 }, (_, v) => v).filter(v => [0, 1, 4].includes(fanPose(v)));

/**
 * The crowd's banner for the player (the owner, 2026-12-01: «elementos de variedad … el público»), at the
 * origin, its face toward +x (the road): a cloth BANNER.len m long on two poles, held up by two fans
 * standing behind it, arms up (the owner, 2026-12-03: «lo sostengan dos personas en vez de estar plantado
 * al suelo»). Edged in the car's colour, it cheers the player by name in two lines: `cheer` (rules.js
 * `cheers`, «¡Vamos, {n}!») up to the name, then the profile's flag (flagpix.js) and name (font5x7.js) as
 * the car's flank carries them, and what follows it. Without a profile, the cheer alone. `k` picks the
 * two who hold it. Drawn where each banner stands (scenery.js `banners`).
 */
export function bannerMesh(m, lv, cheer = '{n}', k = 0, holders = true) {
  const L = BANNER.len / 2, z0 = BANNER.z0, z1 = BANNER.z1, paint = rgb(PAINTS[lv.colour] || PAINTS.pink), cloth = rgb('#f6f2e6'), ink = rgb('#1c1c22');
  const X = -0.22, pole = rgb('#d9d4c4'), foot = 1.55, tip = z1 + 0.15;
  // The two who hold it, a step behind, each with a hand on a pole
  [-1, 1].forEach((side, i) => {
    if (holders) person(m, X - 0.12, side * (L - 0.3), 0, 0, HOLDERS[(2 * k + i) % HOLDERS.length], 1, true);
    m.box(X - 0.1, side * L, (foot + tip) / 2, 0.035, 0.035, (tip - foot) / 2, 0, pole);
  });
  // (read from +x, the reader's right is +y)
  const rect = (y0, y1, a, b, colour, x = X) => m.quad([x, y0, a], [x, y1, a], [x, y1, b], [x, y0, b], colour);
  rect(-L, L, z0, z1, paint); rect(-L + 0.1, L - 0.1, z0 + 0.1, z1 - 0.1, cloth, X + 0.01);
  const name = carText(lv.name || '');
  const [head, tail = ''] = String(cheer).split('{n}');
  // Two lines: the cheer up to the name, then the flag, the name and the rest («¡VAMOS,» / «🇨🇱 ANA!»);
  // without a name, the cheer alone on one («¡VAMOS!»)
  const lines = name ? [bannerText(head), bannerText(name + tail)] : [bannerText(head.replace(/[,\s]+$/, '') + tail)];
  const grid = name ? flagGrid(flagOf(lv.co)) : null, fw = grid ? 11 : 0, gap = grid ? 3 : 0;
  const set = lines.map((t, i) => ({ ...runs(t), flag: i === lines.length - 1 && grid }));
  const wide = Math.max(1, ...set.map(r => r.cols + (r.flag ? fw + gap : 0))), tall = set.length * 7 + (set.length - 1) * 3;
  const px = Math.min(0.1, (2 * L - 0.5) / wide, (z1 - z0 - 0.3) / tall);
  let top = (z0 + z1) / 2 + tall * px / 2;
  for (const r of set) {
    const w = r.cols + (r.flag ? fw + gap : 0), y0 = -w * px / 2, lead = r.flag ? fw + gap : 0;
    if (r.flag) {
      const cw = fw / grid.cols, ch = 7 / grid.rows;
      for (const g of runsOf(grid)) rect(y0 + g.col * cw * px, y0 + (g.col + g.len) * cw * px, top - (g.row + 1) * ch * px, top - g.row * ch * px, g.rgb.map(v => v / 255), X + 0.02);
    }
    for (const q of r.runs) rect(y0 + (lead + q.col) * px, y0 + (lead + q.col + q.len) * px, top - (q.row + 1) * px, top - q.row * px, ink, X + 0.02);
    top -= 10 * px;
  }
  return m;
}

/** In the realistic light: how round the light falls on each plant (0 flat, 1 smooth), how tall it is (in its own r) and how much its top sways (1 the most). */
const ALIVE = { tree: [0.8, 3.15, 0.7], fir: [0.8, 7.5, 1], oak: [0.85, 2.65, 0.6], bush: [0.85, 1.2, 0.3], cactus: [0.8, 5, 0], dead: [0.6, 2.4, 0.25] };
export function addProp(m, it, ctx) {
  const A = ctx.fine && ALIVE[it.kind];
  if (A) { m.round = A[0]; m.sway = A[2] ? { z0: ctx.z || 0, h: it.r * A[1], k: A[2] } : null; }
  propMesh(m, it, ctx);
  m.round = 0; m.sway = null;
}
function propMesh(m, it, { S, wetK = 1, shadow, face, z = 0, fans = null, glow = null }) {
  const { x, y, r, v } = it, tw = v * 0.7 + x * 0.01;
  if (it.kind === 'tree') {
    const [dark, mid, light] = S.trees[v % S.trees.length].map(c => rgb(c, wetK));
    shadow(m, x, y, r * 0.75, r * 1.2);
    // A trunk with roots, then four layers of foliage, each a little turned from the one below
    m.cone(x, y, z, z + r * 0.9, r * 0.16, r * 0.1, 6, rgb(LOOK.trunk, wetK), tw, false);
    for (let i = 0; i < 3; i++) {
      const a = tw + i * 2.1;
      m.box(x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16, z + r * 0.04, r * 0.12, r * 0.04, r * 0.05, a, rgb(LOOK.trunkDark, wetK));
    }
    m.cone(x, y, z + r * 0.55, z + r * 1.7, r * 1.0, r * 0.45, 8, dark, tw, true);
    m.cone(x, y, z + r * 1.25, z + r * 2.25, r * 0.82, r * 0.25, 8, rgb(S.trees[v % S.trees.length][0], wetK * 1.12), tw + 0.4, true);
    m.cone(x, y, z + r * 1.85, z + r * 2.75, r * 0.6, 0, 7, mid, tw + 0.8);
    m.cone(x, y, z + r * 2.4, z + r * 3.15, r * 0.34, 0, 6, light, tw + 1.2);
  } else if (it.kind === 'fir') {
    // A Douglas fir of the island (2026-12-04, the owner: «árboles altos»): a bare trunk up to a fifth of its
    // height, then six tiers of drooping needles, narrower each one, to a thin tip; about 7.5 r tall
    const F = S.firs, Hf = r * 7.5, needles = F.needles.map(c => rgb(c, wetK));
    shadow(m, x, y, r * 0.8, r * 1.6);
    m.cone(x, y, z, z + Hf * 0.92, r * 0.17, r * 0.05, 6, rgb(F.trunk, wetK), tw, false);
    for (let i = 0; i < 6; i++) {
      const u = i / 6, z0 = z + Hf * (0.18 + u * 0.68), wide = r * (1.05 - u * 0.78);
      m.cone(x, y, z0, z0 + Hf * 0.2, wide, wide * 0.18, 7, needles[(i + v) % needles.length], tw + i * 0.9, i === 0);
    }
    m.cone(x, y, z + Hf * 0.86, z + Hf, r * 0.22, 0, 6, rgb(F.tip, wetK), tw + 5);
  } else if (it.kind === 'dead') {
    const { trunk, branch, ember } = S.dead;
    shadow(m, x, y, r * 0.35, r * 1.4);
    m.cone(x, y, z, z + r * 2.4, r * 0.17, r * 0.05, 6, rgb(trunk), tw);
    for (let i = 0; i < 6; i++) {
      const a = tw + i * 1.05, zz = z + r * (0.9 + i * 0.22), len = r * (0.45 + (i % 3) * 0.15);
      const bx = x + Math.cos(a) * len, by = y + Math.sin(a) * len, bz = zz + len * 0.6;
      m.quad([x, y, zz], [bx, by, bz], [bx, by, bz + 0.12], [x, y, zz + 0.25], rgb(branch));
      m.quad([x, y, zz + 0.25], [bx, by, bz + 0.12], [bx, by, bz], [x, y, zz], rgb(branch));
      // A twig off the end of every other branch
      if (i % 2 === 0) {
        const tx = bx + Math.cos(a + 0.8) * len * 0.4, ty = by + Math.sin(a + 0.8) * len * 0.4;
        m.quad([bx, by, bz], [tx, ty, bz + len * 0.35], [tx, ty, bz + len * 0.35 + 0.07], [bx, by, bz + 0.1], rgb(branch));
        m.quad([bx, by, bz + 0.1], [tx, ty, bz + len * 0.35 + 0.07], [tx, ty, bz + len * 0.35], [bx, by, bz], rgb(branch));
      }
    }
    if (v === 0) m.blob(x + 0.3, y, z, 0.25, 0.2, 5, rgb(ember));
  } else if (it.kind === 'stump') {
    // Bark around, the cut on top in rings, a root or two
    m.cone(x, y, z, z + r * 0.9, r, r * 0.85, 8, rgb(S.dead.branch), tw, true);
    m.cone(x, y, z + r * 0.9, z + r * 0.92, r * 0.7, r * 0.7, 8, rgb(S.dead.trunk), tw, true);
    m.cone(x, y, z + r * 0.92, z + r * 0.94, r * 0.35, r * 0.35, 8, rgb(S.dead.branch), tw, true);
    for (const a of [tw, tw + 2.4]) m.box(x + Math.cos(a) * r, y + Math.sin(a) * r, z + r * 0.12, r * 0.35, r * 0.14, r * 0.12, a, rgb(S.dead.branch));
  } else if (it.kind === 'bush') {
    shadow(m, x, y, r * 0.8, r * 0.5);
    m.blob(x, y, z, r, r * 1.1, 8, rgb(S.bush[0], wetK), tw);
    m.blob(x + r * 0.25, y - r * 0.25, z + r * 0.3, r * 0.6, r * 1.0, 7, rgb(S.bush[1], wetK), tw + 1);
    m.blob(x - r * 0.35, y + r * 0.2, z + r * 0.15, r * 0.55, r * 0.8, 6, rgb(S.bush[0], wetK * 1.15), tw + 2);
    // A few flowers or berries on top, in the crowd's colours
    if (v % 2 === 0) for (let i = 0; i < 4; i++) {
      const a = tw + i * 1.6;
      m.box(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, z + r * 0.95, 0.06, 0.06, 0.05, 0, col(CROWD.shirts, v + i * 3));
    }
  } else if (it.kind === 'rock') {
    shadow(m, x, y, r * 0.8, r * 0.4);
    m.blob(x, y, z - 0.1, r, r * 0.9, 7, rgb(S.rock[0], wetK), tw);
    m.blob(x - r * 0.2, y + r * 0.1, z + r * 0.25, r * 0.55, r * 0.75, 6, rgb(S.rock[1], wetK), tw + 2);
    // Pebbles at its foot
    for (let i = 0; i < 3; i++) {
      const a = tw + i * 2.3 + 0.5;
      m.blob(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15, z, r * 0.18, r * 0.16, 5, rgb(S.rock[i % 2], wetK), a);
    }
  } else if (it.kind === 'cactus') {
    // A saguaro (the desert, 2026-12-04): a ribbed column, one or two arms bent up, a pale flower on top
    const cols = S.cactus, body = rgb(cols[v % cols.length], wetK), dark = rgb(cols[(v + 2) % cols.length], wetK), H = r * 5.2;
    shadow(m, x, y, r * 0.5, r * 2.4);
    m.cone(x, y, z, z + H, r * 0.42, r * 0.34, 7, body, tw, false);
    m.blob(x, y, z + H - r * 0.1, r * 0.34, r * 0.3, 6, body, tw);
    for (let k = 0; k < 1 + (v % 2); k++) {
      const a = tw + k * Math.PI + 0.4, out = r * 0.95, z0 = z + H * (0.38 + 0.14 * k), up = H * (0.3 - 0.06 * k);
      const ax = x + Math.cos(a) * out, ay = y + Math.sin(a) * out;
      m.box((x + ax) / 2, (y + ay) / 2, z0, out / 2, r * 0.2, r * 0.2, a, dark);
      m.cone(ax, ay, z0 - r * 0.2, z0 + up, r * 0.26, r * 0.22, 6, body, a, false);
      m.blob(ax, ay, z0 + up - r * 0.05, r * 0.22, r * 0.2, 5, body, a);
    }
    if (v === 1) m.blob(x, y, z + H + r * 0.15, r * 0.14, r * 0.1, 5, rgb('#fff1c9'), tw);
  } else if (it.kind === 'oak') {
    // A broad-leaved tree (the woods, 2026-12-04): a stout trunk and a round crown of three clumps
    const [dark, mid, light] = S.oak.map(c => rgb(c, wetK));
    shadow(m, x, y, r * 0.9, r * 1.1);
    m.cone(x, y, z, z + r * 1.3, r * 0.2, r * 0.13, 6, rgb(LOOK.trunk, wetK), tw, false);
    m.blob(x, y, z + r * 1.1, r * 1.05, r * 1.25, 8, dark, tw);
    m.blob(x + r * 0.35, y - r * 0.2, z + r * 1.7, r * 0.75, r * 0.95, 7, mid, tw + 1);
    m.blob(x - r * 0.3, y + r * 0.3, z + r * 1.55, r * 0.7, r * 0.85, 7, light, tw + 2);
  } else if (it.kind === 'building') {
    // A block of the city (2026-12-04): a box as tall as two to six floors, lit windows in rows on every
    // face, a flat roof with its parapet, and on one in three a neon sign facing the street
    const h = it.h ?? tw, c = Math.cos(h), s = Math.sin(h), W = r * 0.9, D = r * 0.7, H = 6 + (v * 7 + Math.floor(Math.abs(x * 3 + y))) % 5 * 3.2;
    const wall = rgb(S.building[(v + Math.floor(Math.abs(x))) % S.building.length], wetK);
    m.box(x, y, z + H / 2, W, D, H / 2, h, wall);
    m.box(x, y, z + H + 0.25, W + 0.15, D + 0.15, 0.25, h, rgb(S.building[0], 0.8));
    const lit = S.windows, floors = Math.floor(H / 3.2);
    for (const [fw, fd, a0] of [[W, D, 0], [D, W, Math.PI / 2], [W, D, Math.PI], [D, W, -Math.PI / 2]]) {
      const a = h + a0, nx = Math.cos(a - Math.PI / 2), ny = Math.sin(a - Math.PI / 2), ux = Math.cos(a), uy = Math.sin(a);
      const cols = Math.max(1, Math.floor(fw / 1.8));
      for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
        if ((f * 5 + k * 3 + v) % 4 === 0) continue;
        const along = (k - (cols - 1) / 2) * (2 * fw / cols), cx = x + nx * (fd + 0.02) + ux * along, cy = y + ny * (fd + 0.02) + uy * along;
        (glow || m).box(cx, cy, z + 1.7 + f * 3.2, 0.42, 0.02, 0.55, a, rgb(lit[(f + k + v) % lit.length], 1.15));
      }
    }
    if (v === 0) { const nc = rgb(S.neon[Math.floor(Math.abs(x + y)) % S.neon.length], 1.3); (glow || m).box(x - s * (D + 0.3), y + c * (D + 0.3), z + H * 0.6, W * 0.6, 0.06, 0.7, h, nc); }
  } else if (it.kind === 'house') {
    // A big house of the island (2026-12-04): walls of one or two floors, a gable roof along the road, the
    // windows, the door and (on one in two) the garage on the face toward the road (`it.h`, its heading)
    const H = S.house, h = it.h ?? tw, fx = Math.cos(h), fy = Math.sin(h), ax = -fy, ay = fx;
    const W = r * 0.85, D = r * 0.58, two = v % 3 !== 2, Hw = two ? 5.8 : 3.3, rise = D * 0.62;
    const at = (u, w, zz) => [x + ax * u + fx * w, y + ay * u + fy * w, z + zz];
    // (each face wound to look the way `out` points: the local frame is mirrored, and the light reads the winding)
    const face = (P, col, out) => {
      const [a, b, c] = P, n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
      const Q = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [P[0], ...P.slice(1).reverse()] : P;
      if (Q.length === 3) m.tri(Q[0], Q[1], Q[2], col); else m.quad(Q[0], Q[1], Q[2], Q[3], col);
    };
    const wall = rgb(H.walls[(v + Math.floor(Math.abs(x * 0.37))) % H.walls.length], wetK), roofIx = (v + Math.floor(Math.abs(y * 0.29))) % H.roofs.length;
    shadow(m, x, y, W * 1.1, D * 1.1);
    m.box(x, y, z + Hw / 2, W, D, Hw / 2, h + Math.PI / 2, wall);
    // The gable ends, in the wall's colour, and the roof's two slopes overhanging the walls
    for (const u of [-W, W]) face([at(u, -D, Hw), at(u, D, Hw), at(u, 0, Hw + rise)], wall, [ax * Math.sign(u), ay * Math.sign(u), 0]);
    const o = 0.5;
    face([at(-W - o, D + o, Hw - 0.3), at(W + o, D + o, Hw - 0.3), at(W + o, 0, Hw + rise + 0.05), at(-W - o, 0, Hw + rise + 0.05)], rgb(H.roofs[roofIx], wetK), [fx, fy, 1.5]);
    face([at(W + o, -D - o, Hw - 0.3), at(-W - o, -D - o, Hw - 0.3), at(-W - o, 0, Hw + rise + 0.05), at(W + o, 0, Hw + rise + 0.05)], rgb(H.roofs[roofIx], wetK * 0.9), [-fx, -fy, 1.5]);
    // The front: windows in a row on each floor, the door, the garage
    const glass = rgb(H.glass, wetK), trim = rgb(H.trim, wetK), cols = Math.max(2, Math.floor(W / 1.9));
    for (let f = 0; f < (two ? 2 : 1); f++) for (let k = 0; k < cols; k++) {
      const u = -W + (k + 0.5) * (2 * W / cols);
      if (f === 0 && k === 0 && v % 2 === 0) continue;
      const [cx, cy] = at(u, D + 0.03, 0);
      m.box(cx, cy, z + 1.6 + f * 2.7, 0.62, 0.03, 0.55, h + Math.PI / 2, trim);
      m.box(cx + fx * 0.02, cy + fy * 0.02, z + 1.6 + f * 2.7, 0.5, 0.03, 0.45, h + Math.PI / 2, glass);
    }
    const [dx, dy] = at(W * 0.15, D + 0.04, 0);
    m.box(dx, dy, z + 1.05, 0.5, 0.04, 1.05, h + Math.PI / 2, rgb(H.roofs[v % H.roofs.length], 1.1));
    if (v % 2 === 0) { const [gx, gy] = at(-W * 0.62, D + 0.04, 0); m.box(gx, gy, z + 1.2, W * 0.3, 0.04, 1.2, h + Math.PI / 2, trim); }
  } else if (it.kind === 'hay') {
    const cols = S.hay, c0 = rgb(cols[v % 2], wetK), c1 = rgb(cols[(v + 1) % 2], wetK * 0.9);
    shadow(m, x, y, r * 0.9, r * 0.6);
    // A round bale: the straw, two twine bands, the face spiralled in two shades
    m.cone(x, y, z, z + r * 1.3, r, r, 10, c0, tw, false);
    for (const u of [0.35, 0.95]) m.cone(x, y, z + r * u, z + r * (u + 0.05), r * 1.01, r * 1.01, 10, rgb(LOOK.strap), tw, false);
    m.cone(x, y, z + r * 1.3, z + r * 1.3, r, r, 10, c1, tw, true);
    m.cone(x, y, z + r * 1.3, z + r * 1.32, r * 0.6, r * 0.6, 10, c0, tw, true);
    m.cone(x, y, z + r * 1.32, z + r * 1.34, r * 0.25, r * 0.25, 10, c1, tw, true);
  } else if (it.kind === 'fan') {
    shadow(m, x, y, 0.35, 0.3);
    const h = face ? face(x, y) : tw;
    // With a list to fill, the fan is drawn on its own each frame (it jumps: cheer.js), else baked in
    if (fans) fans.push({ x, y, z: z + (m.lift || 0), h, v, ph: it.ph || 0, late: !!it.late });
    else if (!it.late) person(m, x, y, z, h, v, fanScale(v), false, null, S?.crowd);
  } else if (it.kind === 'tent') {
    // A gazebo: four posts, a pitched roof in one colour with a white valance, a table under it
    const h = it.h || 0, c = Math.cos(h), s = Math.sin(h), roof = col(CAMP_COLS, v), R = 1.5;
    shadow(m, x, y, 2.2, 1.6);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box(x + c * a * R - s * b * R, y + s * a * R + c * b * R, z + 1.1, 0.04, 0.04, 1.1, h, rgb('#e8e8ea'));
    m.box(x, y, z + 2.25, R + 0.08, R + 0.08, 0.1, h, rgb('#f4f1e6'));
    m.cone(x, y, z + 2.35, z + 3.2, (R + 0.08) * Math.SQRT2, 0, 4, roof, h + Math.PI / 4);
    m.box(x - c * 0.6, y - s * 0.6, z + 0.72, 0.4, 0.8, 0.03, h, rgb('#c9ced6'));
    for (const b of [-0.7, 0.7]) m.box(x - c * 0.6 - s * b, y - s * 0.6 + c * b, z + 0.36, 0.03, 0.03, 0.36, h, rgb('#9aa1ad'));
    m.box(x - c * 0.6 - s * 0.3, y - s * 0.6 + c * 0.3, z + 0.9, 0.16, 0.22, 0.14, h, col(CAMP_COLS, v + 3));
  } else if (it.kind === 'van') {
    // A parked van, side-on to the road: the body, a cab with its windows, four wheels, a rack on the roof
    const h = (it.h || 0) + Math.PI / 2, c = Math.cos(h), s = Math.sin(h), body = col(CAMP_COLS, v + 1), glass = rgb('#22283a'), tyre = rgb(LOOK.tyre);
    const at = (a, b) => [x + c * a - s * b, y + s * a + c * b];
    shadow(m, x, y, 2.4, 1.5);
    m.box(x, y, z + 1.05, 2.2, 0.92, 0.7, h, [rgb(CAMP_COLS[(v + 1) % CAMP_COLS.length], 1.1), body]);
    m.box(...at(1.55, 0), z + 1.3, 0.56, 0.94, 0.28, h, glass);
    for (const b of [-0.93, 0.93]) m.box(...at(-0.3, b), z + 1.3, 0.8, 0.012, 0.22, h, glass);
    for (const a of [-1.4, 1.4]) for (const b of [-0.85, 0.85]) m.box(...at(a, b), z + 0.34, 0.34, 0.12, 0.34, h, tyre);
    for (const a of [-1.3, 0, 1.3]) m.box(...at(a - 0.3, 0), z + 1.82, 0.03, 0.8, 0.03, h, rgb('#9aa1ad'));
    m.box(...at(2.18, 0), z + 0.75, 0.04, 0.6, 0.1, h, rgb('#d9dce2'));
  }
}

export function addStand(m, st, { trackId, z = 0, rows = null, newMesh = null, S = null, seats = null }) {
  const SHIRTS = S?.crowd?.shirts || CROWD.shirts;
  const c = Math.cos(st.h), s = Math.sin(st.h), out = st.side;   // out 1: the stand is on the road's left
  const toRoad = st.h - out * Math.PI / 2;
  // Three tiers rising away from the road, each with a seat rail and its fans seated on it
  // (with `seats` its people are listed, not built: grown people, people.js; the benches and the roof take their height)
  const high = seats ? 1.3 : 0;
  for (let t = 0; t < 3; t++) {
    const o = (-st.dep / 2 + st.dep / 6 + t * st.dep / 3) * out;
    m.box(st.x - s * o, st.y + c * o, z + 0.5 + t * 0.6, st.len / 2, st.dep / 6, 0.5 + t * 0.6, st.h, [rgb(CROWD.step), rgb(CROWD.stand)]);
    const so = o + out * 0.25;
    m.box(st.x - s * so, st.y + c * so, z + (seats ? 1.38 : 1.08) + t * 1.2, st.len / 2 - 0.1, 0.14, 0.08, st.h, rgb(LOOK.seat));
    const rs = seeded(`${trackId}:stand${st.v}:${t}`);
    // With a list to fill, each tier's people are their own two meshes (seated, and on their feet
    // cheering) that the scene lifts in a wave as the car passes; else they are baked in
    const row = rows && newMesh && !seats ? { calm: newMesh(), up: newMesh(), t, x: st.x, y: st.y } : null;
    if (row) { row.calm.lift = row.up.lift = m.lift; rows.push(row); }   // the ground's height, as the stand's
    for (let a = -st.len / 2 + 0.8; a < st.len / 2 - 0.5; a += 0.9) {
      if (rs() < 0.12) continue;   // a gap here and there
      const v = Math.floor(rs() * 32), fo = o - out * 0.05;
      const fx = st.x + c * a - s * fo, fy = st.y + s * a + c * fo, zz = z + 1 + t * 1.2;
      if (seats) { seats.push({ x: fx - s * out * 0.12, y: fy + c * out * 0.12, z: zz + (m.lift || 0), h: toRoad, v, ph: rs() * Math.PI * 2 }); continue; }
      const shirt = col(SHIRTS, v), skin = col(CROWD.skin, v >> 3);
      const P = (f, l, u) => { const hc = Math.cos(toRoad), hs = Math.sin(toRoad); return [fx + hc * f - hs * l, fy + hs * f + hc * l, zz + u]; };
      const seated = (pm, up) => {
        const box = (f, l, u, hf, hl, hu, cl) => { const [bx, by, bz] = P(f, l, u); pm.box(bx, by, bz, hf, hl, hu, toRoad, cl); };
        const r = up ? 0.12 : 0;   // on their feet: the body rises off the seat
        box(0.15, 0, 0.12 + r * 0.6, 0.2 - r, 0.16, 0.07 + r, col(LOOK.jeans, v));   // thighs (or legs, standing)
        box(0, 0, 0.42 + r, 0.11, 0.19, 0.25, shirt);                                 // the body
        box(0, 0, 0.8 + r, 0.09, 0.09, 0.11, skin);                                   // the head
        if (v % 3 === 0) box(-0.01, 0, 0.93 + r, 0.1, 0.1, 0.03, col(CROWD.caps, v));
        else box(-0.02, 0, 0.91 + r, 0.095, 0.095, 0.025, col(CROWD.hair, v));
        if (up || v % 4 === 0) for (const l of [-0.24, 0.24]) box(0, l, 0.85 + r, 0.05, 0.05, 0.22, shirt);   // arms up
        else for (const l of [-0.24, 0.24]) box(0.05, l, 0.38, 0.05, 0.05, 0.2, shirt);
      };
      if (row) { seated(row.calm, false); seated(row.up, true); } else seated(m, false);
    }
  }
  // The roof on four posts, a rail along the front and a banner hanging from it
  const ro = (st.dep / 2 - 0.3) * out;
  m.box(st.x - s * ro, st.y + c * ro, z + 5 + high, st.len / 2 + 0.4, st.dep / 2 + 0.4, 0.15, st.h, rgb(CROWD.roof));
  m.box(st.x - s * ro, st.y + c * ro, z + 5.18 + high, st.len / 2 + 0.2, st.dep / 2 + 0.2, 0.04, st.h, rgb(CROWD.roof, 0.8));
  for (const a of [-st.len / 2, st.len / 2]) for (const k of [1.6, -1.4]) {
    m.box(st.x + c * a - s * ro * k, st.y + s * a + c * ro * k, z + 2.5 + high / 2, 0.12, 0.12, 2.5 + high / 2, st.h, rgb(CROWD.rail));
  }
  const fo = (-st.dep / 2 - 0.1) * out;
  for (const u of [0.55, 1.1]) m.box(st.x - s * fo, st.y + c * fo, z + u, st.len / 2, 0.03, 0.03, st.h, rgb(CROWD.rail));
  for (let a = -st.len / 2; a <= st.len / 2 + 0.01; a += st.len / 6) m.box(st.x + c * a - s * fo, st.y + s * a + c * fo, z + 0.55, 0.03, 0.03, 0.55, st.h, rgb(CROWD.rail));
  // The banner: panels in the crowd's colours with a white stripe, hung on the rail's road side
  const bo = fo - out * 0.06, n = 3, w = st.len / n;
  for (let i = 0; i < n; i++) {
    const a = -st.len / 2 + w * (i + 0.5);
    m.box(st.x + c * a - s * bo, st.y + s * a + c * bo, z + 0.82, w / 2 - 0.15, 0.015, 0.25, st.h, col(LOOK.banner, st.v + i));
    m.box(st.x + c * a - s * (bo - out * 0.02), st.y + s * a + c * (bo - out * 0.02), z + 0.82, w / 2 - 0.5, 0.015, 0.05, st.h, rgb(LOOK.bannerText));
  }
}


/**
 * One of the pit crew (`v` 0…4) at the origin facing +x: a one-piece suit, gloves and a full-face helmet
 * in the team's colours (the owner, 2026-12-01: «cascos y trajes de cuerpo completo»), hands
 * on hips, or arms up cheering when the car has come in; the first one holds out the lollipop board.
 * The suit and the helmet are `colour`, the player's car's (the owner, 2026-12-01: «el equipo que reciba
 * el jugador en su auto … tenga ropa del mismo color que el auto»).
 */
// What each of the crew holds: the lollipop board, two wheel guns, a fresh tyre, or nothing (hands on hips)
const CREW_HOLD = ['board', 'gun', 'tyre', null, 'gun'];

export function crewMesh(m, v, cheering, colour = PIT.overalls) {
  person(m, 0, 0, 0, 0, v * 7 + 1, 1, cheering, { suit: true, shirt: colour, legs: colour, gloves: PIT.gloves, helmet: colour, visor: PIT.visor, band: PIT.band, board: PIT.board, hold: CREW_HOLD[v % 5], pose: v === 0 ? 5 : CREW_HOLD[v % 5] ? 7 : 4 });
  return m;
}

/**
 * One of the two who come to the pits to cheer the driver (the owner, 2026-12-01: «a blonde and a black
 * haired model lady, cheering and emulating the pilot's girlfriends»): long hair (`v` 0 blonde, 1 black),
 * the team's jacket in the car's colour over a short white skirt trimmed in it (the owner, 2026-12-03: «mini
 * skirts, not pants»), hands on hips; arms up when the car has come in.
 */
export function pitFanMesh(m, v, cheering, colour = PIT.overalls) {
  person(m, 0, 0, 0, 0, v * 11 + 3, 0.97, cheering, { shirt: colour, legs: PIT.fanLegs, long: PIT.fanHair[v % PIT.fanHair.length], pose: 4, skirt: true });
  return m;
}

/** The marshal's platform and its rail at (x, y), its foot at `z`, facing `h`: returns its top, m, high enough to be seen over the cars and the crowd. */
export function marshalStand(m, x = 0, y = 0, z = 0, h = 0) {
  const Z = 1.8, c = Math.cos(h), s = Math.sin(h), box = (f, l, u, hf, hl, hu, cl) => m.box(x + c * f - s * l, y + s * f + c * l, z + u, hf, hl, hu, h, cl);
  box(0, 0, Z / 2, 0.7, 0.7, Z / 2, [rgb(PIT.platform), rgb(PIT.platform, 0.8)]);
  box(0.68, 0, Z + 0.5, 0.03, 0.7, 0.03, rgb('#e8e8ea'));
  for (const l of [-0.68, 0.68]) box(0.68, l, Z + 0.25, 0.03, 0.03, 0.25, rgb('#e8e8ea'));
  return Z;
}

/**
 * The flag marshal at the origin facing +x (toward the road), on a small platform, the chequered flag
 * in the right hand: held down at rest (`phase` null), or swung overhead from side to side (`phase`
 * 0…1 round one swing).
 */
export function marshalMesh(m, phase) {
  const Z = marshalStand(m);
  // The body, arms down (pose 0) but for the right one, drawn here with the flag
  person(m, 0, 0, Z, 0, 9, 1, false, { shirt: PIT.marshal, legs: PIT.marshalLegs, cap: PIT.marshal, pose: 6 });
  // The right shoulder, and the arm's angle: down along the body, or up and swinging across the head
  const sh = [0, -0.27, Z + 1.5];
  const ang = phase == null ? Math.PI * 0.95 : Math.sin(phase * Math.PI * 2) * 0.75;   // from straight up, toward the person's right (−y)
  const dir = [0, -Math.sin(ang), Math.cos(ang)];
  const at = d => [sh[0] + dir[0] * d, sh[1] + dir[1] * d, sh[2] + dir[2] * d];
  const seg = (a, b, r, c) => { const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; m.box(mid[0], mid[1], mid[2], r, r, r, 0, c); };
  // The arm as small boxes along it, the hand, then the pole on from the hand
  for (let d = 0.05; d < 0.55; d += 0.1) seg(at(d), at(d + 0.1), 0.055, rgb(PIT.marshal));
  seg(at(0.58), at(0.62), 0.05, col(CROWD.skin, 1));
  for (let d = 0.6; d < 2; d += 0.08) seg(at(d), at(d + 0.08), 0.018, rgb('#e8e8ea'));
  // The flag: a 4 × 3 chequer off the pole's top, across the pole in the marshal's own plane, trailing
  // the swing (on the side it swings away from) with a ripple toward and away from the road
  const top = at(2), side = phase == null ? 1 : -Math.sign(Math.cos(phase * Math.PI * 2)) || 1;
  const across = [0, dir[2] * side, -dir[1] * side], down = [-dir[0], -dir[1], -dir[2]];
  const W = 1.3, Hh = 0.95, nx = 5, ny = 4;
  const p = (a, b) => [top[0] + Math.sin(a * 5 + (phase || 0) * 9) * 0.07 * a, top[1] + across[1] * a * W + down[1] * b * Hh, top[2] + across[2] * a * W + down[2] * b * Hh];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const c = (i + j) % 2 ? rgb(PIT.flagLight) : rgb(PIT.flagDark);
    const a0 = i / nx, a1 = (i + 1) / nx, b0 = j / ny, b1 = (j + 1) / ny;
    m.quad(p(a0, b0), p(a1, b0), p(a1, b1), p(a0, b1), c);
    m.quad(p(a0, b0), p(a0, b1), p(a1, b1), p(a1, b0), c);
  }
  return m;
}

/** The apron's top over the pits' base, m (scene3d.js sets the base so it is flush with the road). */
export const PIT_TOP = 0.1;
/**
 * The pits' hangar (scenery.js `people().pit`): a slab apron between the road and an open-fronted
 * building, its back and side walls, a flat roof with the team's banner over the opening, tyre stacks
 * and tool chests inside, and the box painted on the apron where the car stops. With a list `folk`, the people at
 * work in it are listed there, not built (pit-people.js).
 */
export function addPit(m, pit, { z = 0, folk = null } = {}) {
  const c = Math.cos(pit.h), s = Math.sin(pit.h), out = pit.side;
  // A point `a` m along the road from the hangar's middle and `o` m away from the road
  const P = (a, o) => [pit.x + c * a - s * o * out, pit.y + s * a + c * o * out];
  const L = pit.len / 2, D = pit.dep / 2;
  const box = (a, o, u, ha, ho, hu, cl) => { const [x, y] = P(a, o); m.box(x, y, z + u, ha, ho, hu, pit.h, cl); };
  const flat = (a0, a1, o0, o1, u, cl) => { const p = (a, o) => [...P(a, o), z + u]; m.quad(p(a0, o0), p(a1, o0), p(a1, o1), p(a0, o1), cl); };
  // The slab under it all, its sides down into the ground (where the ground falls away from the road, its
  // edge shows as a kerb of concrete, not a gap), then the apron from the road's edge to the hangar, and the floor inside
  const o0 = -D - pit.apron - 0.2;
  box(0, (o0 + D) / 2, PIT_TOP - 0.6, L + 1, (D - o0) / 2, 0.59, [rgb(PIT.apron, 0.8), rgb(PIT.apron, 0.86)]);
  flat(-L - 1, L + 1, o0, -D, PIT_TOP, rgb(PIT.apron));
  flat(-L, L, -D, D, 0.11, rgb(PIT.floor));
  // The walls: the back and two sides, 4 m high, and the roof over them
  box(0, D - 0.15, 2, L, 0.15, 2, [rgb(PIT.wallDark), rgb(PIT.wall)]);
  for (const a of [-L + 0.15, L - 0.15]) box(a, 0, 2, 0.15, D, 2, [rgb(PIT.wallDark), rgb(PIT.wall)]);
  box(0, -0.3, 4.15, L + 0.4, D + 0.6, 0.15, [rgb(PIT.roof), rgb(PIT.roof, 0.8)]);
  // The banner along the roof's front edge, with a white stripe
  box(0, -D - 0.95, 3.6, L - 0.6, 0.04, 0.4, rgb(PIT.banner));
  box(0, -D - 0.99, 3.6, L - 2, 0.02, 0.08, rgb(PIT.bannerText));
  // Tyre stacks by the walls, tool chests at the back
  for (const [a, o] of [[-L + 1.2, D - 1.2], [-L + 2.5, D - 1.2], [L - 1.2, D - 1.2], [L - 1.2, D - 2.6]]) {
    for (let t = 0; t < 4; t++) m.cone(...P(a, o), z + 0.04 + t * 0.26, z + 0.28 + t * 0.26, 0.36, 0.36, 10, rgb(PIT.tyre, t % 2 ? 1 : 1.25), 0, true);
  }
  for (const a of [-2.5, 0, 2.5]) { box(a, D - 0.8, 0.55, 0.9, 0.4, 0.55, [rgb(PIT.chestTop), rgb(PIT.chest)]); }
  pitDetail(m, pit, P, box, z, L, D, folk);
  // The box on the apron where the car stops: two yellow lines across, one along the road's edge
  const st = (pit.stop.x - pit.x) * c + (pit.stop.y - pit.y) * s;   // the stop, m along from the hangar's middle
  for (const a of [st - 2.8, st + 2.8]) flat(a - 0.1, a + 0.1, -D - pit.apron - 0.1, -D - 0.8, 0.12, rgb(PIT.line));
}

/**
 * The garage's working life (the owner, 2026-12-04: «ruedas de repuesto, maquinaria, más gente trabajando en el
 * fondo, pantallas de computador, audífonos, herramientas»), drawn once with the hangar: spare wheels on a rack
 * and in blankets, an engine hoist, a compressor and a fuel rig, a pegboard of tools over a workbench, the
 * engineers' desk of screens with a timing monitor on the wall, headsets on a rail, strip lights under the roof,
 * and people at work behind the crew: mechanics at the bench and the hoist, engineers in headsets at the screens.
 */
function pitDetail(m, pit, P, box, z, L, D, folk = null) {
  const out = pit.side;
  // Facing the road, and facing the back wall
  const toRoad = pit.h - out * Math.PI / 2, toBack = pit.h + out * Math.PI / 2;
  const steel = rgb(LOOK.rim), dark = rgb('#2a2d34'), yellow = rgb('#f2c230'), red = rgb(PIT.chest), screen = rgb('#3ad1ff'), green = rgb('#7ee06a');
  const wheel = (a, o, u, blanket) => {
    const [x, y] = P(a, o);
    m.cone(x, y, z + u, z + u + 0.3, 0.33, 0.33, 12, blanket ? rgb(PIT.banner) : rgb(LOOK.tyre), 0, true);
    m.cone(x, y, z + u + 0.3, z + u + 0.31, 0.22, 0.22, 10, blanket ? rgb(PIT.banner, 0.8) : steel, 0, true);
    if (!blanket) m.cone(x, y, z + u + 0.31, z + u + 0.32, 0.06, 0.06, 6, rgb(LOOK.hub), 0, true);
  };
  // A two-shelf rack of spare wheels on the left side, and four in their heating blankets by the opening
  box(-L + 0.9, 1.2, 0.02, 0.5, 2.4, 0.02, dark);
  for (const u of [0.04, 1.05]) {
    box(-L + 0.9, 1.2, u + 0.9, 0.5, 2.4, 0.03, steel);
    for (const o of [-0.6, 0.4, 1.4, 2.4, 3.2]) wheel(-L + 0.9, o, u + (u > 0.5 ? 0.92 : 0), false);
  }
  for (const o of [-1.1, 3.55]) box(-L + 0.9, o, 1.05, 0.5, 0.04, 1.05, steel);
  for (const [a, o] of [[-5.6, -3.8], [-4.8, -3.8], [5.6, -3.8], [4.8, -3.8]]) wheel(a, o, 0.12, true);
  // The engine hoist: a yellow A-frame base, the mast and its boom with the chain and hook
  const hx = -5.2, ho = 1.6;
  for (const l of [-0.45, 0.45]) box(hx + 0.6, ho + l, 0.2, 0.75, 0.05, 0.05, yellow);
  box(hx, ho, 1.15, 0.07, 0.07, 1.05, yellow);
  box(hx + 0.65, ho, 2.15, 0.8, 0.06, 0.06, yellow);
  box(hx + 1.4, ho, 1.75, 0.015, 0.015, 0.38, dark);
  box(hx + 1.4, ho, 1.32, 0.35, 0.3, 0.22, rgb('#59606c'));   // an engine on the hook
  box(hx + 1.4, ho, 1.56, 0.2, 0.18, 0.05, red);
  // A compressor (a red tank on a frame) and a fuel rig (a tall cabinet with its hose)
  const [cx, cy] = P(L - 1.3, 1.2);
  m.cone(cx, cy, z + 0.2, z + 1.2, 0.32, 0.32, 12, red, 0, true);
  box(L - 1.3, 1.2, 1.35, 0.25, 0.3, 0.15, dark);
  box(L - 1.1, -1.4, 1.1, 0.35, 0.45, 1.0, [rgb('#e8e8ea'), rgb('#c9ced6')]);
  box(L - 1.1, -1.88, 1.6, 0.25, 0.02, 0.18, rgb(PIT.banner));
  box(L - 1.5, -1.9, 0.9, 0.04, 0.04, 0.8, rgb(LOOK.hose));
  // A trolley jack waiting on the floor by the opening
  box(-1.2, -3.9, 0.2, 0.7, 0.18, 0.08, red); box(-2.1, -3.9, 0.6, 0.03, 0.03, 0.45, dark);
  // A pegboard of tools on the back wall over a workbench (a vice, a drill, spanners, a toolbox)
  box(4.4, D - 0.32, 2.2, 2.3, 0.02, 0.75, rgb('#c8a46a'));
  for (let i = 0; i < 11; i++) box(2.4 + i * 0.4, D - 0.35, 2.15 + (i % 3) * 0.2, 0.03, 0.01, 0.16 + (i % 2) * 0.08, i % 4 === 0 ? red : dark);
  box(4.4, D - 0.75, 0.95, 2.3, 0.4, 0.04, rgb('#7a5a3a'));
  for (const a of [2.3, 6.5]) for (const o of [D - 1.05, D - 0.45]) box(a, o, 0.47, 0.04, 0.04, 0.47, dark);
  box(2.8, D - 0.75, 1.08, 0.12, 0.1, 0.09, dark); box(3.6, D - 0.75, 1.04, 0.22, 0.1, 0.05, yellow);
  box(5.6, D - 0.8, 1.13, 0.45, 0.22, 0.14, [red, rgb(PIT.chest, 0.8)]);
  // The engineers' desk facing the road: three screens on it, data in coloured bands, a laptop
  const da = 3, dO = -0.4;
  box(da, dO, 0.76, 1.6, 0.45, 0.03, rgb('#e8e8ea'));
  for (const l of [-1.45, 1.45]) box(da + l, dO, 0.38, 0.04, 0.4, 0.38, dark);
  for (const k of [-1, 0, 1]) {
    box(da + k * 0.95, dO + 0.15, 0.95, 0.03, 0.03, 0.16, dark);
    box(da + k * 0.95, dO + 0.12, 1.3, 0.44, 0.03, 0.27, dark);
    box(da + k * 0.95, dO + 0.085, 1.3, 0.4, 0.008, 0.23, screen);
    for (let r = 0; r < 4; r++) box(da + k * 0.95 - 0.12 + (r % 2) * 0.1, dO + 0.075, 1.15 + r * 0.1, 0.18 - (r % 3) * 0.04, 0.004, 0.018, r % 2 ? green : rgb('#ffffff'));
  }
  // A timing monitor high on the right wall, facing into the garage
  box(L - 0.35, 1.5, 3.0, 0.05, 1.0, 0.55, dark);
  box(L - 0.41, 1.5, 3.0, 0.01, 0.92, 0.48, rgb('#15202e'));
  for (let r = 0; r < 6; r++) box(L - 0.42, 1.5 - 0.3 + (r % 2) * 0.15, 2.65 + r * 0.13, 0.005, 0.5 - (r % 3) * 0.12, 0.03, r === 5 ? yellow : r % 2 ? green : rgb('#ffffff'));
  // Headsets on a rail by the desk: a band and two cups each
  box(da + 2.2, D - 0.35, 1.7, 0.6, 0.03, 0.02, steel);
  for (let i = 0; i < 4; i++) {
    const a = da + 1.75 + i * 0.3;
    box(a, D - 0.4, 1.62, 0.09, 0.015, 0.015, dark);
    for (const l of [-0.08, 0.08]) box(a + l, D - 0.42, 1.52, 0.035, 0.035, 0.05, i % 2 ? rgb(PIT.banner) : dark);
  }
  // Strip lights under the roof
  for (const a of [-5, 0, 5]) for (const o of [-1.5, 2]) box(a, o, 3.95, 1.4, 0.08, 0.03, rgb('#fffbe8'));
  // The people at work behind the crew: two mechanics at the bench, one at the hoist, two engineers
  // at the screens in headsets, a third reading the timing monitor
  const mech = { shirt: '#4a5160', legs: '#3a404c', cap: PIT.overalls, pose: 7, hold: 'gun' };
  const eng = { shirt: '#f4f1e6', legs: '#2a2f45', cap: PIT.overalls, pose: 0 };
  const who = [
    [3.6, D - 1.6, toBack, mech, 21], [5.4, D - 1.6, toBack, { ...mech, pose: 0 }, 22],
    [hx + 2.2, ho, pit.h + Math.PI, { ...mech, pose: 0 }, 23],
    [da - 0.6, dO + 0.9, toBack, eng, 24], [da + 0.8, dO + 0.9, toBack, eng, 25],
    [L - 2.2, 1.5, pit.h, { ...eng, pose: 4 }, 26],
  ];
  const jobs = ['bench', 'bench', 'hoist', 'screens', 'screens', 'timing'];
  for (const [i, [a, o, h, outfit, v]] of who.entries()) {
    const [x, y] = P(a, o);
    if (folk) { folk.push({ x, y, z: z + 0.11, h, job: jobs[i] }); continue; }
    person(m, x, y, z + 0.11, h, v, 1, false, outfit);
    // A headset on each engineer: a band over the cap and a cup at each ear
    if (outfit.shirt === eng.shirt) {
      const c = Math.cos(h), s = Math.sin(h), Q = (f, l) => [x + c * f - s * l, y + s * f + c * l];
      const [bx, by] = Q(-0.01, 0); m.box(bx, by, z + 0.11 + 1.87, 0.025, 0.12, 0.012, h, dark);
      for (const l of [-0.11, 0.11]) { const [ex, ey] = Q(0, l); m.box(ex, ey, z + 0.11 + 1.69, 0.045, 0.025, 0.05, h, dark); }
      const [mx, my] = Q(0.09, 0.09); m.box(mx, my, z + 0.11 + 1.62, 0.05, 0.008, 0.008, h, dark);
    }
  }
}

/**
 * The arch over a long pad (pickups.js), at the origin, facing ±x (the road's direction): a gateway over
 * part of the road (`ARCH_HALF` either side of its middle), high enough that the chase camera (6.2 m up)
 * passes under its banner, orange and yellow in bands, its banner painted with chevrons pointing up the
 * road. The pad under it is drawn with the others (scene3d.js, pickups.js `padLook`).
 */
export function archMesh(m) {
  const Y = ARCH_HALF + 0.6, top = 7.8, rise = 0.5, t = 0.22, n = 10, dark = rgb('#2a2a33');
  const band = i => rgb(i % 2 ? '#ffd23f' : '#ff8a1f');
  // The two legs, banded, from the ground up
  for (const y of [-Y, Y]) for (let i = 0; i < 4; i++) m.box(0, y, (i + 0.5) * top / 4, t, t, top / 8 + 0.005, 0, band(i));
  // The span: a low curve from leg to leg, a box per segment, banded
  const zAt = u => top + rise * (1 - u * u);
  for (let i = 0; i < n; i++) {
    const u0 = -1 + 2 * i / n, u1 = -1 + 2 * (i + 1) / n, y0 = u0 * Y, y1 = u1 * Y, z0 = zAt(u0), z1 = zAt(u1);
    const P = (y, z, x, dz) => [x, y, z + dz];
    for (const [xa, xb, da, db] of [[-t, -t, -t, t], [t, t, t, -t], [-t, t, t, t], [t, -t, -t, -t]]) {
      m.quad(P(y0, z0, xa, da), P(y1, z1, xa, da), P(y1, z1, xb, db), P(y0, z0, xb, db), band(Math.floor(i / 2)));
      m.quad(P(y0, z0, xb, db), P(y1, z1, xb, db), P(y1, z1, xa, da), P(y0, z0, xa, da), band(Math.floor(i / 2)));
    }
  }
  // The banner under the span, dark, with three white chevrons pointing up (up the road) on both faces
  const bz = top - 0.15, bh = 0.8, bw = ARCH_HALF, white = rgb('#ffffff');
  m.box(0, 0, bz - bh / 2, 0.06, bw, bh / 2, 0, dark);
  for (const side of [1, -1]) {
    const x = side * 0.07;
    for (const c of [-1.5, 0, 1.5]) {
      const A = [x, c, bz - 0.12], L = [x, c - 0.6, bz - bh + 0.12], R = [x, c + 0.6, bz - bh + 0.12], w = 0.26;
      const Li = [x, c - 0.6 + w, bz - bh + 0.12], Ri = [x, c + 0.6 - w, bz - bh + 0.12], Ai = [x, c, bz - 0.12 - w * 0.9];
      for (const [p, q, r, s2] of [[L, A, Ai, Li], [A, R, Ri, Ai]]) { m.quad(p, q, r, s2, white); m.quad(s2, r, q, p, white); }
    }
  }
  return m;
}

/**
 * The pads on the road at `now` (pickups.js `padLook`), into `m` in the world's frame: each vertex at the
 * road's height there (`elev`), so a pad on a slope lies on it. Every quad faces up.
 */
export function padsMesh(m, pickups, now, elev, near = () => true) {
  const up = (a, b, c, d, col) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? m.quad(a, b, c, d, col) : m.quad(d, c, b, a, col));
  for (const pk of pickups) {
    if (!near(pk)) continue;
    const L = padLook(pk.kind, now), c = Math.cos(pk.h), s = Math.sin(pk.h);
    const W = (u, v, dz) => { const x = pk.x + c * u - s * v, y = pk.y + s * u + c * v; return [x, y, elev(x, y) + dz]; };
    const rect = (u0, u1, v, dz, col) => up(W(u0, -v, dz), W(u1, -v, dz), W(u1, v, dz), W(u0, v, dz), col);
    rect(L.x0 - 0.2, L.x0 + L.len + 0.2, L.half + 0.2, 0.08, L.edge);
    rect(L.x0, L.x0 + L.len, L.half, 0.09, L.base);
    const A = L.half - 0.3, k = CHEV.arm;
    for (const ch of L.chevrons) {
      const d = ch.x, tip = d + CHEV.len, col = ch.colour;
      up(W(d, A, 0.1), W(tip, 0, 0.1), W(tip - k, 0, 0.1), W(d - k, A, 0.1), col);
      up(W(tip - k, 0, 0.1), W(tip, 0, 0.1), W(d, -A, 0.1), W(d - k, -A, 0.1), col);
    }
  }
  return m;
}
