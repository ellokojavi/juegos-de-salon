level: patch

- **Workshop: the tester-notes cloud task can reach GitHub**: its first run found that a Claude cloud session is refused GitHub's GraphQL API (every `gh issue` and `gh pr` command answered 403) while the REST API works. Its instructions now use `gh api` only, and since auto-merge cannot be turned on over REST, the tester-notes workflow on GitHub merges the task's green PRs and starts publishing, brings one behind main up to date, and leaves a 🔴 one to the owner.
