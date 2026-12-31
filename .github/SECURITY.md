# Security policy

Juegos de Salón is a free site with party games, kept by one person. Thanks for helping keep its players safe.

## Reporting a problem

- **On GitHub, in private:** [report a vulnerability](https://github.com/ellokojavi/juegos-de-salon/security/advisories/new).
- **By email:** hola@juegosdesalon.cl, in Spanish, English or Portuguese.

Please do not open a public issue or use the in-game suggestions box: both end up public in this repository.

Say what you found, where, and how to see it happen. We will answer, tell you what we do about it, and credit
you if you want. There is no paid reward.

## What to test, and what not to

- Use your own rooms, your own cups and players you created. Never another person's.
- Do not flood the site or its database, and do not delete or change data that is not yours.
- Stop at the first proof: there is no need to go further to show a problem.

Only what is live on https://juegosdesalon.cl/ and the code in `main` are covered. There are no older supported versions.

Two things are known and on purpose: the Firebase web key in the code is public (the database rules protect the
data), and `/labs/` is a door for curious people, not a lock.
