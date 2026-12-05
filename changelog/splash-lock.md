level: patch

- **In the lab (flag `splash-lock`): the page stays still behind a splash.** From the moment a news window is chosen until it closes, the home page behind it no longer scrolls up, down or sideways (a phone's pull-to-refresh included), takes no tap on a game or icon and keeps no focus, so nothing interrupts the window's show; only the window itself scrolls when it does not fit. Players see no change until the owner turns it on from its `/labs/` card. `tools/e2e/splash/lock.mjs` checks it with real taps.
