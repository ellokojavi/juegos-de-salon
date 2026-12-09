level: patch

- **Workshop:** a new game's line in `tools/e2e/paths.mjs` runs that game's end-to-end scripts and its cover's check, not every script of the site (Espejos, a lab game, ran 239 jobs for it; replayed with the rule, 53). `live-look.mjs` says so when `--until` is given a text instead of a page expression.
