level: patch

- **The end-to-end tests have their own database** (D-631): every page they open talks to Firebase's emulator, with the branch's rules, instead of the production Realtime Database, whose download past 10 GB a month is billed and was mostly the tests' in November. Nothing changes for players.
