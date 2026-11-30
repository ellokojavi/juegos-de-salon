level: patch

### Changed
- Derrape (lab): gravel is faster with more slide. The top speed is 58 m/s, only 6 % under asphalt; the car pulls 30 % harder (10 % in 3D, where it already pulled harder); grip drops from 10 to 9 m/s² and the car lines up again more slowly (`gravelAlign` 0.5). The circuits were regenerated and the simulated drivers' paces solved again.
- Drift circuit generator: a circuit now goes in only if the simulated expert laps it in both views without crashing (standard 13), and no ramp may stand within 25 m of a gate on the finished road.
- E2E scripts: with no `SITE`, the check that the local server serves this tree now also covers the default port (8765), so a run against another server fails with a clear message instead of «localStorage access denied».
- Drift circuit generator: each circuit keeps its seed, so `--check` (the generator's test) makes again only those seeds, in 7 s instead of 50 s.
- `wait-pr.mjs`: run from the PR's branch right after a push, it no longer reports the previous commit's red check; it waits until GitHub shows the pushed head.
