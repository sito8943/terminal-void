import type { Condition } from "../battle/types";
import type { DamagePart } from "../damage/types";
import type { Dice } from "../dice/types";
import type { Learnable } from "../skills/types";
import type { SaveKey } from "../stats/types";

export interface Spell extends Learnable {
  target: "enemy" | "enemies" | "self";
  /** MP. */
  cost: number;
  /** `attack`: d20 + bonus against AC. An stat: the enemy saves, for half of the damage. `none`: always works. */
  roll: "attack" | "none" | SaveKey;
  /** Used by itself on an enemy's turn; the rest take the hero's action. With `shield`, when it turns a hit into a miss; with `power`, at an enemy that has just hurt the hero (D&D's Hellish Rebuke). */
  reaction?: boolean;
  /** Takes the hero's bonus action, not the action (D&D's Healing Word). An enemy casts it with its action like any other. */
  bonusAction?: boolean;
  /** How many times it hits. Each hit can have its own target; if that one has fallen, it goes to the next enemy. */
  hits?: number;
  /** `enemies`: how many at most (default: all). */
  maxTargets?: number;
  /** Damage of each hit. */
  power?: Dice;
  /** Grows at the levels of `rules.cantripLevels`: one more die, or with `hits`, one more hit (D&D's Eldritch Blast). */
  cantrip?: boolean | "hits";
  /** Adds the modifier of the hero's main stat to its `power` or `heals` (D&D's Healing Word). */
  addsStat?: boolean;
  /** On a save: half of the damage if missing, or `none` (D&D's Sacred Flame). */
  onSave?: "none";
  /**
   * The hero has to keep it up (heroes only): one at a time, until the battle ends, they cast another, they lose a turn, or they
   * are hurt and fail the save of `rules.concentration`. What it left (a mark, a condition) goes with it.
   */
  concentration?: boolean;
  /** With `concentration`: while it is up, casting it again costs no MP (D&D's Call Lightning; Hex, once its target falls). */
  repeats?: boolean;
  /** With `concentration` and a save: while it is up, it also hurts each enemy at the end of that enemy's turn (D&D's Spirit Guardians). */
  lingers?: boolean;
  /** With `concentration`: it marks an enemy, and the hero's weapon hits on it do this extra damage, of the hit's type unless it has its own. `spells`: so do the spells that roll to attack (D&D's Hex and Hunter's Mark). */
  marks?: { dice: Dice; damageType?: string; spells?: boolean };
  /** Cast right after a weapon hit of this turn, at the enemy it hit: no roll, and twice the dice if it was critical (D&D's Divine Smite). `melee`: not with a ranged weapon. */
  afterHit?: "melee" | "any";
  /** HP it gives its caster back, instead of doing damage (Cure Wounds): needs `target: "self"`. Not for enemies yet. */
  heals?: Dice;
  /** Share of the damage dealt that heals the caster. */
  drain?: number;
  /** An id of `damageTypes`, for spells with `power`. */
  damageType?: string;
  /** For spells with `power`: more damage of other types with each hit (halved too on a save). */
  extraDamage?: readonly DamagePart[];
  /** An id of `conditions`: puts it on the ones that fail their save instead of doing damage (needs a save `roll`); the same save ends it. With `roll: "attack"` and `power`, the hit leaves it too, without a save (D&D's Guiding Bolt). `sleepless` ones are immune to `asleep`. */
  condition?: Condition;
  /** The old name of `condition`, for games written before conditions were data. */
  status?: Status;
  /** For a `reaction` spell: raised by itself when it turns a hit into a miss, adding this AC until the hero's next turn. */
  shield?: { ac: number };
  /** These enemies join the battle (with `target: "self"`). They act from the next round. Only for enemies. */
  summon?: readonly string[];
}

/** What a spell could leave before `condition`: the `asleep` condition. */
export type Status = "asleep";
