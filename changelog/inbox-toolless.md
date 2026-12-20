level: patch

- **Workshop: the hola@ emails never meet a tool** (D-647). The classifier that reads strangers' emails now has no tools at all: it answers a verdict (file it as a report, or skip it with a reason) and the script carries it out. Before, it had a shell allowed only one command, and a test showed such a lock still lets read-only commands through. Tested with a bug report (filed), spam (skipped) and an email asking for the admin key (skipped as manipulation).
