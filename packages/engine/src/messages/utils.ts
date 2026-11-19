import type { GameState, Message, Tone } from "../types";
import type { StepResult } from "../step/types";

export const msg = (text: string, tone: Tone = "info"): Message => ({ text, tone });

export const story = (lines: readonly string[], tone: Tone = "story"): Message[] =>
  lines.map((l) => msg(l, tone));

/** Rejected action: state unchanged + one error message. */
export const fail = (state: GameState, text: string): StepResult => ({
  state,
  messages: [msg(text, "error")],
});
