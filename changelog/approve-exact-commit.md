level: patch

- **The approval merges exactly the approved commit** (#2516, W1): when a push arrives while a 🔴 PR's Yes waits for its checks,
  the new commit asks for its own Yes, unless it carries (D-575, D-596).
- **Production secrets, in one environment**: every job that uses one names `production`, and the visual references are made and
  committed by two separate workflows. A test keeps both.
