import type { Tone } from "@terminal-void/engine";

/** Tailwind text color per message tone. */
export const TONE_TEXT: Record<Tone, string> = {
  info: "text-fg",
  story: "text-story",
  good: "text-good",
  bad: "text-bad",
  warn: "text-warn",
  error: "text-bad",
};

/** Tailwind border color per panel tone. */
export const TONE_BORDER: Record<Tone, string> = {
  info: "border-accent",
  story: "border-story",
  good: "border-good",
  bad: "border-bad",
  warn: "border-warn",
  error: "border-bad",
};

/** A tip in the history: a bar on the side, so it doesn't read as part of the story. */
export const TIP_CLASS = "my-2 border-l-2 border-accent pl-2 text-accent";
