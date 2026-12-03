level: patch

- **Derrape (lab): a car off its shipped values is said on the cover.** The 🔧 panel's car values were kept on the phone, and a thumb scrolling the panel could nudge one without noticing: the car then drove slower for good. The cover now says «🔧 Tu auto no tiene los valores de fábrica», which values and their shipped ones, with «Volver a los de fábrica»; in the panel the car's values are folded away (open, and marked in yellow, when one is changed); and such a car's runs are not kept as a record nor go on the ranking.
- **e2e: a reused Chrome profile no longer serves an older page.** `cdp.mjs` `launch` empties the profile's HTTP cache, compiled scripts and service-worker copies at start (stored data kept).
