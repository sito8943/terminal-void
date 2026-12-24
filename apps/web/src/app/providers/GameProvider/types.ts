import type { GameState } from "@terminal-void/engine";
import type { HistoryEntry } from "@/shared/lib/session";
import type { Option, ScreenView } from "@/shared/views";

/** A history entry with a unique, increasing id (stable across trimming; used by the typewriter). */
export type HistoryLine = HistoryEntry & { id: number };

export interface GameContextValue {
  game: GameState;
  view: ScreenView;
  history: HistoryLine[];
  /** Saves now, apart from the Save option. False: it could not be written. */
  save: () => boolean;
  /** Runs an option (tapped button or matched command). */
  choose: (option: Option) => void;
  /** Free text from the prompt: a name on the name screen, otherwise a command. */
  submit: (text: string) => void;
}
