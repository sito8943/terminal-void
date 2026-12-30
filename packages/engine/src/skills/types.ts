import type { Effect, EffectKind, EffectOf } from "../effects/types";

/** What a class learns at a level: a spell or a skill. */
export interface Learnable {
  id: string;
  /** Classes that learn it, by id, with the hero level at which each one does; without any, only the enemies that list it (or a mechanic of theirs) know it. */
  classes?: Readonly<Record<string, number>>;
  /** HP it costs; it can't be used with that much HP or less. */
  hp?: number;
}

/** A fixed number, or one that grows: `perLevel` for each level plus the modifier of `stat`; 1 at least. */
export type Uses = number | { readonly perLevel?: number; readonly stat?: string };

/** What heroes and enemies can do besides attacking and casting: a class learns it at a level, an enemy lists it in its `skills`. */
export interface Skill extends Learnable {
  /** What it takes from the turn. `action`: instead of attacking. `passive` and `reaction` work by themselves; nobody picks them. */
  cost: "action" | "bonus" | "free" | "passive" | "reaction";
  /** Times it can be used in one battle, reactions too (no limit, if missing). */
  uses?: Uses;
  /** It spends the uses of this other skill, in place of its own (D&D's Cutting Words: Bardic Inspirations). */
  sharesUses?: string;
  /** How many of those uses it takes each time (1 if missing; D&D's Quickened Spell: 2 sorcery points). */
  spends?: number;
  /** Only at this share of the user's HP or less (always, if missing). */
  below?: number;
  /** What it does, in order. */
  effects: readonly Effect[];
}

/** A block and the skill it comes from. */
export interface KnownEffect<K extends EffectKind> {
  key: string;
  effect: EffectOf<K>;
}
