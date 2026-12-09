level: patch

- **The «T» tester tab: one «🔄 Cargar la última versión» and what the version is**: the notice «🆕 Hay una versión nueva» and its separate button become one button that loads the newer version (yellow when one is known to be live); under «Versión X», a small line with the PR that made it (`#N` and its title). `set-version.py` stamps it at publish time as `<meta name="release-what">`, read from the merge commit; `pageWhat()` in `fresh-version.js` reads it. Testers only.
