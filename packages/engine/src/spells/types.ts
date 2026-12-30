import type { Effect } from "../effects/types";
import type { Learnable } from "../skills/types";

/** What casting it takes, and what it does. */
export interface Spell extends Learnable {
  /** MP. */
  cost: number;
  /** Used by itself on an enemy's turn; the rest take the hero's action. With `armor`, when it turns a hit into a miss (D&D's Shield); with others, at an enemy that has just hurt the hero (D&D's Hellish Rebuke). */
  reaction?: boolean;
  /** Takes the hero's bonus action, not the action (D&D's Healing Word). An enemy casts it with its action like any other. */
  bonusAction?: boolean;
  /** Grows at the levels of `rules.cantripLevels`: one more die, or with `hits`, one more hit (D&D's Eldritch Blast). */
  cantrip?: boolean | "hits";
  /**
   * The hero has to keep it up (heroes only): one at a time, until the battle ends, they cast another, they lose a turn, or they
   * are hurt and fail the save of `rules.concentration`. What it left (a mark, a condition) goes with it.
   */
  concentration?: boolean;
  /** With `concentration`: while it is up, casting it again costs no MP (D&D's Call Lightning; Hex, once its target falls). */
  repeats?: boolean;
  /** Cast right after a weapon hit of this turn, at the enemy it hit; its damage has twice the dice if that hit was critical (D&D's Divine Smite). `melee`: not with a ranged weapon. */
  afterHit?: "melee" | "any";
  /** What it does, in order: the same effects as skills. */
  effects: readonly Effect[];
}
