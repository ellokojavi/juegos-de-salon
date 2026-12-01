/**
 * Derrape v2: the prototype of the arcade handling (docs/rally/v2/handling.md), kept as the reference
 * the plan's numbers come from. It is NOT the game's engine: it is a 100-line model of the proposed
 * one (flat out by default, the wheel asks for a share of what the tyres hold, a drift holds more and
 * charges a turbo, walls the car slides along), driven by the same simulated thumbs as the calibration
 * (delay, hand speed, shake), on today's weekly circuits scaled up and widened, without relief.
 *
 *   node tools/generators/drift-v2-proto.mjs                       the table: lap, wall touches, drift, speeds per level
 *   P='{"top":46,"lat":24}' node tools/generators/drift-v2-proto.mjs   the same with values changed
 *
 * What it showed (2026-11-30, the values below): every level laps every circuit without getting stuck;
 * the median speed of all three is 40 to 42 m/s of a top of 44 (today the intermediate's is 22 of 62);
 * the novice touches a wall 2.8 times a lap and is 12 % slower than the expert, the intermediate 5 %.
 * Without the automatic drift the intermediate hits 60 % more walls and never sees the turbo. With
 * cheap walls (wallMu 0.35, no flat loss) riding the wall was as fast as braking: the walls must cost.
 * Delete this file when the engine itself passes drift-humans.test.mjs with the plan's targets (phase V1).
 */
const E = await import('../../public/labs/drift/engine.js');
const { TRACKS, ROTATION } = await import('../../public/labs/drift/tracks.js');
const { seeded } = await import('../../public/labs/drift/scenery.js');
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const DT = 1 / 120;
const P = Object.assign({ scale: 1.3, width: 12, margin: 1.5, top: 44, accel: 14, brake: 30, coast: 6, lat: 22, driftK: 1.4, driftDrag: 1.5, scrub: 3, rMin: 7,
  assist: 1.2, wallMu: 1, wallOut: 0.05, turboTop: 1.2, turboAcc: 22, levels: [0.45, 1.0, 1.7], turbo: [0.6, 1.0, 1.5], autoDrift: 0.8, autoHold: 0.25, wallFlat: 0.2, stun: 0.35, hardLoss: 0.35, autoRate: 0.6 }, JSON.parse(process.env.P || '{}'));
function track(id) {
  const st = TRACKS[id], k = P.scale;
  return E.buildTrack({ id, loop: true, laps: 1, gates: 4, relief: false, surface: 'asphalt', pieces: st.pieces.map(([kind, a, b]) => (kind === 'S' ? ['S', a * k] : [kind, a * k, b])) });
}
function newCar(t) { const p = t.pts[0]; const c = { x: p.x, y: p.y, th: p.h, v: 0, idx: 0, s: 0, drift: 0, charge: 0, boost: 0, hold: 0, let: 0, hits: 0, hard: 0, lost: 0 }; locate(t, c); return c; }
function locate(t, c) {
  const n = t.pts.length - 1; let best = 1e9, bi = c.idx;
  for (let d = -6; d <= 14; d++) { const i = (((c.idx + d) % n) + n) % n, p = t.pts[i], q = (p.x - c.x) ** 2 + (p.y - c.y) ** 2; if (q < best) { best = q; bi = i; } }
  if (bi < c.idx - n / 2) c.lap = (c.lap || 0) + 1;
  c.idx = bi; const p = t.pts[bi]; c.side = -(c.x - p.x) * Math.sin(p.h) + (c.y - p.y) * Math.cos(p.h); c.tan = p.h; c.k = p.k;
}
function step(t, c, inp) {
  const top = P.top * (c.boost > 0 ? P.turboTop : 1);
  // speed
  if (inp.brake > 0) c.v -= P.brake * inp.brake * DT;
  else if (inp.go && !(c.stun > 0)) c.v += (P.accel * Math.max(0, 1 - (c.v / top) ** 2) + (c.boost > 0 ? P.turboAcc * Math.max(0, 1 - c.v / top) : 0)) * DT;
  else c.v -= P.coast * DT;
  if (c.v > top) c.v -= (c.v - top) * 2 * DT;
  // drift state
  const hard = Math.abs(inp.steer) > P.autoDrift && c.v > 0.5 * P.top;
  if (!c.drift) { c.hold = hard && inp.auto ? c.hold + DT : 0; if (c.hold > P.autoHold || (inp.hand && Math.abs(inp.steer) > 0.3 && c.v > 0.4 * P.top)) { c.drift = Math.sign(inp.steer); c.charge = 0; c.let = 0; c.rate = inp.hand ? 1 : P.autoRate; } }
  else { c.let = Math.abs(inp.steer) < 0.25 || Math.sign(inp.steer) !== c.drift ? c.let + DT : 0; c.charge += DT * c.rate;
    if (c.let > 0.2 || c.v < 0.35 * P.top) { const lv = P.levels.filter(x => c.charge >= x).length; if (lv && inp.go) c.boost = P.turbo[lv - 1]; c.drift = 0; c.hold = 0; } }
  c.boost = Math.max(0, c.boost - DT); c.stun = Math.max(0, (c.stun || 0) - DT);
  // turn: the wheel asks for a share of what the tyres hold
  const wmax = Math.min(P.lat * (c.drift ? P.driftK : 1) / Math.max(c.v, 1), c.v / P.rMin);
  let w = -inp.steer * wmax;
  w += P.assist * wrap(c.tan - c.th) * (1 - Math.abs(inp.steer)) * Math.min(1, c.v / 10);
  c.th = wrap(c.th + w * DT);
  c.v = Math.max(0, c.v - (P.scrub * inp.steer * inp.steer * (c.v / P.top) + (c.drift ? P.driftDrag : 0)) * DT);
  c.x += Math.cos(c.th) * c.v * DT; c.y += Math.sin(c.th) * c.v * DT; c.s += c.v * DT;
  locate(t, c);
  // walls
  const half = P.width / 2 + P.margin - 0.9;
  if (Math.abs(c.side) > half) {
    const sg = Math.sign(c.side), d = wrap(c.th - c.tan), vn = c.v * Math.sin(d) * sg;   // into the wall when > 0
    const p = t.pts[c.idx]; c.x -= (-Math.sin(p.h)) * (c.side - sg * half); c.y -= Math.cos(p.h) * (c.side - sg * half);
    if (vn > 0) { c.v = Math.max(0, (c.v * Math.cos(d) - P.wallMu * vn) * (1 - P.wallFlat - (vn > 12 ? P.hardLoss : 0))); c.stun = P.stun; c.boost = 0; c.th = wrap(c.tan - sg * P.wallOut); c.hits++; c.lost += vn; if (vn > 12) c.hard++; if (c.drift) { c.drift = 0; c.charge = 0; } }
  }
}
// A thumb: aims at the centreline ahead, late and shaky; go always; brakes or drifts by level
const LV = { novice: { delay: 0.34, hand: 600, shake: 10, look: 0.5, guess: 0.5, auto: true, brake: 0, flick: false },
  intermediate: { delay: 0.24, hand: 900, shake: 6, look: 0.5, guess: 0.65, auto: true, brake: 0, flick: false },
  expert: { delay: 0.16, hand: 1400, shake: 3, look: 0.55, guess: 0.8, auto: true, brake: 1, flick: true } };
function driver(L, seed) {
  const rnd = seeded(seed), gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / Math.SQRT1_2; };
  const lag = Math.round(L.delay / DT), q = []; let thumb = 0, wob = 0, lastTh = 0;
  return (t, c) => {
    const n = t.pts.length - 1, at = i => t.pts[((i % n) + n) % n];
    const ahead = 8 + c.v * L.look, tg = at(c.idx + Math.round(ahead / 2));
    const yaw = wrap(c.th - lastTh) / DT; lastTh = c.th; const lead = L.delay * L.guess;
    const px = c.x + Math.cos(c.th) * c.v * lead, py = c.y + Math.sin(c.th) * c.v * lead, ph = c.th + yaw * lead;
    const err = wrap(Math.atan2(tg.y - py, tg.x - px) - ph), dist = Math.hypot(tg.x - px, tg.y - py) || 1;
    const kWant = 2 * Math.sin(err) / dist, wmax = Math.min(P.lat * (c.drift ? P.driftK : 1) / Math.max(c.v, 1), c.v / P.rMin);
    const want = clamp(-(kWant * c.v) / Math.max(wmax, 1e-3), -1, 1) * 75;
    // the expert brakes for what a drift cannot hold
    let brake = 0, hand = false;
    if (L.brake) { let lim = 1e9; const reach = Math.round((c.v * c.v / (2 * P.brake) + 20) / 2);
      for (let i = c.idx; i < c.idx + reach; i++) { const k = Math.abs(at(i).k); if (!k) continue; const vm = Math.sqrt(P.lat * P.driftK * 0.92 / k), d = (i - c.idx) * 2; lim = Math.min(lim, Math.sqrt(vm * vm + 2 * P.brake * 0.7 * d)); }
      if (c.v > lim + 1) brake = 1; }
    if (L.flick && !c.drift && Math.abs(at(c.idx + 5).k) > 1 / 160 && Math.abs(want) > 20) hand = true;
    q.push({ want, brake, hand }); const a = q.length > lag ? q.shift() : { want: 0, brake: 0, hand: false };
    thumb += clamp(a.want - thumb, -L.hand * DT, L.hand * DT);
    wob += (-wob / 0.35 + gauss() * L.shake * Math.sqrt(2 / 0.35) / Math.sqrt(DT)) * DT;
    const x = clamp((thumb + wob) / 75, -1, 1);
    return { steer: x * (0.5 + 0.5 * x * x), go: true, brake: a.brake, hand: a.hand, auto: L.auto };
  };
}
const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];
const out = {};
for (const level of ['expert', 'intermediate', 'novice']) {
  const laps = [], hits = [], hard = [], vs = [], lens = []; let drift = 0, boost = 0, T = 0, stuck = 0;
  for (const id of ROTATION) { const t = track(id), c = newCar(t), d = driver(LV[level], level + id); lens.push(t.length);
    // a flying lap after one to get going: lap 2's time
    let t0 = null, h0 = 0, hh0 = 0, i = 0;
    for (; i < 120 * 200; i++) { step(t, c, d(t, c)); if ((c.lap || 0) === 1 && t0 === null) { t0 = i; h0 = c.hits; hh0 = c.hard; }
      if (t0 !== null) { T++; if (c.drift) drift++; if (c.boost > 0) boost++; if (i % 12 === 0) vs.push(c.v); }
      if ((c.lap || 0) === 2) break; }
    if ((c.lap || 0) < 2) { stuck++; continue; }
    laps.push((i - t0) * DT); hits.push(c.hits - h0); hard.push(c.hard - hh0); }
  out[level] = q(laps, .5);
  console.log(level.padEnd(12), 'lap s', q(laps, .5).toFixed(1), `(${q(laps, 0).toFixed(1)}–${q(laps, 1).toFixed(1)})`, 'len', q(lens, .5).toFixed(0), '| wall touches/lap', (hits.reduce((a, b) => a + b, 0) / hits.length).toFixed(1), 'hard', (hard.reduce((a, b) => a + b, 0) / hard.length).toFixed(2), '| drift', (drift / T * 100).toFixed(0) + '%', 'turbo', (boost / T * 100).toFixed(0) + '%', '| v p10/p50/p90', q(vs, .1).toFixed(0), q(vs, .5).toFixed(0), q(vs, .9).toFixed(0), 'stuck', stuck);
}
console.log('ratios: intermediate', (out.intermediate / out.expert).toFixed(2), 'novice', (out.novice / out.expert).toFixed(2));
