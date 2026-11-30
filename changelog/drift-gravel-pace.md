level: patch

### Changed
- Derrape (lab): gravel is faster with more slide. The top speed is 58 m/s, only 6 % under asphalt; the car pulls 30 % harder (10 % in 3D, where it already pulled harder); grip drops from 10 to 9 m/s² and the car lines up again more slowly (`gravelAlign` 0.5). The circuits were regenerated and the simulated drivers' paces solved again.
- Drift circuit generator: a circuit now goes in only if the simulated expert laps it in both views without crashing (standard 13), and no ramp may stand within 25 m of a gate on the finished road.
- E2E scripts: with no `SITE`, the check that the local server serves this tree now also covers the default port (8765), so a run against another server fails with a clear message instead of «localStorage access denied».
- Drift circuit generator: `--check` (the generator's test) validates each committed circuit against the standards from its own data, with its par within 2 %, in about a second instead of 50 s. Re-running the whole search gave a different pool on CI's x64 than on a Mac's arm64.
- `wait-pr.mjs`: run from the PR's branch right after a push, it no longer reports the previous commit's red check; it waits until GitHub shows the pushed head.
- Derrape e2e: the brake-while-turning check reads after 300 ms, and the reverse check first gets the car running again if a slow machine let it leave the road and be put back at the last gate. Both had failed on CI with the faster gravel.
- `wait-pr.mjs`: a red required check is reported only when two reads in a row show it. Right after a push, the first read can still list the previous commit's red check.
