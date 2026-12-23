import type { SkillEffect } from "../types";

export type SkillEffectKind = SkillEffect["do"];

/** The blocks of one kind. */
export type EffectOf<K extends SkillEffectKind> = Extract<SkillEffect, { do: K }>;

/** A block and the skill it comes from. */
export interface KnownEffect<K extends SkillEffectKind> {
  key: string;
  effect: EffectOf<K>;
}
