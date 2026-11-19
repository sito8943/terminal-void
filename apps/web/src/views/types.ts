import type { Action, ClassKey, GameState, Tone } from "@terminal-void/engine";
import type { Screen } from "../lib/screens";

/** What an option does. Buttons, typed numbers and typed commands all resolve to one of these. */
export type Effect =
  | { kind: "go"; screen: Screen }
  | { kind: "action"; action: Action }
  | { kind: "create"; classKey: ClassKey }
  | { kind: "continue" }
  | { kind: "newGame" }
  | { kind: "save" };

export interface Option {
  label: string;
  effect: Effect;
}

export interface ScreenView {
  title: string;
  tone: Tone;
  lines: string[];
  options: Option[];
  /** When set, free text is the answer (e.g. the character name). */
  prompt?: "name";
}

