import type { GameState, Message, Rng, Tone } from "@terminal-void/engine";
import type { FeedbackKey, FeedbackParams, Locale } from "../../lang";
import type { BattleMenu, HelpPlace } from "../../views";
import type { Screen } from "../screens";
import type { DiceVisibility, Preferences, SettingChange } from "../settings";

/**
 * A history line, stored as data so it re-translates if the language changes:
 * an engine message, a UI feedback line, or an echo of what the player chose/typed.
 */
export type HistoryEntry =
  | { type: "engine"; message: Message }
  | { [K in FeedbackKey]: { type: "feedback"; key: K; params: FeedbackParams[K]; tone: Tone } }[FeedbackKey]
  | { type: "echo"; text: string };

/** Everything that decides what the player sees: the game plus where they are in the screens. Plain JSON data. */
export interface Session {
  game: GameState;
  screen: Screen;
  battleMenu: BattleMenu;
  /** Name typed on the name screen, until a class is chosen. */
  draftName: string;
  /** Race picked on its screen, until a class is chosen. */
  draftRace?: string;
  /** The topic of "How to play" and where it was opened from. */
  help?: HelpPlace;
}

/** What a session needs from outside to run a command. */
export interface SessionContext {
  t: Locale;
  dice: DiceVisibility;
  rng: Rng;
  /** For the settings screen; left out where there is none (the terminal version). */
  preferences?: Preferences;
}

export interface Turn {
  session: Session;
  /** New history lines. */
  entries: HistoryEntry[];
  /** The game has to be saved now (saving is up to whoever runs the session). */
  save: boolean;
  /** The player changed a setting (also up to whoever runs the session). */
  setting?: SettingChange;
}
