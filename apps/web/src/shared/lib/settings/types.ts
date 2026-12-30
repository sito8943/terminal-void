import type { LangCode } from "@/lang";
import type { TipId } from "@/shared/lib/tips";

/** Kinds of dice detail the player can show or hide. */
export type DiceCategory =
  | "explore"
  | "initiative"
  | "attack"
  | "damage"
  | "healing"
  | "watch"
  | "flee"
  | "treasure"
  | "check";

export type DiceVisibility = Record<DiceCategory, boolean>;

export type TextSpeed = "slow" | "normal" | "fast" | "instant";

/** Which fights the log screen shows. */
export type BattleLog = "all" | "last";

/** What the browser remembers. The sound provider remembers its own part (on or off, and volumes). */
export interface Settings {
  dice: DiceVisibility;
  /** Null: the browser's language. */
  lang: LangCode | null;
  textSpeed: TextSpeed;
  battleLog: BattleLog;
  /** Shake, flashes and the dark screen. */
  effects: boolean;
  /** Save when a fight ends, however it ends. */
  autoSave: boolean;
  /** Explain things the first time they happen. */
  tips: boolean;
  /** The tips already shown. */
  seenTips: readonly TipId[];
}

/** Sound channels with their own volume: the game, typing and menus, and the songs. */
export type VolumeChannel = "sfx" | "ui" | "music";

/** Everything the settings screen shows. */
export interface Preferences extends Settings {
  lang: LangCode;
  sound: boolean;
  volume: Record<VolumeChannel, number>;
  /** The device asks for less motion: it wins over `effects` and `textSpeed`. */
  reducedMotion: boolean;
}

/** One change made in the settings screen. */
export type SettingChange =
  | { key: "lang"; value: LangCode }
  | { key: "textSpeed"; value: TextSpeed }
  | { key: "battleLog"; value: BattleLog }
  | { key: "effects"; value: boolean }
  | { key: "autoSave"; value: boolean }
  | { key: "tips"; value: boolean }
  | { key: "seenTips"; value: readonly TipId[] }
  | { key: "dice"; value: DiceVisibility }
  | { key: "sound"; value: boolean }
  | { key: "volume"; channel: VolumeChannel; value: number };
