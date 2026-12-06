level: patch

- **End-to-end tools: a check of the live site reads the live database.** With the tests' own database running on the machine, a script pointed at juegosdesalon.cl had its Firebase requests sent to that database too, so a live board looked empty (Derrape's week board, 2026-12-06); `liveSite()` keeps production for it.
