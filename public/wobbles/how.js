/**
 * Tembleque / The Wobbles: how to play, as each level's start card drew it (its moving pictures and its words),
 * now on the cover's «Cómo se juega» for the level on the lever (the owner, 2026-11-30; lab: flag wobbles-how).
 * The pictures are copied from easy/index.html and hard/index.html, the texts are in rules.js (`pasos`); the
 * styles are in how.css. Off, each level keeps its own card.
 */
/* ---------- easy: the claw, the level's bubble, the lives ---------- */
const EASY = [
  `<svg viewBox="0 0 112 80" aria-hidden="true">
    <defs><linearGradient id="tabla1"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff2e88"/></linearGradient></defs>
    <line x1="8" y1="10" x2="104" y2="10" stroke="#8f7bd6" stroke-width="2" stroke-linecap="round"/>
    <g class="a-vaiven">
      <rect x="49" y="6" width="14" height="8" rx="3" fill="#2ee6d6"/><line x1="56" y1="14" x2="56" y2="22" stroke="#2ee6d6" stroke-width="1.2"/>
      <rect class="neon" x="47" y="22" width="18" height="18" rx="2" fill="rgba(46,230,214,0.18)" stroke="#2ee6d6" stroke-width="2"/>
      <line x1="56" y1="44" x2="56" y2="59" stroke="rgba(255,255,255,0.5)" stroke-width="1.2" stroke-dasharray="3 4"/>
    </g>
    <rect x="14" y="62" width="84" height="6" rx="3" fill="url(#tabla1)"/><path d="M52 68h8l5 12h-18z" fill="#1a0b38" stroke="#2ee6d6" stroke-width="1"/>
    <circle cx="94" cy="42" r="5" fill="#fff"/><circle class="a-onda" cx="94" cy="42" r="5" fill="none" stroke="#fff" stroke-width="1.5"/>
  </svg>`,
  `<svg viewBox="0 0 112 80" aria-hidden="true">
    <defs><linearGradient id="tabla3"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff2e88"/></linearGradient></defs>
    <g class="a-vuelca">
      <rect x="14" y="44" width="84" height="6" rx="3" fill="url(#tabla3)"/><rect class="a-verde" x="14" y="44" width="84" height="6" rx="3" fill="#9dff3a"/><rect class="a-rojo" x="14" y="44" width="84" height="6" rx="3" fill="#ff2e4a"/>
      <rect class="neon" x="26" y="29" width="15" height="15" rx="2" fill="rgba(46,230,214,0.18)" stroke="#2ee6d6" stroke-width="2"/>
      <rect class="neon" x="48" y="29" width="15" height="15" rx="2" fill="rgba(46,230,214,0.18)" stroke="#2ee6d6" stroke-width="2"/>
      <rect class="neon" x="44" y="18" width="24" height="9" rx="2" fill="rgba(255,46,136,0.18)" stroke="#ff2e88" stroke-width="2"/>
      <circle class="neon a-rueda" cx="80" cy="36" r="8" fill="rgba(255,210,63,0.18)" stroke="#ffd23f" stroke-width="2"/>
    </g>
    <path d="M52 50h8l6 30h-20z" fill="#1a0b38" stroke="#2ee6d6" stroke-width="1"/>
    <rect x="34" y="57" width="44" height="9" rx="4.5" fill="#0a0320" stroke="rgba(255,255,255,0.35)" stroke-width="1"/><rect x="51" y="59" width="10" height="5" rx="2.5" fill="rgba(157,255,58,0.6)"/>
    <circle class="a-burbuja" cx="56" cy="61.5" r="3" fill="#fff"/>
  </svg>`,
  `<svg viewBox="0 0 112 80" aria-hidden="true">
    <defs><linearGradient id="tabla2"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff2e88"/></linearGradient></defs>
    <path d="M36 36h8l6 34h-20z" fill="#1a0b38" stroke="#2ee6d6" stroke-width="1"/>
    <g transform="rotate(9 40 33)"><rect x="6" y="30" width="64" height="6" rx="3" fill="url(#tabla2)"/>
      <rect class="neon" x="22" y="15" width="15" height="15" rx="2" fill="rgba(46,230,214,0.18)" stroke="#2ee6d6" stroke-width="2"/></g>
    <rect x="0" y="69" width="112" height="11" fill="rgba(23,63,122,0.7)"/><line x1="0" y1="69" x2="112" y2="69" stroke="#2ee6d6" stroke-width="1.5"/>
    <ellipse class="a-salpica" cx="84" cy="69" rx="6" ry="2" fill="none" stroke="#2ee6d6" stroke-width="1.5"/>
    <rect class="neon a-cae" x="74" y="24" width="14" height="14" rx="2" fill="rgba(255,46,136,0.18)" stroke="#ff2e88" stroke-width="2"/>
    <text x="70" y="13" font-size="10">❤️❤️</text><text class="a-vida" x="94" y="13" font-size="10">❤️</text>
  </svg>`,
];

/* ---------- hard: four steps, each with a small moving picture ---------- */
const cube = (x, y, s, [top, right, left]) => `<polygon points="${x},${y - s * 0.5} ${x + s * 0.87},${y} ${x},${y + s * 0.5} ${x - s * 0.87},${y}" fill="${top}"/><polygon points="${x - s * 0.87},${y} ${x},${y + s * 0.5} ${x},${y + s * 1.5} ${x - s * 0.87},${y + s}" fill="${left}"/><polygon points="${x},${y + s * 0.5} ${x + s * 0.87},${y} ${x + s * 0.87},${y + s} ${x},${y + s * 1.5}" fill="${right}"/>`;
const TEAL = ['#5fefe2', '#23ac9f', '#19806f'], ROSE = ['#ff6fae', '#d92574', '#a01a55'];
const discPic = (cx, cy) => `<ellipse cx="${cx}" cy="${cy + 5}" rx="46" ry="26" fill="#3a1464"/><ellipse cx="${cx}" cy="${cy}" rx="46" ry="26" fill="#7a56b8" stroke="url(#rb)" stroke-width="4"/>`;
const pic = inner => `<svg viewBox="0 0 120 84" aria-hidden="true">${inner}</svg>`;
/** The four pictures; `fine` is a mouse (its finger is a pointer), `perfect` the word the green hoop says. */
function hardPics(fine, perfect) {
  const move = pic(`<defs><linearGradient id="rb" x1="0" x2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset=".35" stop-color="#9dff3a"/><stop offset=".65" stop-color="#2ee6d6"/><stop offset="1" stop-color="#ff2e88"/></linearGradient></defs>
    ${discPic(60, 58)}<g class="il-move"><polygon points="60,50 74,58 60,66 46,58" fill="rgba(14,2,34,.55)"/><g class="il-drop">${cube(60, 14, 14, TEAL)}</g><text class="il-finger" x="78" y="46" font-size="18">${fine ? '🖱️' : '👆'}</text></g>`);
  const spin = pic(`<ellipse cx="60" cy="45" rx="46" ry="26.2" fill="#3a1464"/><g transform="translate(60 40) scale(1 .57)"><g class="il-spin"><circle r="46" fill="#7a56b8" stroke="url(#rb)" stroke-width="6"/><path d="M-46 0H46M0 -46V46" stroke="rgba(255,255,255,.3)" stroke-width="1.5"/><rect x="12" y="-30" width="18" height="18" rx="2" fill="#2ee6d6"/><rect x="-30" y="8" width="16" height="16" rx="2" fill="#ff2e88"/></g></g>
    <g transform="translate(60 40)"><g class="il-twist"><circle cx="-24" cy="0" r="6" fill="rgba(255,255,255,.45)" stroke="#fff" stroke-width="1.5"/><circle cx="24" cy="0" r="6" fill="rgba(255,255,255,.45)" stroke="#fff" stroke-width="1.5"/></g></g>
    <rect x="22" y="70" width="76" height="12" rx="6" fill="rgba(0,0,0,.4)" stroke="rgba(46,230,214,.8)"/><path d="M40 73v6M50 73v6M60 72v8M70 73v6M80 73v6" stroke="#ffd23f" stroke-width="1.5" stroke-linecap="round"/><circle class="il-thumb" cx="60" cy="76" r="6" fill="rgba(255,255,255,.4)" stroke="#fff" stroke-width="1.5"/>`);
  const level = pic(`<ellipse class="il-hoop" cx="60" cy="52" rx="54" ry="31" fill="none" stroke="#fff" stroke-width="1.6"/><g class="il-rock">${discPic(60, 52)}${cube(36, 36, 10, TEAL)}<g class="il-second">${cube(84, 36, 10, ROSE)}</g></g><text class="il-ok" x="60" y="13" text-anchor="middle" font-size="12" font-weight="900" fill="#9dff3a">${perfect}</text>`);
  const turnIt = pic(`<g class="il-turn">${cube(60, 22, 20, TEAL)}</g><path d="M22 30a40 30 0 0 1 14-20M98 30a40 30 0 0 0-14-20" fill="none" stroke="#ffd23f" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 4"/>
    <g class="il-hold"><circle cx="60" cy="70" r="10" fill="none" stroke="#ffd23f" stroke-width="2"/><circle cx="60" cy="70" r="6" fill="rgba(255,255,255,.45)" stroke="#fff" stroke-width="1.5"/></g>`);
  return [move, turnIt, spin, level];
}

/**
 * How to play one level, as HTML for the cover's «Cómo se juega»: its steps, each a moving picture with its
 * title and line, and its notes under them. `P` is the language's `pasos` (rules.js); `fine` a mouse, which
 * reads the hard level's mouse steps.
 */
export function howHtml(level, P, { fine = false } = {}) {
  const L = P[level];
  const pics = level === 'hard' ? hardPics(fine, P.perfect) : EASY;
  const step = (n, [title, line]) => `<div class="paso">${pics[n - 1]}<p><b><i>${n}</i>${title}</b>${line}</p></div>`;
  return (L.lema ? `<p class="wb-lema">${L.lema}</p>` : '')
    + `<div class="pasos">${L.steps.map((s, i) => step(i + 1, (fine && L.desk?.[i]) || s)).join('')}</div>`
    + L.notes.map(n => `<p class="nota">${n}</p>`).join('');
}
