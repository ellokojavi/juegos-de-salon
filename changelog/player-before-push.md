level: patch

- **The player agent plays before the push.** It runs with the usability and documentation agents on a local server of the worktree, so it no longer waits for the PR preview or loses the race to auto-merge, which deletes the preview (#2032 merged before its player agent could play).
