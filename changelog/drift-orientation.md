level: patch

- **Derrape (lab) asks how you play, upright or sideways**: the first «Empezar» opens «📱 ¿Cómo juegas?» (Vertical or Horizontal, «No volver a preguntar»); Horizontal with the phone upright holds it sideways on Android or waits for the turn («Gira tu teléfono», «Seguir vertical»); upright, every fourth race a pill says it can be turned. Kept on the phone (`orient.js`).
- **Tests: a game's start steps stay the same in both e2e tables** (`tools/e2e/start-steps.test.mjs`): a path in `paths.mjs` that starts a game as `conformance.mjs` START does takes all of START's steps; the languages check had stopped on «¿Cómo juegas?», red on CI only.
