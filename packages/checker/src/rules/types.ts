import type { EffectForms, EffectTarget, Skill, Spell } from "@terminal-void/engine";

/** The tables whose rows have effects. */
export type MoveTable = "skills" | "spells";

/** What can be written in a field; the schema says each one exactly. */
export type FieldType =
  | "dice" | "diceByLevel" | "whole" | "count" | "d20" | "share" | "flag" | "uses" | "learners" | "effects"
  | "stat" | "stats" | "save" | "saves" | "condition" | "damageType" | "damageTypes" | "extraDamage" | "sendsBack"
  | "check" | "spell" | "spells" | "skill" | "enemies" | "forms"
  | { readonly oneOf: readonly (string | boolean)[] };

export interface FieldRule {
  type: FieldType;
  about: string;
  /** Other fields it goes with: without them it says nothing. */
  needs?: readonly string[];
  /** Fields it can't be with. */
  not?: readonly string[];
  /** Only in an effect for these (its `to`). */
  to?: readonly EffectTarget[];
}

/** What a group of fields asks for. */
export interface Fields<K extends string = string> {
  /** `null`: the engine's type has it, but here it does nothing. */
  fields: Readonly<Record<K, FieldRule | null>>;
  needed?: readonly K[];
  /** At least one of these. */
  any?: readonly K[];
  /** Exactly one of these. */
  one?: readonly K[];
}

/** A form of an effect: what a kind does at one of its moments. */
export interface FormRule<K extends string = string> extends Fields<K> {
  about: string;
  example: Readonly<Record<string, unknown>>;
  /** Heroes can't have it. */
  enemiesOnly?: boolean;
}

type FieldOf<T> = Exclude<keyof T & string, "do" | "when" | "to">;

/** Every form there is, each with every field of its type in the engine: one missing doesn't compile. */
export type FormRules = { readonly [F in keyof EffectForms]: FormRule<FieldOf<EffectForms[F]>> };

export interface MoveRules {
  skills: Fields<Exclude<keyof Skill, "id">>;
  spells: Fields<Exclude<keyof Spell, "id">>;
}

/** The ids of a game, for what names them. A list that is empty takes any id. */
export type GameIds = Readonly<Record<"stats" | "saves" | "conditions" | "damageTypes" | "enemyTypes" | "checks" | "spells" | "skills" | "enemies" | "classes", readonly string[]>>;
