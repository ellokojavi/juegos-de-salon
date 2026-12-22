# 🥂 Una copa para cerrar el año (`new-year-cup`)

The splash of the New Year's cup, December 29 to 31 (the owner, 2026-12-22). The whole campaign, its images and the
outreach plan: [`marketing/new-year-cup/`](../../../new-year-cup/README.md).

| | |
|---|---|
| Texts | kicker with the dates, the title, one card that says what it is and «🏆 Entrar a la copa»; es, en, pt |
| Button | `/cup/?new-year`: the open cup, which **the owner creates first** at `/cup/?create=new-year-open` |
| Clip | [`teaser/new-year.html`](../../teaser/new-year.html): three calendar pages light up with the cup's three games, read from the preset, and the trophy rises among fireworks; an 8 s loop, no seam |
| Audience | everyone but a phone's first visit, which gets the welcome |
| Dates | `2026-12-25T15:00:00Z` (noon in Chile, 07:00 Pacific) to `2026-12-31T03:00:00Z` (19:00 Pacific on the 30th, midnight in Chile), when sign-up closes |
| On | asks `openCup()` (`open-cup.js`) before it shows: only from then, with the cup created, sign-up open, room left, and never to someone in it |
| Usability | full pass before merging (D-355) |

Screenshots at 390 px: [es](es-390.jpg) · [en](en-390.jpg) · [pt](pt-390.jpg).
