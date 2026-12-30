import type { Dice } from "../dice/types";

/** Ids of `damageTypes`, each with the game's rule (`rules.damage`), or by id how much in percent. */
export type DefenseAmounts = readonly string[] | Readonly<Record<string, number>>;

/** Ids of `damageTypes` that hurt more, less, nothing, or heal. Weak and resists on the same type multiply. */
export interface Defenses {
  /** Takes more of it: a list, `rules.damage.weak` times; a table, that percent more (50: half again). */
  weak?: DefenseAmounts;
  /** Takes less of it: a list, `rules.damage.resists` times; a table, that percent less (20: a fifth less). */
  resists?: DefenseAmounts;
  /** Takes none of it. */
  immune?: readonly string[];
  /** Heals that much instead. */
  absorbs?: readonly string[];
}

/** A row of `damageTypes`: its texts, and the group it is in. */
export interface DamageTypeData {
  /** The id of its group (`"physical"`): a row with no `of` that only sorts types and never deals damage. */
  readonly of?: string;
}

/** Damage of one type that comes on top of a hit: a sword's 1d4 of nature besides its slashing. */
export interface DamagePart {
  damage: Dice;
  /** An id of `damageTypes` (a type, not a group). */
  damageType: string;
  /** Ids of `enemyTypes`: it only comes against an enemy of one of them (D&D's Divine Smite on fiends and undead), never against the hero. */
  against?: readonly string[];
}

/** What does damage: a weapon, something thrown, an enemy's attack. */
export interface DamageSource {
  damage: Dice;
  /** An id of `damageTypes`. */
  damageType?: string;
  /** Rolled with every hit (twice the dice on a critical), each part against the defenses of its own type. */
  extraDamage?: readonly DamagePart[];
}

/** What is rolled against AC: a weapon or an enemy's attack. */
export interface AttackSource extends DamageSource {
  /** From afar (a bow): a prone target is harder to hit, not easier. */
  ranged?: boolean;
}
