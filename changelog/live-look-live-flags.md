level: patch

- Internal: against the live site the test browser (and `live-look.mjs`) reads production's flags, not the tests' held states, so a live check sees what players and testers see.
