import type { DiceCategory, Settings } from "./types";

export const DICE_CATEGORIES: readonly DiceCategory[] = [
  "explore",
  "initiative",
  "attack",
  "dodge",
  "damage",
  "healing",
  "watch",
  "flee",
  "treasure",
  "check",
];

/** Everything visible by default. */
export const DEFAULT_SETTINGS: Settings = {
  dice: Object.fromEntries(DICE_CATEGORIES.map((c) => [c, true])) as Settings["dice"],
};
