level: patch

- **Owner tools**: `live-look.mjs` fails a page with console errors; the release check alone proves the code is live, so `--until` never re-fetches a file, and a visual check is kept for what the player sees (docs/MERGING.md step 6).
