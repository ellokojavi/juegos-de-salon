level: patch

- **Derrape (lab): a thumb that slips down no longer brakes by mistake.** A tester braked without meaning to. When the default steering travel became 40 px, the brake also moved closer, to 22 px below the thumb, because it was measured as a share of that travel.
  - The brake now has its own travel of at least 85 px, so it starts 47 px down again.
  - A thumb moving sideways turns about the hand and also drops a little, so the brake ignores 0.4 of the sideways slide, up to 20 px.
  - A deliberate pull down still brakes.
  - `input.test.mjs` checks that the brake starts more than 45 px down whatever the steering travel.
