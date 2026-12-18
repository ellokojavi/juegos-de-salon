level: patch

- **Workshop: the weekly report runs on GitHub, not the Mac mini** (the owner: no job on macOS). Every Sunday morning Pacific `weekly-report.yml` computes the week, prints the PDF with GitHub's Chrome and emails it from hola@, keeping the PDF as the run's download. It needs no Claude: on the Mac a Claude session only ran this one command. It sends nothing until the `MAIL_JSON` secret is set.
