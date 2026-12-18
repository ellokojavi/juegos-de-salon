level: patch

- **Workshop: a tester note gets fixed on its own**: a job on the Mac mini looks every 5 minutes, without Claude, for a «📝 Nota de prueba» sent from the «T» tab. When one waits, it starts a Claude session that reproduces it, fixes it at its root in its own PR with auto-merge, and marks the note done; one it cannot fix is marked failed, with why, and no session takes it again. The owner's «✅ en vivo» notification says when the fix is live. `tester-notes.mjs` gains `claim` and `failed`.
