level: patch

- **Merge queue doctor**: a PR is called stuck only when nothing moved on it for over 4 hours (auto-merge turned on, or a check starting or ending on its head), no longer 4 hours after auto-merge was turned on. A PR that was red for hours and just got its fix pushed raised "Merge queue needs a look" five minutes after the push, with its checks running (#2305).
