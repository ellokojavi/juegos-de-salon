level: patch

- **The site serves its own copy of the Firebase SDK** (#2516, W12): no page loads code from another server any more, and offline mode keeps it
  with the rest. `tools/release/vendor-firebase.mjs` brings a new version, and a test keeps the files as Google published them.
