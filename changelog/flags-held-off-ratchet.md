level: patch

- **The end-to-end tests see the flags players see**: a flag the owner turns on for all can no longer stay held off in `tools/e2e/flags-held.json`, where every script tested a site no player sees (the cause of the squeezed Uno al día ticket on the solo results, PR 2315). The 16 held off from before are listed in `docs/flags-held-debt.json`, which only shrinks.
