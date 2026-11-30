level: patch

### Changed
- Derrape (lab): the phone's Back during a run now offers to restart, besides keeping on and leaving. The shared back guard takes an optional restart (`backGuard().restartWith(fn)`), and only a game that registers one shows it.
- Derrape (lab): the 🔧 panel no longer picks a setting. Each circuit always uses its own weather (☀️ sunny meadow, 🌅 forest at sunset, 🌙 plain at night), shown in the circuit chips, so testing only needs the stage.
- Derrape e2e: the reverse check starts from a known place (the car put back on the road at the last gate, then a short run forward). Where the earlier slides left the car was chaotic, and on CI it ended off the road against a tree, which no car backs through.
