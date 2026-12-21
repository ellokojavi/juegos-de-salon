level: patch

- **Workshop: the push guard stops a push that leaves edits behind.** A push now waits while a file the branch changes has uncommitted edits, or while the branch's changelog entry is not added yet, unless the same command adds and commits everything first. Doblete's #2391 went out without its entry, its e2e checks and its spec: a `git reset --soft` and a `git commit` with no `git add` left them out, and they went into the next PR instead.
