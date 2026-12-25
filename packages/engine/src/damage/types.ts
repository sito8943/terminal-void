import type { Dice } from "../dice/types";

/** Ids of `damageTypes` that hurt more, less, nothing, or heal. Weak and resists on the same type cancel out. */
export interface Defenses {
  /** Takes `rules.damage.weak` times the damage. */
  weak?: readonly string[];
  /** Takes `rules.damage.resists` times the damage. */
  resists?: readonly string[];
  /** Takes none of it. */
  immune?: readonly string[];
  /** Heals that much instead. */
  absorbs?: readonly string[];
}

/** A row of `damageTypes`: only its id and its texts for now. */
export type DamageTypeData = Readonly<Record<string, never>>;

/** What does damage: a weapon, something thrown, an enemy's attack. */
export interface DamageSource {
  damage: Dice;
  /** An id of `damageTypes`. */
  damageType?: string;
}

/** What is rolled against AC: a weapon or an enemy's attack. */
export interface AttackSource extends DamageSource {
  /** From afar (a bow): a prone target is harder to hit, not easier. */
  ranged?: boolean;
}
