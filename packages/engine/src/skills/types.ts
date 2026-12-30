import type { Condition } from "../battle/types";
import type { Dice } from "../dice/types";
import type { SaveKey } from "../stats/types";

/** What a class learns at a level: a spell or a skill. */
export interface Learnable {
  id: string;
  /** Classes that learn it, by id, with the hero level at which each one does; without any, only the enemies that list it (or a mechanic of theirs) know it. */
  classes?: Readonly<Record<string, number>>;
  /** HP it costs; it can't be used with that much HP or less. */
  hp?: number;
}

/** What heroes and enemies can do besides attacking and casting: a class learns it at a level, an enemy lists it in its `skills`. */
export interface Skill extends Learnable {
  /** `self` if missing. */
  target?: "enemy" | "self";
  /** What it takes from the turn. `action`: instead of attacking. `passive` and `reaction` work by themselves; nobody picks them. */
  cost: "action" | "bonus" | "free" | "passive" | "reaction";
  /** Times it can be used in one battle, reactions too (no limit, if missing). */
  uses?: number;
  /** Only at this share of the user's HP or less (always, if missing). */
  below?: number;
  /** What it does: one or more building blocks. */
  effects: readonly SkillEffect[];
}

/** When extra damage lands: on the marked enemy, if the attack had advantage, or on an enemy already wounded. */
export type DamageCondition = "marked" | "advantage" | "wounded";

/** The building blocks of a skill (games/README.md shows each one). The first five are used by the player; `summon` only by enemies. */
export type SkillEffect =
  /** These enemies join the battle. They act from the next round. Only for enemies. */
  | { do: "summon"; enemies: readonly string[] }
  /** Heals the hero; `perLevel` is added to the roll for every level of the hero. */
  | { do: "heal"; dice: Dice; perLevel?: number }
  /** More actions this turn. */
  | { do: "extraActions"; count: number }
  /** More weapon attacks this turn, on top of the action (D&D's Martial Arts and Flurry of Blows). */
  | { do: "moreAttacks"; count: number }
  /** Marks one enemy, for the extra damage with the `marked` condition. */
  | { do: "markEnemy" }
  /**
   * A check to hide: enemies attack with disadvantage and the hero's next attack has advantage. `target`: a fixed difficulty in place
   * of the check's (D&D's Hide: 15). Each enemy looks for a hidden hero before it attacks: its spot check against the hero's roll.
   */
  | { do: "conceal"; check: string; target?: number }
  /** Advantage on the next attack of this turn. */
  | { do: "aim" }
  /**
   * The user gives itself a condition (D&D's Rage and Reckless Attack): no save, and it ends as the condition says. One that only
   * betters its attacks until its next turn needs an attack left.
   */
  | { do: "gainCondition"; condition: Condition }
  /** Passive: attacks are critical hits from this d20 on. */
  | { do: "critFrom"; roll: number }
  /** Passive: attacks in one attack action. */
  | { do: "attacks"; count: number }
  /**
   * Passive: extra damage on a weapon hit, and with `spells` on the hits of spells that roll to attack too (D&D's Hex; heroes only).
   * Of the hit's damage type, unless it has its own `damageType`. `while`: only with this condition on the attacker (D&D's Frenzy: raging). `oncePerTurn` ones share one use per turn; one more die every
   * `moreDieEvery` levels.
   */
  | { do: "extraDamage"; dice: Dice; when: DamageCondition; while?: Condition; oncePerTurn?: boolean; moreDieEvery?: number; damageType?: string; spells?: boolean }
  /** Passive (D&D's Graze): a weapon attack that misses still does the modifier of `stat` in damage, of the weapon's type. Nothing if it adds nothing. */
  | { do: "missDamage"; stat: string }
  /** Passive (D&D's Dark One's Blessing): when an enemy falls, the hero gets back `hp`, plus `perLevel` for each of their levels. */
  | { do: "healOnKill"; hp: number; perLevel?: number }
  /** Passive, once per turn (Horde Breaker): after a weapon attack, one more with the same weapon at another enemy standing. */
  | { do: "secondTarget" }
  /** Passive: an enemy that hits the hero has disadvantage on the rest of its attacks that turn. */
  | { do: "guardAfterHit" }
  /** Passive: a lower d20 counts as this in the checks the hero's class is best at. */
  | { do: "minimumRoll"; roll: number }
  /** Reaction, by itself: the hero takes this share of a hit. */
  | { do: "softenHit"; takes: number }
  /** Reaction, by itself (D&D's Cutting Words): these dice off the attack roll of an enemy that hits, when they could make it miss. Not off a critical hit. */
  | { do: "cutRoll"; dice: Dice }
  /** Knocks the enemy down (D&D 2024's Shove): it saves with the best of `saves` against 8 + the modifier of `stat` + proficiency. */
  | { do: "shove"; condition: Condition; stat: string; saves: readonly SaveKey[] }
  /** Enemies only (Pack Tactics): advantage on its attacks while another enemy of the battle stands and can act. */
  | { do: "packTactics" };

export type SkillEffectKind = SkillEffect["do"];

/** The blocks of one kind. */
export type EffectOf<K extends SkillEffectKind> = Extract<SkillEffect, { do: K }>;

/** A block and the skill it comes from. */
export interface KnownEffect<K extends SkillEffectKind> {
  key: string;
  effect: EffectOf<K>;
}
