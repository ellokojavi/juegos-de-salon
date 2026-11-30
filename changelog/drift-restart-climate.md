level: patch

### Changed
- Derrape (lab): the phone's Back during a run now offers to restart, besides keeping on and leaving. The shared back guard takes an optional restart (`backGuard().restartWith(fn)`), and only a game that registers one shows it.
- Derrape (lab): the 🔧 panel no longer picks a setting. Each circuit always uses its own weather (☀️ sunny meadow, 🌅 forest at sunset, 🌙 plain at night), shown in the circuit chips, so testing only needs the stage.
- Derrape e2e: the brake-while-turning check reads after 300 ms, and the reverse check first gets the car running again if a slow machine let it leave the road and be put back at the last gate (it failed on CI at 320 px).
