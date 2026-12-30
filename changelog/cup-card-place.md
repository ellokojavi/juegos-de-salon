level: patch

- **La Copa's home card shows your place** (in the lab, flag `cup-card-place`): beside the time left until the next day, «#3», in One a Day's figure and gradient. It shows at once from what this phone kept and is then read again from the cup, since the others go on playing; it fits at every width and with bigger text.
- `assets/js/cup-lines.js` holds the hidden-frame read of a cup's table that the profile had to itself, now shared with the home page.
- `undefined-calls.test.mjs`: a function a site file calls but never declares or imports now fails the unit tests (moving that read left the profile without its import, which only the browser tests saw).
