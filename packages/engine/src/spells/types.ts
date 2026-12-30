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
  /** Rolls more dice at higher levels (see CANTRIP_LEVELS). */
  cantrip?: boolean;
  /** HP it gives its caster back, instead of doing damage (Cure Wounds): needs `target: "self"`. Not for enemies yet. */
  heals?: Dice;
  /** Share of the damage dealt that heals the caster. */
  drain?: number;
  /** An id of `damageTypes`, for spells with `power`. */
  damageType?: string;
  /** For spells with `power`: more damage of other types with each hit (halved too on a save). */
  extraDamage?: readonly DamagePart[];
  /** An id of `conditions`: puts it on the ones that fail their save instead of doing damage (needs a save `roll`); the same save ends it. `sleepless` ones are immune to `asleep`. */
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
