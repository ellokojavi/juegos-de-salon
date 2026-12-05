level: patch

- **In the lab: Derrape's launch sequence, tuned** (the owner, 2026-12-05, D-637). The home page holds 2 s before going to black; a wait for the clip past 15 s says «Tu conexión está lenta. Puedes esperar o volver más tarde.»; a launch left unfinished comes back on up to 3 different days, counted once a day. `splash-launch.test.mjs` fails if a campaign whose flags are on for everyone still sends Play into `/labs/`, and `launch-check.mjs` checks a launch sequence's Play opens the game's folder.
