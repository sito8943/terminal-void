import type { EffectKind, EffectMoment, EffectRule } from "./types";

/**
 * Every kind of effect, the moments it can happen at (its `when`) and what is always true of it at each one. Without a `when`, it
 * happens at the first one. All but `use` work by themselves: nobody picks them. The checker and the studio read it too, so a kind is
 * described only here.
 */
export const EFFECTS: Readonly<Record<EffectKind, Readonly<Partial<Record<EffectMoment, EffectRule>>>>> = {
  damage: {
    use: { to: ["enemy", "enemies", "all"], enemies: true },
    hit: { to: ["enemy"], only: "skill", enemies: true },
    miss: { to: ["enemy"], only: "skill" },
    turnEnd: { to: ["enemy", "enemies"], only: "spell" },
  },
  heal: {
    use: { to: ["self", "ally"], enemies: true },
    hit: { to: ["self"], enemies: true },
    kill: { to: ["self"], only: "skill" },
  },
  condition: {
    use: { to: ["enemy", "enemies", "all", "self"], enemies: true },
    hit: { to: ["enemy"], enemies: true },
  },
  runAway: {
    use: { to: ["enemy", "enemies"], enemies: true },
    hit: { to: ["enemy"], enemies: true },
  },
  mark: { use: { to: ["enemy"] } },
  hide: { use: { to: ["self"], enemies: true } },
  armor: {
    always: { to: ["self"], only: "skill" },
    hurt: { to: ["self"], only: "spell" },
  },
  lessDamage: { hurt: { to: ["self"], only: "skill" } },
  roll: {
    use: { to: ["self"] },
    always: { to: ["self"], only: "skill", enemies: true },
    hurt: { to: ["self"], only: "skill" },
  },
  moreAttacks: {
    use: { to: ["self"] },
    always: { to: ["self"], only: "skill", enemies: true },
    hit: { to: ["self"], only: "skill" },
  },
  moreActions: { use: { to: ["self"], enemies: true } },
  shapeshift: { use: { to: ["self"], only: "skill" } },
  summon: { use: { to: ["self"], enemies: true } },
};
