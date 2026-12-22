level: patch

- **Doblete (lab): tighter checkpoints.** 128, 256, 512 and 1024 now give 80, 130, 240 and 460 moves (they gave 100, 150, 300 and 600): whoever reached 1024 had so many to spare that playing well stopped counting. The ranking starts again, since the older scores had more moves. `tools/generators/double-up-grants.mjs` simulates any other numbers.
