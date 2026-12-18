level: patch

- **Workshop: Claude can watch a video**: the owner can share a YouTube link (or a video file, such as a screen recording) to show a game's dynamics. `tools/agents/watch-video.mjs` turns it into contact sheets (frames stamped with their time, 9 to a sheet) and a timed transcript (YouTube's captions in the video's own language, else Whisper on the Mac mini), in one index that puts each sheet next to the words said over it; `--from/--to/--every` zooms into one play. The `watch-video` skill says how to read it. Files go to `/tmp/watch-video/`, never into the repo.
