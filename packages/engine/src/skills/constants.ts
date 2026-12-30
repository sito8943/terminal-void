import type { EffectRule, SkillEffectKind } from "./types";

/** Every kind of effect and what is always true of it. The checker and the studio read it too, so a kind is described only here. */
export const EFFECTS: Readonly<Record<SkillEffectKind, EffectRule>> = {
  heal: { to: ["self", "ally"], when: "use", enemies: true },
  damage: { to: ["enemy", "enemies"], when: "use", enemies: true },
  extraActions: { to: ["self"], when: "use", enemies: true },
  moreAttacks: { to: ["self"], when: "use" },
  markEnemy: { to: ["enemy"], when: "use" },
  conceal: { to: ["self"], when: "use", enemies: true },
  aim: { to: ["self"], when: "use" },
  gainCondition: { to: ["self"], when: "use", enemies: true },
  shove: { to: ["enemy", "enemies"], when: "use" },
  inspire: { to: ["self"], when: "use" },
  quicken: { to: ["self"], when: "use" },
  shapeshift: { to: ["self"], when: "use" },
  critFrom: { to: ["self"], when: "always", enemies: true },
  attacks: { to: ["self"], when: "always", enemies: true },
  extraDamage: { to: ["self"], when: "hit", enemies: true },
  missDamage: { to: ["self"], when: "miss" },
  spellBonus: { to: ["self"], when: "always" },
  unarmored: { to: ["self"], when: "always" },
  healOnKill: { to: ["self"], when: "kill" },
  guardAfterHit: { to: ["self"], when: "hurt" },
  secondTarget: { to: ["self"], when: "hit" },
  minimumRoll: { to: ["self"], when: "always" },
  softenHit: { to: ["self"], when: "hurt" },
  reduceHit: { to: ["self"], when: "hurt" },
  cutRoll: { to: ["self"], when: "hurt" },
  packTactics: { to: ["self"], when: "always", enemies: true },
  summon: { to: ["self"], when: "use", enemies: true },
};

const kinds = Object.keys(EFFECTS) as SkillEffectKind[];

/** Blocks that work by themselves; the player uses the rest. */
export const PASSIVE: ReadonlySet<SkillEffectKind> = new Set(kinds.filter((kind) => EFFECTS[kind].when !== "use"));
