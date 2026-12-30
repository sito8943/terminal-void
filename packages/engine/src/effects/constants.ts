import type { EffectRule, EffectKind } from "./types";

/** Every kind of effect and what is always true of it. The checker and the studio read it too, so a kind is described only here. */
export const EFFECTS: Readonly<Record<EffectKind, EffectRule>> = {
  heal: { to: ["self", "ally"], when: ["use", "hit"], enemies: true },
  damage: { to: ["enemy", "enemies"], when: ["use", "turnEnd"], enemies: true },
  condition: { to: ["enemy", "enemies"], when: ["use", "hit"], enemies: true },
  mark: { to: ["enemy"], when: ["use"], only: "spell" },
  armor: { to: ["self"], when: ["hurt"], only: "spell" },
  extraActions: { to: ["self"], when: ["use"], enemies: true },
  moreAttacks: { to: ["self"], when: ["use"] },
  markEnemy: { to: ["enemy"], when: ["use"], only: "skill" },
  conceal: { to: ["self"], when: ["use"], enemies: true },
  aim: { to: ["self"], when: ["use"] },
  gainCondition: { to: ["self"], when: ["use"], enemies: true },
  shove: { to: ["enemy", "enemies"], when: ["use"] },
  inspire: { to: ["self"], when: ["use"], only: "skill" },
  quicken: { to: ["self"], when: ["use"], only: "skill" },
  shapeshift: { to: ["self"], when: ["use"], only: "skill" },
  critFrom: { to: ["self"], when: ["always"], only: "skill", enemies: true },
  attacks: { to: ["self"], when: ["always"], only: "skill", enemies: true },
  extraDamage: { to: ["self"], when: ["hit"], only: "skill", enemies: true },
  missDamage: { to: ["self"], when: ["miss"], only: "skill" },
  spellBonus: { to: ["self"], when: ["always"], only: "skill" },
  unarmored: { to: ["self"], when: ["always"], only: "skill" },
  healOnKill: { to: ["self"], when: ["kill"], only: "skill" },
  guardAfterHit: { to: ["self"], when: ["hurt"], only: "skill" },
  secondTarget: { to: ["self"], when: ["hit"], only: "skill" },
  minimumRoll: { to: ["self"], when: ["always"], only: "skill" },
  softenHit: { to: ["self"], when: ["hurt"], only: "skill" },
  reduceHit: { to: ["self"], when: ["hurt"], only: "skill" },
  cutRoll: { to: ["self"], when: ["hurt"], only: "skill" },
  packTactics: { to: ["self"], when: ["always"], only: "skill", enemies: true },
  summon: { to: ["self"], when: ["use"], enemies: true },
};

const kinds = Object.keys(EFFECTS) as EffectKind[];

/** Effects that work by themselves; the player uses the rest. */
export const PASSIVE: ReadonlySet<EffectKind> = new Set(kinds.filter((kind) => EFFECTS[kind].when[0] !== "use"));
