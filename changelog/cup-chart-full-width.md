level: patch

- **La Copa's "Day-by-day positions" chart uses its whole width**: the day axis runs to the last day seen,
  not to the cup's last, so on day 6 of 14 the lines fill the chart instead of a third of it (#2354 only
  thinned the labels: this part was left out of its push).
- **push-guard says what a blocked command left undone**: when it stops a push chained after a `git commit`
  (or before a `gh pr create`), it lists those parts as not run, so a session does not push without its commit.
