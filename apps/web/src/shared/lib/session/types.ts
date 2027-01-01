import type { GameState, Message, QuestOffer, Rng, Tone } from "@terminal-void/engine";
import type { FeedbackKey, FeedbackParams, Locale } from "@/lang";
import type { BattleMenu, HelpPlace } from "@/shared/views";
import type { Screen } from "@/shared/lib/screens";
import type { DiceVisibility, Preferences, SettingChange } from "@/shared/lib/settings";

/**
 * A history line, stored as data so it re-translates if the language changes:
 * an engine message, a UI feedback line, or an echo of what the player chose/typed.
 */
export type HistoryEntry =
  | { type: "engine"; message: Message }
  | { [K in FeedbackKey]: { type: "feedback"; key: K; params: FeedbackParams[K]; tone: Tone } }[FeedbackKey]
  | { type: "echo"; text: string };

/** A hero and the slot their game is saved in. */
export interface Hero {
  slot: number;
  game: GameState;
}

/** Everything that decides what the player sees: the game plus where they are in the screens. Plain JSON data. */
export interface Session {
  game: GameState;
  /** Where the current hero is saved. */
  slot: number;
  /** The games of the other heroes, by slot. */
  others: Record<number, GameState>;
  /** The hero about to be deleted, while asking. */
  deleting?: number;
  /** A quest that started as it was told, while what was said is still being read. */
  told?: QuestOffer;
  screen: Screen;
  battleMenu: BattleMenu;
  /** Area on the map (default: the one the hero is in). */
  mapArea?: string;
  /** Name typed on its screen, until the hero is ready. */
  draftName: string;
  /** Race picked on its screen, until the hero is ready. */
  draftRace?: string;
  /** The same with the gender and the class. */
  draftGender?: string;
  draftClass?: string;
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
  /** Slots that have to be saved now, or emptied if their hero is gone (saving is up to whoever runs the session). */
  save: number[];
  /** The player changed a setting (also up to whoever runs the session). */
  setting?: SettingChange;
}
