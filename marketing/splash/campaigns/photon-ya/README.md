# 💫 Fotón's launch (`photon-ya`)

💫 Fotón's arrival as a sequence of the game's own (`look: 'sequence'` in `public/assets/js/splash.js`; the
module is `public/photon/launch.js`, its sheet `public/photon/launch.css`): no window and no clip, drawn live
over the home page with the game's scene and engine. The page behind is held still (`lockPage`).

| | |
|---|---|
| Sequence | a neon tube draws itself round the screen; the page trembles (with the phone's vibrator on Android) and «Algo se está tragando los juegos…» stays 1.8 s to be read; the game's black hole takes the page in, piece by piece; the white hole gives out a board, «…y devuelve uno nuevo.»; the lantern fires, a mirror the wrong way sends the light onto an asteroid; «Gira el espejo»: a tap turns it, or it turns by itself after 1.5 s; every star lit, the light runs into the tube; 💫 Fotón, the tagline, three points, ▶ Jugar and «Ahora no». ✕ and «Ahora no» are there from the first frame, and leaving gives the page back as it was |
| Points | ⏱️ Cada etapa completada **suma tiempo al reloj** · 🧠 Cada tablero tiene **una sola respuesta** · 📅 Los tableros del día, **iguales para todos** (es, en, pt); at the tagline's size, in white (the owner, 2026-12-12). Hidden on a phone under 700 px tall, so the board keeps its room |
| Length | about 16 s to the buttons |
| When | **a week from the launch** (the owner, 2026-12-12): its `until` in Firebase `splash/photon-ya`, set by the launch |
| Waits for | `requires: ['photon']`: unseen until flags/photon is on for the visitor (D-517) |
| Seen | shown, it counts as seen however it is left (it needs no clip, so it never waits for one) |
| Preview | `/?splash=photon-ya`; `/?splash=photon-ya&paused` (the panel's) shows the last screen at once; `/labs/photon/launch/` replays it over the home page in a frame |
| Made | PRs #2269 (the prototype and its rounds with the owner, 2026-12-09), #2319 and #2320 (the points), and the launch preparation |

Screenshots: `es-390.jpg`, `en-390.jpg`, `pt-390.jpg`, the last screen at 390 × 844.
