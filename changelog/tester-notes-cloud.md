level: patch

- **Workshop: tester notes are fixed from GitHub and Claude's cloud, not the Mac mini** (the owner: no job on macOS). Every 5 minutes the heartbeat checks, without Claude, for a new «📝 Nota de prueba»; a small workflow copies it to a `tester-note` issue with its pictures. Every hour a Claude cloud task takes the oldest open one, fixes it in its own PR that closes the issue, or marks it failed with why; the heartbeat then marks the note done or failed. The Mac's `tester-note-watch` is gone.
