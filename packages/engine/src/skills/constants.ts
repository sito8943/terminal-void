import type { EffectRule, SkillEffectKind } from "./types";

/** Every kind of effect and what is always true of it. The checker and the studio read it too, so a kind is described only here. */
export const EFFECTS: Readonly<Record<SkillEffectKind, EffectRule>> = {
  heal: { to: ["self", "ally"], enemies: true },
  damage: { to: ["enemy", "enemies"], enemies: true },
  extraActions: { to: ["self"], enemies: true },
  moreAttacks: { to: ["self"] },
  markEnemy: { to: ["enemy"] },
  conceal: { to: ["self"], enemies: true },
  aim: { to: ["self"] },
  gainCondition: { to: ["self"], enemies: true },
  shove: { to: ["enemy", "enemies"] },
  inspire: { to: ["self"] },
  quicken: { to: ["self"] },
  shapeshift: { to: ["self"] },
  critFrom: { to: ["self"], passive: true, enemies: true },
  attacks: { to: ["self"], passive: true, enemies: true },
  extraDamage: { to: ["self"], passive: true, enemies: true },
  missDamage: { to: ["self"], passive: true },
  spellBonus: { to: ["self"], passive: true },
  unarmored: { to: ["self"], passive: true },
  healOnKill: { to: ["self"], passive: true },
  guardAfterHit: { to: ["self"], passive: true },
  secondTarget: { to: ["self"], passive: true },
  minimumRoll: { to: ["self"], passive: true },
  softenHit: { to: ["self"], passive: true },
  reduceHit: { to: ["self"], passive: true },
  cutRoll: { to: ["self"], passive: true },
  packTactics: { to: ["self"], passive: true, enemies: true },
  summon: { to: ["self"], enemies: true },
};

const kinds = Object.keys(EFFECTS) as SkillEffectKind[];

/** Blocks that work by themselves; the player uses the rest. */
export const PASSIVE: ReadonlySet<SkillEffectKind> = new Set(kinds.filter((kind) => EFFECTS[kind].passive));
