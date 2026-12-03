level: patch

- **Sessions see a change on the live site before saying it is live.** `tools/agents/live-look.mjs` waits for the release that holds a PR, opens the page on juegosdesalon.cl in the test browser with its own lab key, checks that the change shows and takes a screenshot; CLAUDE.md and docs/MERGING.md make it the step before telling the owner.
