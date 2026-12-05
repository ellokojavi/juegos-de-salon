level: patch

- **In the lab: Derrape's launch clip shot again with the softer drift smoke** (#2167, the owner 2026-12-05), on the week's circuit as it is drawn now. The night city it lands on is a real night, its sky the same colour as the stars it falls through, and the clip is lighter (2.6 MB, was 3.3). `drift-clip.mjs` takes each venue's hour (`city:3.2:clear:night`), since the game lights a venue by the clock; and with `--root` (another tree's game) its server check compares against that tree, not this worktree's (`SITE_ROOT` in `same-tree.mjs`).
