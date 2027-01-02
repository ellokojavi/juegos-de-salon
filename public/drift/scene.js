/**
 * Drift: the stage from above on a 2D canvas, the fallback for a phone without WebGL (decision 27,
 * 2026-12-01: frozen). The same interface as scene3d.js, so the game picks one or the other and
 * nothing else changes:
 *
 *   escena(canvas) → { draw(g, alpha, view, ghost), resize(), dispose(), kind: '2d' }
 *
 * It reads the engine's state and never writes it, and draws only what a run needs to be driven and
 * to be fair: the road, its kerbs and its barriers, the lines, the ramps, the car and the ghost, and
 * the scenery as plain shapes (the same trees, crowds and grandstands the 3D scene builds, from
 * scenery.js). The map turns with the car, eased, so the road ahead runs up the screen (it is what
 * makes the view drivable at this car's speed). No effect of the 3D scene is built here twice: no
 * smoke, no sparks, no relief.
 *
 * (Until v2 this was the game's first scene, with textures, sprites per prop, tyre tracks, dust, the
 * relief's light and a camera that could turn with the car: the git history has it.)
 */
import { SETTINGS, CROWD, DRIFT_COLOURS, scenery, near, settingOf } from './scenery.js';
import { carSprite, shadowSprite } from './car2d.js';
import { current as livery, key as liveryKey, ghostCarKey } from './livery.js';
import { TUNING } from './engine.js';
import { ARCH_HALF, CHEV, padLook } from './pickups.js';
const REDUCED = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The colours that are the same in every setting (what is drawn inside the canvas is the game's: DESIGN.md §4). */
const COLOURS = {
  rail: '#c9ced6', kerb: '#f1efe8', kerbRed: '#d8322c', centre: '#ffd65a',
  gate: 'rgba(255, 255, 255, 0.7)', gateNext: '#ffd23f', finishDark: '#15151a', finishLight: '#f4f4f0',
  ramp: '#8a5a2b', rampEdge: '#c58a4a', stump: '#5a4630', dead: '#2b221b', pit: '#c9ced6',
};
/** The least road in view ahead of the car, m (the panel's «Camino a la vista» can ask for more), and where the car sits down the screen. */
const AHEAD = 70, CAR_AT = 0.72;
const MAX_DPR = 2;

export function escena(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, world = null, art = null, camA = null, lastNow = 0, lastG = null;
  const seen = [];

  function resize() {
    // (its laid-out size, not its box on the screen: a race drawn on its side, orient.js, has them swapped)
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(MAX_DPR, globalThis.devicePixelRatio || 1);
    W = Math.max(1, canvas.clientWidth || r.width); H = Math.max(1, canvas.clientHeight || r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  resize();

  function settle(track) {
    const setting = settingOf(track);
    if (!world || world.track !== track || world.setting !== setting) world = { track, setting, S: SETTINGS[setting], ...scenery(track, setting) };
    return world;
  }

  /** A stroke along the road's centre, `width` m wide, through the points within `reach` of the car. */
  function along(track, cx, cy, reach, width, colour, dash = null) {
    const P = track.pts, r2 = reach * reach;
    ctx.beginPath();
    let open = false;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], inside = (p.x - cx) ** 2 + (p.y - cy) ** 2 < r2;
      if (!inside) { open = false; continue; }
      if (open) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); open = true; }
    }
    ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    ctx.setLineDash(dash || []);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /** A rectangle `len` × `dep` m centred on (x, y), turned to heading `h`. */
  function slab(x, y, h, len, dep, colour) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(h);
    ctx.fillStyle = colour; ctx.fillRect(-len / 2, -dep / 2, len, dep);
    ctx.restore();
  }

  function draw(g, alpha = 0, view = {}, ghost = null) {
    if (!W || !H) return;
    const { S, cells, stands, pit } = settle(g.track), track = g.track, car = g.car;
    const x = car.px + (car.x - car.px) * alpha, y = car.py + (car.y - car.py) * alpha;
    let dh = car.h - car.ph; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
    const h = car.ph + dh * alpha;
    // (raised up the screen by the panel's `carUp` %, tuning.js: room for the thumb under the car)
    const carAt = CAR_AT - Math.min(0.3, Math.max(0, (view.carUp || 0) / 100));
    const ppm = carAt * H / Math.max(AHEAD, view.ahead || 0), reach = Math.hypot(W, H) / ppm + 20;
    // The camera's angle follows where the car goes, eased over a quarter of a second (at once on a new run)
    const now = globalThis.performance?.now() ?? 0, dt = Math.min(0.1, lastNow ? (now - lastNow) / 1000 : 0);
    lastNow = now;
    if (camA === null || g !== lastG) { camA = car.th; lastG = g; }
    else { let da = car.th - camA; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; camA += da * (1 - Math.exp(-dt / 0.25)); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = S.ground; ctx.fillRect(0, 0, W, H);
    // The world: metres, y up, turned so the car's way is up the screen, the car in its lower part
    ctx.translate(W / 2, carAt * H); ctx.scale(ppm, -ppm); ctx.rotate(Math.PI / 2 - camA); ctx.translate(-x, -y);

    // The scenery, as plain shapes
    near(cells, x, y, reach, seen);
    for (const it of seen) {
      ctx.fillStyle = it.kind === 'tree' ? (S.trees ? S.trees[it.v % S.trees.length][1] : S.bush[1])
        : it.kind === 'bush' ? S.bush[it.v % 2] : it.kind === 'rock' ? S.rock[it.v % 2] : it.kind === 'hay' ? (S.hay || S.rock)[it.v % 2]
        : it.kind === 'fan' ? CROWD.shirts[it.v % CROWD.shirts.length] : it.kind === 'dead' ? COLOURS.dead : COLOURS.stump;
      ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill();
    }
    for (const st of stands) slab(st.x, st.y, st.h, st.len, st.dep, CROWD.stand);
    if (pit) slab(pit.x, pit.y, pit.h, pit.len, pit.dep, COLOURS.pit);

    // The road: the barriers, the kerbs (red on white), the asphalt, the centre's dashes
    const w = track.pts[0].w, kerb = TUNING.kerb;
    // (a dirt road, scenery.js `surface`: its bank and its loose earth where the rail and the kerb are, no
    // dashes. This view is the fallback, frozen: it draws a ford's stone bridge as a grey band and a bridge as planks,
    // both at the road's full width; the barrier on a bridge is the engine's, 2 m nearer each side)
    const dirt = S.surface === 'dirt';
    along(track, x, y, reach, w + 2 * kerb + 0.8, dirt ? S.bank : COLOURS.rail);
    along(track, x, y, reach, w + 2 * kerb, dirt ? S.shoulder : COLOURS.kerb);
    if (!dirt) along(track, x, y, reach, w + 2 * kerb, COLOURS.kerbRed, [4, 4]);
    along(track, x, y, reach, w, S.road);
    if (!dirt) along(track, x, y, reach, 0.25, COLOURS.centre, [4, 6]);
    const across = (p, len, colour) => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.h); ctx.fillStyle = colour; ctx.fillRect(-len / 2, -w / 2, len, w); ctx.restore(); };
    for (const f of track.fords || []) across(f, f.len, '#a39a8c');
    for (const n of track.narrow || []) { const p = track.pts.find(q => q.s >= n.s) || track.pts[0]; across(p, n.len, '#8f6d47'); }

    // The ramps: a wedge across the road, its lip lighter
    for (const r of track.ramps) {
      ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.h);
      ctx.fillStyle = COLOURS.ramp; ctx.fillRect(-r.len, -w / 2, r.len, w);
      ctx.fillStyle = COLOURS.rampEdge; ctx.fillRect(-0.6, -w / 2, 0.6, w);
      ctx.restore();
    }
    // The lines ahead: the next one yellow, the finish chequered
    track.gates.forEach((gt, i) => {
      // (a passed gate stays standing, as in the 3D scene: the owner, 2026-12-10)
      if (g.mode === 'done') return;
      const finish = i === track.gates.length - 1;
      ctx.save(); ctx.translate(gt.x, gt.y); ctx.rotate(gt.h);
      if (finish) for (let k = 0; k < 12; k++) { ctx.fillStyle = k % 2 ? COLOURS.finishDark : COLOURS.finishLight; ctx.fillRect(-0.6, -w / 2 + k * w / 12, 1.2, w / 12); }
      else { ctx.fillStyle = i === g.gate ? COLOURS.gateNext : COLOURS.gate; ctx.fillRect(-0.3, -w / 2, 0.6, w); }
      ctx.restore();
    });

    // What lies on the road (pickups.js `padLook`): the pads, their chevrons sliding up the road (still
    // for less motion), and the arch's bar across its part of the road; a pad is paint, there every lap
    const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(',')})`, padNow = REDUCED() ? 0 : now;
    (track.pickups || []).forEach(pk => {
      if (Math.hypot(pk.x - x, pk.y - y) > reach) return;
      const L = padLook(pk.kind, padNow), A = L.half - 0.3, k = CHEV.arm;
      ctx.save(); ctx.translate(pk.x, pk.y); ctx.rotate(pk.h);
      ctx.fillStyle = css(L.edge); ctx.fillRect(L.x0 - 0.2, -L.half - 0.2, L.len + 0.4, 2 * L.half + 0.4);
      ctx.fillStyle = css(L.base); ctx.fillRect(L.x0, -L.half, L.len, 2 * L.half);
      for (const ch of L.chevrons) {
        const d = ch.x, tip = d + CHEV.len;
        ctx.fillStyle = css(ch.colour); ctx.beginPath();
        ctx.moveTo(d, A); ctx.lineTo(tip, 0); ctx.lineTo(d, -A); ctx.lineTo(d - k, -A); ctx.lineTo(tip - k, 0); ctx.lineTo(d - k, A); ctx.fill();
      }
      if (pk.kind === 'arch') { ctx.fillStyle = '#ff8a1f'; ctx.fillRect(-0.4, -ARCH_HALF - 0.4, 0.8, 2 * ARCH_HALF + 0.8); }
      ctx.restore();
    });
    // The cars: the ghost, pale; then the player's, its shadow first, larger while it flies
    const lv = livery(), lk = liveryKey(lv);
    if (!art || art.lk !== lk || Math.abs(art.ppm - ppm) > art.ppm * 0.1) art = { ppm, lk, body: carSprite(ppm * dpr, lv), shadow: shadowSprite(ppm * dpr, S.shadow), ghosts: {} };
    const sprite = (a, sx, sy, sh, k = 1) => { ctx.save(); ctx.translate(sx, sy); ctx.rotate(sh); ctx.scale(k, k); ctx.drawImage(a.img, -a.hx, -a.hy, 2 * a.hx, 2 * a.hy); ctx.restore(); };
    // (each ghost in the colour and the design its driver raced in: livery.js ghostColour, ghostPattern)
    for (const gh of [].concat(ghost || [])) if (Math.hypot(gh.x - x, gh.y - y) > 0.5) {
      const paint = gh.colour || 'pink', pattern = gh.pattern || 'plain', gk = ghostCarKey(paint, pattern, gh.co);
      const body = art.ghosts[gk] ||= carSprite(ppm * dpr, { colour: paint, number: 0, pattern, co: gh.co });
      ctx.globalAlpha = 0.45 * (gh.vanish ?? 1); sprite(body, gh.x, gh.y, gh.h); ctx.globalAlpha = 1;
    }
    const z = Math.max(0, car.z || 0);
    sprite(art.shadow, x + S.sun[0] * (0.35 + z * 0.9), y + S.sun[1] * (0.35 + z * 0.9), h);
    // The turbo's flame behind it, the colour of its level
    if (g.boost > 0) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(h);
      ctx.fillStyle = DRIFT_COLOURS[g.boostLevel] || DRIFT_COLOURS[1];
      ctx.beginPath(); ctx.moveTo(-2.1, -0.5); ctx.lineTo(-4.4, 0); ctx.lineTo(-2.1, 0.5); ctx.fill();
      ctx.restore();
    }
    sprite(art.body, x, y, h, 1 + z * 0.12);
  }

  return { draw, resize, dispose() {}, kind: '2d' };
}
