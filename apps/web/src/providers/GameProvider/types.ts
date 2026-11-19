import type { GameState, Message } from "@terminal-void/engine";
import type { Option, ScreenView } from "../../views";

/** A history line: engine/UI message, or an echo of what the player chose/typed. */
export interface HistoryLine extends Message {
  echo?: boolean;
}

export interface GameContextValue {
  game: GameState;
  view: ScreenView;
  history: HistoryLine[];
  /** Runs an option (tapped button or matched command). */
  choose: (option: Option) => void;
  /** Free text from the prompt: a name on the name screen, otherwise a command. */
  submit: (text: string) => void;
}
