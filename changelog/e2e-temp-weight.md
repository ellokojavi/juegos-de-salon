level: patch

- **Tests no longer fill the disk** (D-636): each end-to-end Chrome's profile is slimmed to its stored data when it closes (100 to 200 MB less a phone), and a nightly `clean-temp` job on the Mac mini removes the temp folders and Chrome profiles nothing wrote to for two days. On 2026-12-04 they were 77 GB and the Mac mini's disk was full.
