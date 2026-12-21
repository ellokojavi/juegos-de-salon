level: patch

- **Doblete (lab): reaching 2048 shows its message again.** After any «Combo ×3» the «¡Llegaste a 2048!» plaque stayed invisible (confetti, no words), and after the plaque no combo showed: both share one element and one keyframe, so the browser never restarted the animation. Each now clears the other's class first; the e2e script reads the painted opacity in both orders. A six-digit tile (131072) fits its cell.
