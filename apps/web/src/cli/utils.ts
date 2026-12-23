import type { ScreenView } from "../views";
import type { PlayState } from "./types";

/** The screen as plain text, with its options numbered like in the web. */
export function screenText({ title, lines, question, options }: ScreenView): string {
  const list = options.map((o, i) => `  ${i + 1}. ${o.label}${o.detail ? `  — ${o.detail}` : ""}`);
  return [`\n[ ${title} ]`, ...lines, ...(question ? [question] : []), ...list].join("\n");
}

/** Reads a kept game; null if it isn't one. */
export function parsePlay(text: string): PlayState | null {
  try {
    const state = JSON.parse(text) as Partial<PlayState> | null;
    const ok = typeof state?.seed === "number" && typeof state.draws === "number" && !!state.lang && !!state.session?.game?.phase;
    return ok ? (state as PlayState) : null;
  } catch {
    return null;
  }
}
