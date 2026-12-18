level: patch

- **Workshop: the Mac mini's jobs never run old code again**: on 2026-12-18 the main folder sat on `cloud-arrive-consistent`, a branch merged on 2026-11-24, because a session's worktree held `main`; every job (the daily round, the inbox, the lab's 🚀 Publicar) ran 11-day-old code and only its log said «not on main». Before each run, a clean folder whose branch is already in `main` now moves to `origin/main` itself, detached; a folder with work not in `main`, or uncommitted, is still left alone.
