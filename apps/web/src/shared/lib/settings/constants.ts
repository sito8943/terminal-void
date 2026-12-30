import { LOOK } from "@/shared/lib/game";
import type { BattleLog, DiceCategory, Settings, TextSpeed, VolumeChannel } from "./types";

export const DICE_CATEGORIES: readonly DiceCategory[] = [
  "explore",
  "initiative",
  "attack",
  "damage",
  "healing",
  "watch",
  "flee",
  "treasure",
  "check",
];

/** Delay per letter in ms. Normal is the Python game's slow_print. */
export const TEXT_SPEEDS: Record<TextSpeed, number> = { slow: 55, normal: 30, fast: 12, instant: 0 };

export const BATTLE_LOGS: readonly BattleLog[] = ["all", "last"];

/** Volumes to choose from. Typing and menus can be silent on their own. */
export const VOLUME_STEPS: Record<VolumeChannel, readonly number[]> = {
  sfx: [20, 40, 60, 80, 100],
  ui: [0, 20, 40, 60, 80, 100],
  music: [0, 20, 40, 60, 80, 100],
};

/** Only a game that gives a screen a song has a music volume to choose. */
export const HAS_SONGS = Object.keys(LOOK.songs ?? {}).length > 0;

/** Everything visible by default. */
export const DEFAULT_SETTINGS: Settings = {
  dice: Object.fromEntries(DICE_CATEGORIES.map((c) => [c, true])) as Settings["dice"],
  lang: null,
  textSpeed: "normal",
  battleLog: "all",
  effects: true,
  autoSave: LOOK.autoSave ?? false,
  tips: true,
  seenTips: [],
};
