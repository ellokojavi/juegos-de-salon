level: patch

- **Labs: «📝 Nota de prueba» in the «T» tab** (lab flag `tester-note`): a tester takes a picture of the screen as it is, even mid-game, marks the area meant with a drag, writes one line and sends it with the page's state; a session reads it with `tools/agents/tester-notes.mjs`, fixes it and marks it done. Players see nothing.
- **Tests**: a `.gitignore` change no longer runs every end-to-end script.
- **Tests**: the test browser draws WebGL on GitHub's runner again (`--enable-unsafe-swiftshader`), so the welcome's 3D dice rolls there; without WebGL the welcome's check now says so by name.
