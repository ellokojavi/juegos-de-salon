level: patch

- **Nothing changes for players.** A new lab flag's row in `flag-list.js` runs only the scripts of the lab, the panel and the tester tab, not the whole site's: one line of description ran 264 end-to-end jobs on #2467, 39 with this rule. A test fails if another page starts reading the list.
