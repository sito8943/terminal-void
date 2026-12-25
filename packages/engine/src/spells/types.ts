import type { Dice } from "../dice/types";
import type { Learnable } from "../skills/types";
import type { SaveKey } from "../stats/types";

export interface Spell extends Learnable {
  target: "enemy" | "enemies" | "self";
  /** MP. */
  cost: number;
  /** `attack`: d20 + bonus against AC. An stat: the enemy saves, for half of the damage. `none`: always works. */
  roll: "attack" | "none" | SaveKey;
  /** Used by itself on an enemy's turn; the rest take the hero's action. */
  reaction?: boolean;
  /** How many times it hits. Each hit can have its own target; if that one has fallen, it goes to the next enemy. */
  hits?: number;
  /** `enemies`: how many at most (default: all). */
  maxTargets?: number;
  /** Damage of each hit. */
  power?: Dice;
  /** Rolls more dice at higher levels (see CANTRIP_LEVELS). */
  cantrip?: boolean;
  /** Share of the damage dealt that heals the caster. */
  drain?: number;
  /** An id of `damageTypes`, for spells with `power`. */
  damageType?: string;
  /** Puts on the enemies that fail their save instead of doing damage (needs a save `roll`). `sleepless` ones are immune to `asleep`. */
  status?: Status;
  /** For a `reaction` spell: raised by itself when it turns a hit into a miss, adding this AC until the hero's next turn. */
  shield?: { ac: number };
  /** These enemies join the battle (with `target: "self"`). They act from the next round. Only for enemies. */
  summon?: readonly string[];
}

/** What a spell can leave on an enemy. `asleep`: loses its turns until it saves (wisdom) or is hurt. */
export type Status = "asleep";
