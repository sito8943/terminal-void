import type { GameState, Message, Tone } from "@terminal-void/engine";
import type { FeedbackKey, FeedbackParams } from "../../lang";
import type { Option, ScreenView } from "../../views";

/**
 * A history line, stored as data so it re-translates if the language changes:
 * an engine message, a UI feedback line, or an echo of what the player chose/typed.
 */
export type HistoryEntry =
  | { type: "engine"; message: Message }
  | { [K in FeedbackKey]: { type: "feedback"; key: K; params: FeedbackParams[K]; tone: Tone } }[FeedbackKey]
  | { type: "echo"; text: string };

/** A history entry with a unique, increasing id (stable across trimming; used by the typewriter). */
export type HistoryLine = HistoryEntry & { id: number };

export interface GameContextValue {
  game: GameState;
  view: ScreenView;
  history: HistoryLine[];
  /** Runs an option (tapped button or matched command). */
  choose: (option: Option) => void;
  /** Free text from the prompt: a name on the name screen, otherwise a command. */
  submit: (text: string) => void;
}
