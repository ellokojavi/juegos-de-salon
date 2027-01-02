/**
 * Twelve Yards: the faces, painted (canvas 2D). Each of the four players in six expressions, one picture with all of them: seen from the front, a square is 22 cm wide and
 * as tall as a head, chin at the foot. What is not painted is left clear, and the skin of the head shows.
 *
 *   paintFaces(ctx, looks)   looks: [{ iris, brow, mark }…]   → COLS expressions across, a row for each
 *   EXPRESSIONS              { calm, joy, grief, shout, blink, fierce } → column
 */
export const SIZE = 256, EXPRESSIONS = Object.freeze({ calm: 0, joy: 1, grief: 2, shout: 3, blink: 4, fierce: 5 }), COLS = 6;
const INK = '#1a1026';

/** An eye, its middle at (0, 0), `s` 1 for his left (the picture's right): the lid a heavy stroke that thickens outward, a tall iris with its light. `open` 0 to 1, `tilt` how far the outer end goes up. */
function eye(g, s, { open = 1, tilt = 0.12, iris, wide = 1, look = 0, small = 1 }) {
  g.save(); g.scale(s, 1);
  const w = 27 * wide, h = 23 * open, up = -tilt * w;
  // The white, and inside it the iris
  g.beginPath(); g.moveTo(-w, 7); g.quadraticCurveTo(-w * 0.55, -h * 0.98, w * 0.25, -h + up * 0.5); g.quadraticCurveTo(w * 0.85, -h * 0.72 + up, w, up + 2); g.quadraticCurveTo(w * 0.72, 15 * open + 4, 0, 17 * open + 4); g.quadraticCurveTo(-w * 0.72, 15, -w, 7); g.closePath();
  g.fillStyle = '#ffffff'; g.fill(); g.save(); g.clip();
  g.fillStyle = 'rgb(120 110 170 / 0.45)'; g.fillRect(-w - 4, -h - 14, 2 * w + 8, h * 0.62 + 10);
  const x = -1 + look * 8 * s, rx = 14.5 * small, ry = 20 * small; const c = g.createLinearGradient(0, -ry, 0, ry); c.addColorStop(0, INK); c.addColorStop(0.42, iris[0]); c.addColorStop(1, iris[1]);
  g.fillStyle = c; g.beginPath(); g.ellipse(x, 0, rx, ry, 0, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.beginPath(); g.ellipse(x, 0, 6.2 * small, 9.5 * small, 0, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 6 * s, -8.5, 5.4, 6.6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 6 * s, 9, 2.6, 3.2, 0, 0, 7); g.fill(); g.restore();
  // The lid, from thin to thick, with its corner of lashes; and a fold over it
  g.fillStyle = INK; g.beginPath(); g.moveTo(-w - 2, 9); g.quadraticCurveTo(-w * 0.55, -h * 1.02, w * 0.25, -h - 1 + up * 0.5); g.quadraticCurveTo(w * 0.9, -h * 0.74 + up, w + 9, up - 3); g.quadraticCurveTo(w * 0.95, up + 3, w - 1, up + 7); g.quadraticCurveTo(w * 0.8, -h * 0.5 + up, w * 0.25, -h + 9 + up * 0.5); g.quadraticCurveTo(-w * 0.5, -h * 0.7, -w - 2, 9); g.fill();
  g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.1, 17.5 * open + 4); g.quadraticCurveTo(w * 0.6, 16 * open + 4, w * 0.88, 9 + up); g.stroke();
  g.restore();
}
/** A closed eye: an arc, up (`joy`) or down. */
function shut(g, s, joy) { g.save(); g.scale(s, 1); g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 6.5; g.beginPath(); if (joy) { g.moveTo(-23, 9); g.quadraticCurveTo(0, -25, 25, 7); } else { g.moveTo(-23, -1); g.quadraticCurveTo(0, 15, 25, -3); } g.stroke(); if (!joy) { g.lineWidth = 3; g.beginPath(); g.moveTo(20, 2); g.lineTo(28, 7); g.stroke(); } g.restore(); }
/** An eye squeezed with pain: > <. */
function squeezed(g, s) { g.save(); g.scale(s, 1); g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(24, -15); g.lineTo(-16, 2); g.lineTo(24, 13); g.stroke(); g.restore(); }
function brow(g, s, { at = -44, slant = 0.25, thick = 10, colour, bend = -5 }) { g.save(); g.scale(s, 1); g.translate(0, at); g.fillStyle = colour; g.beginPath(); const a = 30 * slant; g.moveTo(-28, a); g.quadraticCurveTo(0, bend + a * 0.1 - thick * 0.5, 32, -a * 0.9 - 2); g.quadraticCurveTo(2, bend + thick * 0.75 + a * 0.1, -26, a + thick); g.closePath(); g.fill(); g.restore(); }

/** One face in its square: the chin at (128, 256). */
function face(g, { iris, brow: hairs, mark }, kind) {
  const E = { x: 42, y: 134 }, both = f => { for (const s of [1, -1]) { g.save(); g.translate(128 + s * E.x, E.y); f(s); g.restore(); } }, lids = o => both(s => eye(g, s, { iris, ...o })), brows = o => both(s => brow(g, s, { colour: hairs, ...o }));
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK;
  const nose = () => { g.lineWidth = 3.4; g.beginPath(); g.moveTo(133, 170); g.lineTo(124, 176); g.stroke(); };
  const mouth = (top, low, wide, { teeth = true, tongue = true, y = 200 } = {}) => {
    const shape = () => { g.beginPath(); g.moveTo(128 - wide, y + top); g.quadraticCurveTo(128, y + top + 7, 128 + wide, y + top); g.quadraticCurveTo(128 + wide * 0.8, y + low, 128, y + low); g.quadraticCurveTo(128 - wide * 0.8, y + low, 128 - wide, y + top); g.closePath(); };
    shape(); g.fillStyle = '#6d1226'; g.fill(); g.save(); g.clip(); if (tongue) { g.fillStyle = '#e0566b'; g.beginPath(); g.ellipse(128, y + low + 3, wide * 0.62, (low - top) * 0.42, 0, 0, 7); g.fill(); } if (teeth) { g.fillStyle = '#fff'; g.fillRect(128 - wide, y + top - 4, wide * 2, Math.max(8, (low - top) * 0.28) + 4); } g.restore(); shape(); g.lineWidth = 4; g.stroke();
  };
  if (kind === 'calm' || kind === 'fierce') { const hard = kind === 'fierce'; lids({ open: hard ? 0.78 : 0.96, tilt: hard ? 0.3 : 0.16, small: hard ? 0.86 : 1 }); brows({ at: hard ? -33 : -41, slant: hard ? 0.5 : 0.26, thick: hard ? 12 : 10 }); nose(); g.lineWidth = 4; g.beginPath(); if (hard) { g.moveTo(106, 207); g.quadraticCurveTo(128, 199, 150, 205); } else { g.moveTo(109, 203); g.quadraticCurveTo(130, 208, 148, 201); } g.stroke(); if (hard) { g.lineWidth = 2.5; for (const s of [1, -1]) { g.beginPath(); g.moveTo(128 + s * 9, 112); g.lineTo(128 + s * 6, 121); g.stroke(); } } }
  if (kind === 'blink') { both(s => shut(g, s, false)); brows({ at: -40, slant: 0.2 }); nose(); g.lineWidth = 4; g.beginPath(); g.moveTo(109, 203); g.quadraticCurveTo(130, 208, 148, 201); g.stroke(); }
  if (kind === 'joy') { both(s => shut(g, s, true)); brows({ at: -47, slant: -0.05, bend: -10 }); nose(); mouth(-9, 33, 33); g.fillStyle = 'rgb(255 110 120 / 0.4)'; for (const s of [1, -1]) { g.beginPath(); g.ellipse(128 + s * 68, 168, 15, 8, 0, 0, 7); g.fill(); } }
  if (kind === 'grief') {
    both(s => squeezed(g, s)); brows({ at: -38, slant: -0.42, thick: 10, bend: 2 }); nose(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(103, 214); g.quadraticCurveTo(128, 194, 153, 214); g.quadraticCurveTo(128, 223, 103, 214); g.fill(); g.lineWidth = 4; g.stroke(); g.lineWidth = 2.4; for (const x of [115, 128, 141]) { g.beginPath(); g.moveTo(x, 203); g.lineTo(x, 218); g.stroke(); }
    // (tears, that stay where they are)
    for (const s of [1, -1]) { g.fillStyle = '#bfeaff'; g.strokeStyle = '#4aa3d8'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(128 + s * 64, 142); g.quadraticCurveTo(128 + s * 80, 168, 128 + s * 66, 174); g.quadraticCurveTo(128 + s * 53, 168, 128 + s * 64, 142); g.fill(); g.stroke(); }
  }
  if (kind === 'shout') { lids({ open: 1.02, tilt: 0.3, small: 0.74 }); brows({ at: -40, slant: 0.55, thick: 12 }); nose(); mouth(-12, 41, 27); g.strokeStyle = INK; g.lineWidth = 2.5; for (const s of [1, -1]) { g.beginPath(); g.moveTo(128 + s * 9, 104); g.lineTo(128 + s * 6, 115); g.stroke(); } }
  // What is his own: a plaster over the nose, or a line on each cheek
  if (mark === 'plaster') { g.save(); g.translate(128, 158); g.rotate(-0.06); g.fillStyle = '#fff3df'; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.roundRect(-21, -6.5, 42, 13, 6); g.fill(); g.stroke(); g.restore(); }
  if (mark === 'cheeks') { g.strokeStyle = 'rgb(26 16 38 / 0.55)'; g.lineWidth = 2.6; for (const s of [1, -1]) for (const d of [0, 7, 14]) { g.beginPath(); g.moveTo(128 + s * (62 + d), 164); g.lineTo(128 + s * (58 + d), 173); g.stroke(); } }
}
export function paintFaces(g, looks) {
  const names = Object.keys(EXPRESSIONS);
  looks.forEach((look, row) => names.forEach((name, col) => { g.save(); g.translate(col * SIZE, row * SIZE); g.beginPath(); g.rect(0, 0, SIZE, SIZE); g.clip(); face(g, look, name); g.restore(); }));
}
