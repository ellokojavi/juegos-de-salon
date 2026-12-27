# 🔢 Doblete's launch (`doblete-ya`)

🔢 Doblete's arrival as a sequence of the game's own (`look: 'sequence'` in `public/assets/js/splash.js`; the
module is `public/double-up/launch.js`, its sheet `public/double-up/launch.css`): no window and no clip, drawn live over
the home page with the game's tiles and engine. The page behind is held still (`lockPage`).

| | |
|---|---|
| Sequence | «Nuevo desafío: junta dos iguales…»: two 2s drop onto the page and pull at each other while a hand drags one over, with no word asking for it; **the player's finger moves it and they clap into a 4** (any touch does, or they do it by themselves after 4.6 s), «…para que valgan el doble.»; equal tiles fly in from every side, faster each time, up to 128, and the page trembles; the screen turns into a board of sixteen 128s (16 × 128 = 2048); three swipes make 256, 512 and 1024; «Desliza para juntarlas»: the last swipe is the player's (either way, a tap too), or it plays by itself after 2.2 s; 2048 fills the screen and shrinks into its cell of the game's board, which goes on playing itself; «Nuevo juego:» over 🔢 Doblete, the tagline, three points, ▶ Jugar, «Ahora no» and «Inspirado en 2048, de Gabriele Cirulli.» ✕ is there from the first frame |
| Points | ⏱️ Partes con **60 jugadas** · 🚀 Llegar a 64, 128… **te da más jugadas** · 📅 Cada día un tablero, **igual para todos** (es, en, pt). Hidden on a phone under 700 px tall, so the board keeps its room |
| Sound | the game's own notes, one per tile, higher as it doubles, and its thud from 512 (the owner: with sound); **from the start** (the owner, 2026-12-26): at once where the browser allows it, else from that first merge, as the finger lifts; silent only when muted or when nobody touches |
| Length | about 18 s to the buttons |
| When | **a week from the launch** (the owner, 2026-12-26): 2026-12-27, 7:11 Pacific, to 2027-01-03, 8:00 Pacific, its `until` in Firebase `splash/doblete-ya`, set by the launch |
| Waits for | `requires: ['double-up']`: unseen until flags/double-up is on for the visitor (D-517) |
| Seen | shown, it counts as seen however it is left (it needs no clip, so it never waits for one) |
| Preview | `/?splash=doblete-ya`; `/?splash=doblete-ya&paused` (the panel's) shows the last screen at once |
| Made | from a proposal reviewed round by round with the owner on 2026-12-25 (the last swipe, the sound, the credit, both phrases); the numbers are sized from how wide digits really draw, since the owner's phone draws text 1.26 times bigger |

Screenshots: `es-390.jpg`, `en-390.jpg`, `pt-390.jpg`, the last screen at 390 × 844.
