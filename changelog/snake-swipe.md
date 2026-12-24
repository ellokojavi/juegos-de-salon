level: patch

- **In the lab: Culebrita answers the swipe sooner.** A shorter swipe is enough (10 px, it was 18), a turn up to 60 ms late is
  taken at the square just passed instead of waiting a whole step, a step that would crash waits that long for the turn that
  saves it, and a second thumb no longer cuts the first one's swipe. The snake's speed is the same.
