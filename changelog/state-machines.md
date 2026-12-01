level: patch

- **One two-tap button for every game.** Clear all, Give up and the paid hints, which arm on the first tap and act on the second within 3 seconds, now share one module (`confirm-tap.js`) in the 14 games that had their own copy. Nothing changes for players; a fix to that button now reaches every game, and `confirm-tap.test.mjs` stops a new hand-made copy (U-15, R-6).
- **La Copa's game clock in one place.** The clock that pauses while the page is hidden or a verdict is being read, and stops for good when the board ends (D-95, D-130, D-277), was written twice: once for the cup round and once for practice, the trial and One a Day. It is now `gameClock` in `cup/clock.js`, with its own tests.
