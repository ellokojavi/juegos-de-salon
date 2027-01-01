# Changelog

## 1.88.16 — 2027-01-01
- **The end-to-end groups warn a week ahead** (workshop, D-585): `processes.mjs check` prints (`tools/agents/e2e-headroom.mjs`) how many seconds the heaviest group has left before `groups.test.mjs`'s alarm, and under 60 s the round is told to cut browser time or ask the owner for the next target, so no game PR meets the alarm first (pattern durations-over-target, ten hand-made raises since November). The alarm and its tests are the same; nothing a player sees changes.

## 1.88.15 — 2027-01-01
- **README**: Derrape's championship (on for everyone) is described: eight rounds a season, points by place and the Semana, Temporada and Circuitos tabs. Carried over from a branch left after PR 2505.

## 1.88.14 — 2027-01-01
- **The weekly look from outside also checks that `main` still requires the tests and the owner's approval** (#2516, W1), and no longer counts the
  Content Security Policy as missing.
- **CodeQL skips tests, browser scripts and marketing videos**, so what it finds is about what runs.
