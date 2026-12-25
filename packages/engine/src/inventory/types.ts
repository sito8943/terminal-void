import type { AttackSource, DamageSource } from "../damage/types";
import type { Dice } from "../dice/types";

/** What every item has, whatever it is. `type` says what else it has. */
interface ItemBase {
  id: string;
  type: string;
}

/** Drunk once. */
export interface Potion extends ItemBase {
  type: "potion";
  effect: { hp?: Dice; mp?: Dice };
}

/** Its `damage` is rolled on every hit, and the hero's bonuses are added to it; the extra damage of skills has its `damageType` too. */
export interface Weapon extends ItemBase, AttackSource {
  type: "weapon";
  /** The class that is trained with it: only its heroes find it or buy it (everyone, if missing). */
  class?: string;
  /** Added to attack and damage rolls. */
  bonus?: number;
  /** Lowest attack d20 that is a critical hit (default: CRIT_ROLL). */
  crit?: number;
  /** Added to spell attacks and to the save against the hero's spells. */
  spellBonus?: number;
}

/** Thrown at one enemy in battle, taking the action; it always lands. */
export interface Throwable extends ItemBase, DamageSource {
  type: "throwable";
}

export type Item = Potion | Weapon | Throwable;

/** What goes in the bag besides weapons: used up once. */
export type BagItem = Potion | Throwable;

/** What an item gave back: the amount really restored, its dice and what they rolled. */
export interface Restored {
  amount: number;
  dice: string;
  diceRoll: number;
}

/** What drinking restored: at least one of the two. */
export type Drunk = { hp: Restored; mp?: undefined } | { hp?: undefined; mp: Restored } | { hp: Restored; mp: Restored };
