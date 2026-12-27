level: patch

- **Processes round 2026-12-27**, nothing changes for players: `flags-snapshot.mjs refresh` now also drops the `flags-held.json` rows of a flag held off that the owner launched for all (unless already owed in `docs/flags-held-debt.json`), so the refresh PR no longer goes red on `flags-snapshot.test.mjs` until someone drops them by hand (#2037, #2435); the changelog collected and the end-to-end durations measured.
