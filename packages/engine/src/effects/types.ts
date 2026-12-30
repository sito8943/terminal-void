import type { Condition } from "../battle/types";
import type { DamagePart } from "../damage/types";
import type { Dice } from "../dice/types";
import type { Ref } from "../messages/types";
import type { SaveKey } from "../stats/types";

/** Dice that change with the level, by the level they come at (D&D's Bardic Inspiration: `{ "5": 1d8 }`). */
export type DiceByLevel = Readonly<Record<string, Dice>>;

/** When extra damage lands: on the marked enemy, if the attack had advantage, or on an enemy already wounded. */
export type DamageCondition = "marked" | "advantage" | "wounded";

/** A hit sent back: the attacker saves against 8 + the modifier of `dcStat` + proficiency, or takes these dice plus the modifier of `stat`, of the hit's damage type. */
export interface SendsBack {
  dice: Dice;
  byLevel?: DiceByLevel;
  stat?: string;
  save: SaveKey;
  dcStat: string;
  /** The skill that pays for it with one of its uses; without any left, nothing goes back. Missing: it is free. */
  spends?: string;
}

/** Who an effect is for: its user; its user or an ally (only the user, until there is a party); one enemy or all of them, seen from its user. */
export type EffectTarget = "self" | "ally" | "enemy" | "enemies";

/** Who the player aims a skill or a spell at: themselves, or the enemy at that position in the battle. */
export type AimTarget = "hero" | number;

/**
 * When an effect happens: when its skill or spell is used, all the time, or after its user hits, misses, is hit, or brings an enemy
 * down; `turnEnd`: at the end of the turn of each enemy it is for, while its spell is kept up.
 */
export type EffectMoment = "use" | "always" | "hit" | "miss" | "hurt" | "kill" | "turnEnd";

/** What is always true of a kind of effect. */
export interface EffectRule {
  /** Who it can be for (its `to`); the first one, if it doesn't say. */
  to: readonly [EffectTarget, ...EffectTarget[]];
  /** The moments it can happen at (its `when`); the first one, if it doesn't say. All but `use` work by themselves: nobody picks them. */
  when: readonly [EffectMoment, ...EffectMoment[]];
  /** Only skills, or only spells, can have it. */
  only?: "skill" | "spell";
  /** Enemies know how to use it. */
  enemies?: boolean;
}

/**
 * The building blocks of skills and spells (games/README.md shows each one). A `stat` is an id of the game's `stats`, or `main`: the
 * main stat of the hero's class. A `dcStat` says what others save against: 8 + its modifier + proficiency; without it, the save DC of
 * its user's spells.
 */
export type Effect =
  /** These enemies join the battle. They act from the next round. Only for enemies. */
  | { do: "summon"; enemies: readonly string[] }
  /**
   * Heals its user: the dice, plus `perLevel` for every level, plus the modifier of `stat`. `upTo`: never above this share of the
   * max HP (D&D's Preserve Life: half). `points`: the skill's uses are HP, and it gives back what is missing while some are left (D&D's
   * Lay on Hands). With `when: "hit"`, for each enemy the damage of the same skill or spell lands on: that, or this `share` of the
   * damage (D&D's Vampiric Touch: half).
   */
  | { do: "heal"; to?: "self" | "ally"; when?: "use" | "hit"; dice?: Dice; perLevel?: number; stat?: string; upTo?: number; points?: boolean; share?: number }
  /** More actions this turn. */
  | { do: "extraActions"; count: number }
  /**
   * More attacks this turn, on top of the action: with the weapon, or with `damage`, unarmed strikes of their own dice (D&D's
   * Martial Arts and Flurry of Blows), which come after the attacks of the action.
   */
  | { do: "moreAttacks"; count: number; damage?: Dice; byLevel?: DiceByLevel; damageType?: string }
  /** A die kept for the next d20 of the hero that fails by little enough: an attack or a save (D&D's Bardic Inspiration). */
  | { do: "inspire"; dice: Dice; byLevel?: DiceByLevel }
  /**
   * The hero takes the armor and the attack of a beast, a row of `enemies` by the level it comes at, and casts nothing; used again,
   * they leave it for free. `perLevel`: temporary HP for every level (D&D's Wild Shape).
   */
  | { do: "shapeshift"; forms: Readonly<Record<string, string>>; perLevel?: number }
  /** The next spell this turn that would take the action takes the bonus action. Not with another spell that costs MP in the same turn (D&D's Quickened Spell). */
  | { do: "quicken" }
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
  /** Passive: when an enemy falls, the hero gets back `hp`, plus `perLevel` for each of their levels and the modifier of `stat`. `temporary`: as temporary HP (D&D's Dark One's Blessing). */
  | { do: "healOnKill"; hp?: number; perLevel?: number; stat?: string; temporary?: boolean }
  /** Passive: the modifier of `stat` in each hit of this spell (D&D's Agonizing Blast). */
  | { do: "spellBonus"; spell: string; stat: string }
  /** Passive: armor of the hero's own, this base plus the modifiers of `stats`, when it is better than the class's (D&D's Unarmored Defense). */
  | { do: "unarmored"; base: number; stats: readonly string[] }
  /** Passive, once per turn (Horde Breaker): after a weapon attack, one more with the same weapon at another enemy standing. */
  | { do: "secondTarget" }
  /** Passive: an enemy that hits the hero has disadvantage on the rest of its attacks that turn. */
  | { do: "guardAfterHit" }
  /** Passive: a lower d20 counts as this in the checks the hero's class is best at. */
  | { do: "minimumRoll"; roll: number }
  /** Reaction, by itself: the hero takes this share of a hit. */
  | { do: "softenHit"; takes: number }
  /** Reaction, by itself (D&D's Deflect Attacks): these dice, plus `perLevel` for every level and the modifier of `stat`, off the damage of a hit. `types`: only of these damage types or groups. `sendsBack`: what the attacker risks when nothing of the hit is left. */
  | { do: "reduceHit"; dice: Dice; perLevel?: number; stat?: string; types?: readonly string[]; sendsBack?: SendsBack }
  /** Reaction, by itself (D&D's Cutting Words): these dice off the attack roll of an enemy that hits, when they could make it miss. Not off a critical hit. */
  | { do: "cutRoll"; dice: Dice; byLevel?: DiceByLevel }
  /** Knocks the enemy down (D&D 2024's Shove): it saves with the best of `saves` against 8 + the modifier of `stat` + proficiency. */
  | { do: "shove"; to?: "enemy" | "enemies"; condition: Condition; stat: string; saves: readonly SaveKey[] }
  /**
   * Hurts an enemy, or all of them (`maxTargets`: this many at most). How it can fail: with `roll: "attack"`, a d20 against their
   * armor; with `save`, theirs, for half, or for nothing with `onSave`; with neither, it always lands. `hits`: this many times, each
   * at the enemy the player picks (not with a `save`). `extraDamage`: more damage of other types with each hit. With
   * `when: "turnEnd"`, it hurts each enemy it is for at the end of their turn, while the hero keeps the spell up (D&D's Spirit Guardians).
   */
  | {
      do: "damage"; to?: "enemy" | "enemies"; when?: "use" | "turnEnd"; dice: Dice; byLevel?: DiceByLevel; perLevel?: number; stat?: string; damageType?: string;
      roll?: "attack"; save?: SaveKey; dcStat?: string; onSave?: "none"; hits?: number; maxTargets?: number; extraDamage?: readonly DamagePart[];
    }
  /**
   * Leaves a condition on an enemy, or all of them (`maxTargets`: this many at most). With `save`, unless they make it, and the same
   * save ends it (D&D's Sleep); with none, always. With `when: "hit"`, on each enemy the damage of the same skill or spell lands on
   * (D&D's Guiding Bolt); one that saved from the damage doesn't get it.
   */
  | { do: "condition"; to?: "enemy" | "enemies"; when?: "use" | "hit"; condition: Condition; save?: SaveKey; dcStat?: string; maxTargets?: number }
  /**
   * Marks an enemy while the hero keeps the spell up: the hero's weapon hits on it do these dice more, of the hit's type unless it has
   * its own `damageType`. `spells`: so do the spells that roll to attack (D&D's Hex and Hunter's Mark).
   */
  | { do: "mark"; dice: Dice; damageType?: string; spells?: boolean }
  /** In a `reaction` spell (D&D's Shield): raised by itself when it turns a hit into a miss, it adds this armor until the hero's next turn. */
  | { do: "armor"; ac: number }
  /** Enemies only (Pack Tactics): advantage on its attacks while another enemy of the battle stands and can act. */
  | { do: "packTactics" };

export type EffectKind = Effect["do"];

/** The blocks of one kind. */
export type EffectOf<K extends EffectKind> = Extract<Effect, { do: K }>;

/** A skill or a spell, as messages name it. */
export interface Source extends Ref {
  ref: "skill" | "spell";
}

/** Who uses a skill or a spell, as far as its numbers go: a hero, or an enemy with its caster level and scores. */
export interface EffectUser {
  level: number;
  modifier: (stat: string) => number;
}
