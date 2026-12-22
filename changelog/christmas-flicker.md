level: patch

- **The Christmas snow is lighter on the phone** (#2413): a player's screen flickered until the game could not be seen. The snow swayed by changing a margin, which in Chrome made the browser lay the whole page out again on every frame, and each flake carried a filter of its own. The flakes sway and glow the same, but now they move without touching the layout and the glow is a plain shadow; Thanksgiving's turkey walks the same way. The flicker itself was not reproduced on an iPhone, so this is the measured cause, not a confirmed cure. A test keeps every skin that light.
