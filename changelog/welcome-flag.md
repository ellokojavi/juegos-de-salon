level: patch

- **Lab: the first-visit welcome on the home page, behind the flag `welcome`.** A phone that has never been here gets «Bienvenido a Juegos de Salón» (what the site is, then the games as a row of clips to swipe, the kinds to narrow it and the dice) in place of a campaign's splash, once; `/?welcome` shows it on demand. Off for players until the owner turns it on in `/labs/`.
- **A first visit no longer misses the games launched by a flag**: when the phone's first flags arrived before the home page compared them, the list stayed without those games until the next visit.
- **Lab: the welcome's filters are the home page's rows** (Populares, Nuevos, Solo o con amigos, Destreza, Lógica, Cultura), with the same names and games (D-643), and every game plays a clip of real play from the middle of a game in it (twenty new takes; none shows a game's end).
- **Lab: «Bienvenido a Juegos de Salón»**, and its four points drawn anew, in looks to compare side by side at `/labs/welcome/points/`; the welcome shows «Más de 25 juegos» in tornasol over three small tiles (C3, the owner's choice); `?points=<look>` shows one in the welcome.
- **Lab: the welcome's filters are all in sight**, on two or three lines, instead of a row that slides; on a short phone the card's clip gets wider than tall to make room.
- **A stylesheet a page adds as it runs now carries the release in its address** (`loadCss`): after a release, a browser or the CDN could keep serving the old one for up to ten minutes.
- **Lab: the welcome comes on the phone's first visit to the home page**, even when it first played a game from a shared link.
