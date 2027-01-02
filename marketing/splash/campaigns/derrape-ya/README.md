# 🛞 Derrape's launch (`derrape-ya`)

🛞 Derrape's arrival as a **launch splash** (`look: 'launch'`, `public/assets/js/splash-launch.js`): not a
window but a full-screen sequence over the home page, which stays still behind it and takes no tap.

| | |
|---|---|
| Sequence | the home page fades to black; «Un nuevo juego de destreza ha llegado a Juegos de Salón» and «¿Estás listo?» while the stars come in; the countdown 3, 2, 1, «¡A jugar!» lasts as long as the fall through the night sky onto the race; over it the 🛞 turning on its axle, «Derrape» and five points one by one (their bands see-through once in, lighter still once all five are); then ▶ Jugar and «Ahora no». No shaking, no phone vibration (the owner, 2026-12-05) |
| Points | in this order (the owner, 2026-12-05: how you play first): 👆 play with just one finger · 🔥 the more you drift, the faster you go · 📅 a new track every week · 👻 race yourself, your friends and the computer · 🏆 solo, in La Copa and Uno al día; in es, en and pt. Once all five are in, their bands go lighter (30 %) so the race shows behind them. The 🛞 sits at least 64 px down, clear of a camera hole (the owner's Pixel 9) |
| Clip | the real engine and 3D scene (`marketing/splash/drift-clip.mjs --w 540 --h 1170 --venues city:3.2:clear:night,island::clear:morning,woods::clear:morning,desert::clear:morning,lakes::clear:morning,forest::clear:morning,plain::clear:morning --seconds 23 --name drift-launch --split 7.2 --crf 28 --crf2 32`; each venue's hour pinned, since the game lights it by the clock; re-shot 2026-12-05 with the softer drift smoke of #2167): one road dressed as seven venues in turn, a 22.2 s loop, in two files: `drift-launch-1.mp4` (the night city without rain, what the fall lands on, its sky the stars' own #07091d, 7.2 s, ~0.8 MB) and `drift-launch-2.mp4` (the rest, ~1.8 MB: lighter, since the points' bands cover it, the owner 2026-12-05); `drift-launch-start.jpg` the poster, `drift-launch.jpg` the still |
| Loading | the first file is fetched when the sequence starts (~10 s of words and stars need nothing), the second once the first is in; until then the first loops alone. If the first is not in when the fall is due, the sequence waits on the starry sky with a spinner and «Ahora no»; a failed load says so |
| Seen | shown whole, or left by Play / ✕ / Not now while it ran fine: seen. Left while waiting for its clip or after a failed load: it comes back on the next visit, at most 3 times (`juegos-de-salon:splash-lanzamiento`). Offline it does not open |
| Waits for | `requires: ['drift']`: unseen until flags/drift is on for the visitor (D-517) |
| Checked by | `tools/e2e/splash/launch.mjs` (whole, late clip, failed clip, the still preview) and `public/assets/js/splash-launch.test.mjs` |

## History

- **2026-12-04/05:** designed with the owner over seven rounds of prototypes and a video for the testers
  (variant A: the stars come in behind the words, the countdown is the fall, no shaking).
