/**
 * Drift: the far backdrop of the 3D view (the owner, 2026-12-03: «agregar más detalles al juego, como por
 * ejemplo un volcán al fondo que aparezca, o bien otros paisajes interesantes … el modo Landscape requiere
 * más detalles»). A ring of what stands on the horizon all round the camera: a mountain range of broad
 * massifs with their shoulders and lesser peaks (not thin spikes: the owner, the same day), foothills in
 * front of it, snow on the highest (by day and at sunset), some massifs cut flat into mesas on the plain at
 * night, a volcano with its plume, clouds high in the sky, stars at night. A wide screen sees more of it.
 *
 * It is drawn round the camera, not on the ground: it moves with the eye (as anything that far away seems
 * to), turns with the view, never stands on the road and costs three buffers. It lies just inside the far
 * plane, drawn first, unfogged (its haze is in its colours), and the world is drawn over it (scene3d.js).
 * Still: nothing on it moves, the plume included (the owner is sensitive to movement on the screen).
 *
 *   backdrop({ setting, seed, far, ahead, hour }) → { solid, glow, haze, clouds, volcano: { a, d, top }, peaks, massifs }
 *     `far` the far plane (m); `ahead` the direction a stage runs, start to finish (rad, or null on a
 *     circuit: the volcano anywhere round it). `solid` is lit, `glow` unlit (lava, stars), `haze` see-through
 *     (the plume), `clouds` too; all in metres from the camera's ground, x east, y north, z up. `peaks` counts
 *     the range's summits and lesser peaks; `massifs` lists each massif's { a0, span, d, top, peaks, wide }.
 */
import { Mesh, rgb } from '../assets/js/stage3d/gl3d.js';
import { seeded } from './scenery.js';
import { hourLook } from './daylight.js';

/** Per setting: its colours, how much of the horizon's colour is in them, and what stands there. */
export const LOOKS = {
  meadow: { haze: '#cfe3ef', k: 0.42, rock: ['#76828f', '#8b96a3'], hills: ['#5d7a6c', '#678573'], snow: '#f4f7fb', volcano: ['#6d6870', '#5a555e'], crater: '#3e3a42', plume: '#eef1f5', cloud: '#ffffff', glow: null, mesas: false, clouds: 9, stars: 0 },
  forest: { haze: '#e59a68', k: 0.36, rock: ['#694860', '#7b566f'], hills: ['#5a3a4c', '#634254'], snow: '#f6cdb4', volcano: ['#503646', '#432c3b'], crater: '#2e1f29', plume: '#c99aa2', cloud: '#f3a37e', glow: '#ff8a3a', mesas: false, clouds: 6, stars: 0 },
  // The venues (2026-12-04, look.md §4.1): rust and violet at dawn; pine and blue at the golden hour; the
  // city's skyline at night (`skyline`: towers with lit windows); the woods' green hills by day
  desert: { haze: '#ffd9a0', k: 0.38, rock: ['#8a4f3a', '#9b5d45'], hills: ['#b07a4e', '#bc8658'], snow: '#fff6e6', volcano: ['#6a5a8a', '#5c4d7a'], crater: '#3a3050', plume: '#f2dcc8', cloud: '#ffe2c4', glow: null, mesas: true, clouds: 4, stars: 0 },
  lakes: { haze: '#ffc46b', k: 0.34, rock: ['#3d5a8c', '#4a6798'], hills: ['#27503a', '#2f5c43'], snow: '#fff1dc', volcano: ['#3d5a8c', '#34507e'], crater: '#25344e', plume: '#f4dcc0', cloud: '#ffd2a0', glow: null, mesas: false, clouds: 7, stars: 0 },
  city: { haze: '#3a2a5c', k: 0.2, rock: ['#151529', '#1b1b33'], hills: ['#101022', '#14142a'], snow: null, volcano: ['#151529', '#121226'], crater: '#0c0c18', plume: '#2a2440', cloud: null, glow: null, mesas: true, clouds: 0, stars: 150, skyline: { towers: 54, near: 0.55, far: 0.72, body: ['#1c2036', '#232842', '#191c30'], windows: ['#ffd98a', '#9fe8ff', '#ffb36b', '#ff7ac8'] } },
  woods: { haze: '#d6e8d2', k: 0.4, rock: ['#5f7a86', '#6d8894'], hills: ['#2f5a36', '#38663e'], snow: '#f4f7fb', volcano: ['#5c6a74', '#4e5b64'], crater: '#38424a', plume: '#eef1f5', cloud: '#ffffff', glow: null, mesas: false, clouds: 10, stars: 0 },
  // Isla Mercenario: the Cascades across the lake, blue in the haze, and Mount Rainier among them (the owner,
  // 2026-12-12: «coloca Mount Rainier para que se vea parecido a la vista que se tiene desde el fondo de la isla»),
  // where it stands from the real island, south-south-east, 156° (its summit, 46.853° N 121.760° W, is 79 km south
  // and 35 km east of Mercer Island, 47.565° N 122.225° W; until the owner asked to check it on the map, the same
  // day, it stood to the south-west, as first asked): `rainier`, its bearing (rad, x east, y north)
  // and how high it rises over the horizon (°): broad, white with glaciers from a third of its height, no plume;
  // and it stands alone (the owner, the same day: «Mount Rainier no está rodeado de montañas»): no massif of the
  // range within `alone` rad either side of it, only the low foothills
  island: { haze: '#d8e8f2', k: 0.38, rock: ['#5d7088', '#6a7d95'], hills: ['#2c4c3a', '#335642'], snow: '#ffffff', volcano: ['#7a8aa0', '#6b7b91'], crater: '#4a5666', plume: '#eef3f8', cloud: '#ffffff', glow: null, mesas: false, clouds: 8, stars: 0,
    rainier: { a: (90 - 156) * Math.PI / 180, deg: 12.5, alone: 1.15, rock: ['#56657c', '#4c5a70', '#62718a'], ice: ['#ffffff', '#eef4fa', '#dfe9f3'] } },
  plain: { haze: '#8d8fb4', k: 0.28, rock: ['#3b3654', '#463f63'], hills: ['#2c2942', '#312d49'], snow: null, volcano: ['#2d2942', '#25223a'], crater: '#1a1828', plume: '#5f5a78', cloud: null, glow: '#ff6a24', mesas: true, clouds: 0, stars: 170 },
};
/** How far the ring stands, as a share of the far plane; its foot under the ground's horizon, m. */
const AT = 0.74, FOOT = -40;
const DEG = Math.PI / 180;

/** A colour with the horizon's haze in it (`k` of it), and an alpha. */
const hazed = (hex, look, k = look.k, a = 1) => { const c = rgb(hex), h = rgb(look.haze); return [...c.map((v, i) => v * (1 - k) + h[i] * k), a]; };

/**
 * A massif on the ring, round the camera, drawn into `m`: a ridge from angle `a0` over `span` rad at `d` m,
 * its summit `top` m high and `subs` lesser peaks along it, falling to FOOT at both ends. Its face toward the
 * camera comes down in three bands (the ridge to the snow line or a little under, to the spurs half way down,
 * to the foot nearer in), the spurs pushed out and the gullies in between, so each facet takes its own light.
 * `mesa`: its top cut flat; `round`: a foothill, its ridge smooth; `dip(a)`: how near the volcano (the ridge
 * dips there). Returns { a0, span, d, top, peaks, wide } (`wide`: its width at half its height, m).
 */
function massif(m, rnd, { a0, span, d, top, subs, cols, snow = null, mesa = false, round = false, dip = null }) {
  const n = 10 + subs * 3, low = FOOT * 0.25;
  // The summit and the lesser peaks: where along it (0…1), how high (share of the top), how wide
  const bumps = [{ t: 0.35 + 0.3 * rnd(), k: 1, w: 0.3 + 0.12 * rnd() }];
  for (let i = 0; i < subs; i++) bumps.push({ t: 0.12 + 0.76 * rnd(), k: 0.55 + 0.3 * rnd(), w: 0.14 + 0.1 * rnd() });
  const ridge = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = a0 + t * span;
    // The envelope: broad shoulders falling to both ends; the peaks rise from it
    const env = Math.pow(Math.sin(Math.PI * t), round ? 0.9 : 0.55);
    let pk = 0;
    for (const b of bumps) pk = Math.max(pk, b.k * (1 - Math.min(1, Math.abs(t - b.t) / b.w)) ** (round ? 1.6 : 1.2));
    let k = env * (0.5 + 0.5 * pk);
    if (!round && i % n) k *= 0.97 + 0.06 * rnd();          // a craggy ridge
    if (mesa) k = Math.min(k, 0.78) / 0.78 * Math.min(1, env * 1.6);
    if (dip) k *= 0.25 + 0.75 * Math.min(1, Math.max(0, (dip(a) - 0.1) / 0.2));
    ridge.push({ a, z: low + (top - low) * k, spur: (i % 2 ? 1.25 : 0.8) * (0.9 + 0.2 * rnd()) });
  }
  // Each column's points: the ridge, the snow line (or a band just under the ridge), the spur, the foot
  const run = Math.max(14, (top - FOOT) * 0.55), snowLine = top * (0.72 + 0.06 * rnd());
  const P = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
  const col = ridge.map(({ a, z, spur }) => {
    const band = snow && z > snowLine ? snowLine + (z - snowLine) * (0.25 + 0.3 * rnd()) : z - (z - FOOT) * 0.18;
    return [P(a, d, z), P(a, d - run * 0.16 * spur, band), P(a, d - run * 0.5 * spur, low + (z - low) * 0.42), P(a, d - run, FOOT)];
  });
  const tone = (c, k) => [c[0] * k, c[1] * k, c[2] * k, c[3]];
  for (let i = 0; i < n; i++) {
    const A = col[i], B = col[i + 1], base = cols[i % cols.length];
    for (let r = 0; r < 3; r++) {
      const white = r === 0 && snow && ridge[i].z > snowLine && ridge[i + 1].z > snowLine;
      const c = white ? snow : tone(base, (r === 2 ? 0.9 : 1) * (0.95 + 0.08 * rnd()));
      // (two triangles each, the fold along alternate diagonals: the facets of a worn rock face)
      if ((i + r) % 2) { m.tri(A[r], B[r], B[r + 1], c); m.tri(A[r], B[r + 1], A[r + 1], c); }
      else { m.tri(A[r], B[r], A[r + 1], c); m.tri(B[r], B[r + 1], A[r + 1], c); }
    }
  }
  const zs = ridge.map(p => p.z), half = (Math.max(...zs) + low) / 2, over = ridge.filter(p => p.z > half);
  return { a0, span, d, top: Math.max(...zs), peaks: bumps.length, wide: over.length ? (over.at(-1).a - over[0].a) * d : 0 };
}

/**
 * Mount Rainier (LOOKS.island `rainier`), drawn into `m` at (x, y): a broad stratovolcano, `top` m high and
 * `r0` m round its foot across the view (half that along it, toward the camera at bearing `toward`: it stays
 * inside the far plane and away from the road). Its profile, from the foot up (share of the height, share of the foot's radius):
 * long gentle lower slopes, steeper flanks, a wide rounded summit, not a cone's point (its last ring meets
 * at the top in a low dome). Each ring's radius
 * wanders a little round it, so its faces take the light in facets; white with glaciers from about a third
 * of the way up, the dark rock of its ridges (cleavers) breaking through the ice here and there. Its ice goes
 * into `glow` (unlit), its shading baked in, lit from the camera's side: by the scene's sun, low in the west, the
 * side the island sees was in shadow and read as grey rock, while the real one shines white from the island
 * on any clear day; at sunset it takes the horizon's glow, at night it goes dark.
 */
export const RAINIER = [[0, 1], [0.14, 0.8], [0.3, 0.62], [0.46, 0.46], [0.61, 0.33], [0.75, 0.23], [0.86, 0.15], [0.94, 0.1], [0.985, 0.06], [1, 0]];
function rainier(m, glow, rnd, look, x, y, toward, top, r0, hour) {
  const kIce = hour === 'night' ? 0.75 : hour === 'sunset' || hour === 'dawn' ? 0.42 : look.k * 0.55, dim = hour === 'night' ? 0.6 : 1;
  const n = 24, ice = look.rainier.ice.map(c => hazed(c, look, kIce).map((v, j) => (j < 3 ? v * dim : v))), rock = look.rainier.rock.map(c => hazed(c, look, look.k * 0.8));
  const rings = RAINIER.map(([zk, rk], i) => {
    const z = FOOT + (top - FOOT) * zk;
    return Array.from({ length: n }, (_, k) => {
      const a = (k + (i % 2) * 0.5) / n * Math.PI * 2, r = r0 * rk * (i && rk ? 0.9 + 0.2 * rnd() : 1);
      // (u along the line of sight, v across it)
      const u = Math.cos(a) * r * 0.5, v = Math.sin(a) * r, c = Math.cos(toward), s = Math.sin(toward);
      return [x + c * u - s * v, y + s * u + c * v, z + (rk ? (rnd() - 0.5) * top * 0.03 : 0)];
    });
  });
  // The baked light: from the camera's side and above, a little from the left
  const L = (() => { const a = toward + Math.PI + 0.6, v = [Math.cos(a), Math.sin(a), 0.9], l = Math.hypot(...v); return v.map(c => c / l); })();
  const iceTri = (p, q, r, col) => {
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    let nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...nn) || 1, cx = (p[0] + q[0] + r[0]) / 3 - x, cy = (p[1] + q[1] + r[1]) / 3 - y;
    nn = nn.map(c => c / l);
    // (outward: away from its axis, or up)
    if (nn[0] * cx + nn[1] * cy + nn[2] * 0.01 < 0) nn = nn.map(c => -c);
    const k = 0.84 + 0.16 * Math.max(0, nn[0] * L[0] + nn[1] * L[1] + nn[2] * L[2]);
    glow.tri(p, q, r, [col[0] * k, col[1] * k, col[2] * k, 1]);
  };
  for (let i = 0; i < rings.length - 1; i++) {
    const lo = rings[i], hi = rings[i + 1], zk = RAINIER[i][0];
    for (let k = 0; k < n; k++) {
      const a = lo[k], b = lo[(k + 1) % n], c = hi[k], d = hi[(k + 1) % n];
      // (white from a third up, ragged at the snow line; now and then a thin cleaver of rock through the ice,
      // one triangle of the band, none near the summit)
      const iced = zk >= 0.3 || (zk >= 0.14 && rnd() < 0.4);
      const tri = (p, q, r, j) => {
        const white = iced && !(zk >= 0.3 && zk < 0.75 && rnd() < 0.07), col = white ? ice[(i + k + j) % ice.length] : rock[(i * 3 + k + j) % rock.length];
        if (white) iceTri(p, q, r, col); else m.tri(p, q, r, col);
      };
      // (alternate rings are turned half a step: each band is a row of triangles up and down)
      if (i % 2) { tri(a, b, d, 0); tri(a, d, c, 1); } else { tri(a, b, c, 0); tri(b, d, c, 1); }
    }
  }
}

export function backdrop({ setting = 'meadow', seed = '', far = 340, ahead = null, hour = null }) {
  // (at the player's hour, daylight.js: its haze, its stars, no clouds at night)
  const look = hourLook(LOOKS[setting] || LOOKS.meadow, hour), rnd = seeded(`${seed}:${setting}:backdrop`);
  const solid = new Mesh(), glow = new Mesh(), haze = new Mesh(), clouds = new Mesh();
  const D = far * AT;
  // Where a thing at angle a, distance d, stands
  const at = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
  // How high a thing reaches that is seen `deg` degrees over the horizon from d m away
  const rise = (deg, d) => d * Math.tan(deg * DEG);

  // The volcano: ahead of a stage (so it is seen as it is raced), anywhere round a circuit; a real one
  // (`rainier`) where it stands
  const real = look.rainier, turn = (ahead ?? rnd() * Math.PI * 2) + (rnd() - 0.5) * 1.1;
  const va = real ? real.a : turn;
  const vd = D * (real ? 0.82 : 0.9), vTop = rise(real ? real.deg : 9.5 + rnd() * 1.5, vd), vR0 = real ? vTop * 2.8 : D * 0.3, vR1 = vR0 * 0.15;

  // The range (the owner, 2026-12-03: «haz las montañas del fondo más anchas y mejora el detalle de ellas. Se
  // ve muy extraño con tantos picos delgados»; until then 58 thin five-sided cones): broad massifs all round,
  // each a ridge with its summit, shoulders and sub-peaks, overlapping one another at different distances;
  // their faces fold in spurs and gullies, so the sun lights them in facets; snow only on the highest. In
  // front of them, nearer and lower, rounded foothills. The range dips where the volcano stands.
  const phase = [rnd() * 6.28, rnd() * 6.28];
  const near = a => Math.abs(Math.atan2(Math.sin(a - va), Math.cos(a - va)));
  const massifs = [];
  // The far ring: one massif after another, each overlapping the last by a third or so
  for (let a = rnd() * 0.3, end = a + Math.PI * 2 - 0.2; a < end;) {
    const span = 0.4 + 0.35 * rnd(), mid = a + span / 2;
    const wave = 0.55 + 0.25 * Math.sin(2 * mid + phase[0]) + 0.2 * Math.sin(5 * mid + phase[1]);
    const d = D * (0.93 + 0.07 * rnd());
    // (none round Rainier: it stands alone; the draws are taken all the same, so the rest of the ring stays put)
    const bare = real && [a, mid, a + span].some(t => near(t) < real.alone);
    const top = rise(look.mesas ? 3.6 + 3.6 * wave * (0.7 + 0.6 * rnd()) : 4.4 + 4.6 * wave * (0.75 + 0.5 * rnd()), d);
    const m = bare ? new Mesh() : solid;
    const one = (massif(m, rnd, { a0: a, span, d, top, subs: 1 + Math.floor(rnd() * 3), mesa: look.mesas && rnd() < 0.5,
      cols: look.rock.map(c => hazed(c, look)), snow: look.snow && top > rise(7.4, d) ? hazed(look.snow, look, look.k * 0.6) : null, dip: near }));
    if (!bare) massifs.push(one);
    a += span * (0.55 + 0.2 * rnd());
  }
  // The foothills: nearer, low and round, less hazed (nearer), a few gaps between them
  const hillCols = look.hills.map(c => hazed(c, look, look.k * 0.7));
  for (let a = rnd() * 0.5, end = a + Math.PI * 2 - 0.3; a < end;) {
    const span = 0.45 + 0.4 * rnd(), d = D * (0.8 + 0.05 * rnd());
    if (rnd() < 0.8) massif(solid, rnd, { a0: a, span, d, top: rise(2.2 + 1.8 * rnd(), d), subs: Math.floor(rnd() * 2), round: true, cols: hillCols });
    a += span * (0.7 + 0.35 * rnd());
  }
  const peaks = massifs.reduce((n, m) => n + m.peaks, 0);

  const [vx, vy] = at(va, vd);
  if (real) rainier(solid, glow, rnd, look, vx, vy, va, vTop, vR0, hour);
  else volcano();
  // The volcano: a broad cone cut flat at the top, its crater dark; at sunset and at night it glows, lava
  // running down the side that faces the camera's way; its plume
  function volcano() {
  const body = hazed(look.volcano[0], look, look.k * 0.8);
  solid.cone(vx, vy, FOOT, vTop * 0.55, vR0, vR0 * 0.5, 11, body, 0.2);
  solid.cone(vx, vy, vTop * 0.55, vTop, vR0 * 0.5, vR1, 11, hazed(look.volcano[1], look, look.k * 0.8), 0.2);
  solid.cone(vx, vy, vTop, vTop + 0.5, vR1, vR1 * 0.6, 11, hazed(look.crater, look, look.k * 0.5), 0.2, true);
  if (look.glow) {
    const lava = [...rgb(look.glow), 1], hot = [...rgb('#ffd27a'), 1];
    glow.cone(vx, vy, vTop + 0.3, vTop + 1.6, vR1 * 1.02, vR1 * 0.7, 11, lava, 0.2);
    // Lava down the near side: thin ribbons from the rim, over the cone's faces
    const toward = va + Math.PI;
    for (let k = 0; k < 3; k++) {
      const off = (k - 1) * 0.22 + (rnd() - 0.5) * 0.08, len = 0.35 + rnd() * 0.25, w = 2.2 + rnd() * 1.6;
      let prev = null;
      for (let t = 0; t <= len + 1e-6; t += len / 6) {
        // (a point on the cone's surface, a share t down from the rim, just outside it)
        const zt = vTop - t * (vTop - FOOT), r = (vR1 + (vR0 - vR1) * t) * 1.012 + 0.4;
        const ang = toward + off + Math.sin(t * 9 + k) * 0.03, cx = vx + Math.cos(ang) * r, cy = vy + Math.sin(ang) * r;
        const sx = -Math.sin(ang) * w * (1 - t * 0.8), sy = Math.cos(ang) * w * (1 - t * 0.8);
        const L = [cx - sx, cy - sy, zt], Rr = [cx + sx, cy + sy, zt];
        if (prev) glow.quad(prev[0], L, Rr, prev[1], t < len * 0.3 ? hot : lava);
        prev = [L, Rr];
      }
    }
  }
  // Its plume: puffs rising and leaning with the wind, thinning out (still)
  const wind = rnd() * Math.PI * 2;
  // (round puffs, each a little apart from the last, fading: flattened ones stacked up like plates)
  for (let k = 0; k < 5; k++) {
    const u = k / 4, r = vR1 * (0.8 + 1.6 * u), lean = u * u * vR0 * 0.5;
    const px = vx + Math.cos(wind) * lean, py = vy + Math.sin(wind) * lean, pz = vTop + 2 + u * vTop * 0.55;
    haze.blob(px, py, pz - r * 0.55, r, r * 1.6, 9, hazed(look.plume, look, look.k * 0.4, 0.42 - 0.3 * u), k * 0.9);
  }
  }

  // Clouds, high and still: three to five flattened puffs each
  for (let c = 0; c < look.clouds; c++) {
    const a = rnd() * Math.PI * 2, el = (10.5 + rnd() * 4) * DEG, d = D * 0.86;
    const [cx, cy] = at(a, d * Math.cos(el)), cz = d * Math.sin(el), size = D * (0.022 + 0.018 * rnd());
    const n = 3 + Math.floor(rnd() * 3), sx = -Math.sin(a), sy = Math.cos(a);
    // (none in front of Rainier: a cloud over it read as the plume it has not)
    if (real && Math.abs(Math.atan2(Math.sin(a - va), Math.cos(a - va))) < 0.5) continue;
    for (let p = 0; p < n; p++) {
      const o = (p - (n - 1) / 2) * size * 0.8, r = size * (0.6 + 0.5 * rnd()) * (p === Math.floor(n / 2) ? 1.3 : 1);
      clouds.blob(cx + sx * o, cy + sy * o, cz - r * 0.2 + rnd() * size * 0.15, r, r * 0.55, 7, hazed(look.cloud, look, look.k * 0.3, 0.78), rnd() * 6);
    }
  }

  // The city's skyline (look.md §4.1): towers all round, nearer than the range, their windows lit
  if (look.skyline) {
    const SK = look.skyline;
    for (let k = 0; k < SK.towers; k++) {
      const a = (k + rnd() * 0.7) / SK.towers * Math.PI * 2, d = D * (SK.near + rnd() * (SK.far - SK.near)), [tx, ty] = at(a, d);
      const w = d * (0.012 + 0.014 * rnd()), hgt = rise(2.5 + rnd() * 7, d), body = hazed(SK.body[k % SK.body.length], look, look.k);
      solid.box(tx, ty, (FOOT + hgt) / 2, w, w * (0.7 + 0.5 * rnd()), (hgt - FOOT) / 2, a, body);
      // Its windows on the face toward the camera: dots in rows, one in three dark
      const fx = -Math.cos(a), fy = -Math.sin(a), sx = -Math.sin(a), sy = Math.cos(a), ws = w * 0.16;
      for (let z = hgt * 0.1; z < hgt * 0.95; z += w * 0.42) for (let u = -0.75; u <= 0.75; u += 0.5) {
        if (rnd() < 0.35) continue;
        const cx = tx + fx * (w * 1.02) + sx * u * w, cy = ty + fy * (w * 1.02) + sy * u * w, col = [...rgb(SK.windows[Math.floor(rnd() * SK.windows.length)]), 0.9];
        glow.quad([cx - sx * ws, cy - sy * ws, z], [cx + sx * ws, cy + sy * ws, z], [cx + sx * ws, cy + sy * ws, z + ws * 1.4], [cx - sx * ws, cy - sy * ws, z + ws * 1.4], col);
      }
    }
  }

  // Stars at night: tiny bright triangles over the sky's top
  for (let s = 0; s < look.stars; s++) {
    const a = rnd() * Math.PI * 2, el = (9 + Math.pow(rnd(), 0.7) * 60) * DEG, d = D * 0.86;
    const [x, y] = at(a, d * Math.cos(el)), z = d * Math.sin(el), r = 0.5 + rnd() * 0.9;
    const tx = -Math.sin(a) * r, ty = Math.cos(a) * r, col = [1, 1, 0.92 + rnd() * 0.08, 0.6 + rnd() * 0.4];
    glow.tri([x - tx, y - ty, z - r * 0.5], [x + tx, y + ty, z - r * 0.5], [x, y, z + r], col);
  }

  return { solid, glow, haze, clouds, volcano: { a: va, d: vd, top: vTop }, peaks, massifs };
}
