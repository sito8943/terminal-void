/** Kinds of dice detail the player can show or hide (settings, roadmap step 7 adds the screen). */
export type DiceCategory =
  | "explore"
  | "initiative"
  | "attack"
  | "dodge"
  | "damage"
  | "healing"
  | "watch"
  | "flee"
  | "treasure"
  | "check";

export type DiceVisibility = Record<DiceCategory, boolean>;

export interface Settings {
  dice: DiceVisibility;
}
