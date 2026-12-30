import type { SkillEffectKind } from "./types";

/** Blocks that work by themselves; the player uses the rest. */
export const PASSIVE: ReadonlySet<SkillEffectKind> = new Set<SkillEffectKind>(["critFrom", "attacks", "extraDamage", "missDamage", "healOnKill", "spellBonus", "unarmored", "reduceHit", "guardAfterHit", "secondTarget", "minimumRoll", "softenHit", "cutRoll", "packTactics"]);
