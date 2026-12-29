import type { BattleEffects, ConditionStats, DamageCondition, TurnBudget } from "../types";

export const NO_EFFECTS: BattleEffects = {
  used: {}, hidden: false, hideTotal: 0, aiming: false, marked: null, shield: 0, burned: {}, enemyUsed: {}, reactions: true, heroConditions: [], heroSaves: {}, conditions: {}, enemySaves: {}, enemyHidden: {}, round: 1,
};

/** What the hero has at the start of each of their turns. */
export const FULL_BUDGET: TurnBudget = { actions: 1, attacks: 0, bonus: true, reaction: true, extra: true, second: true };

/** Which extra damage lands first, by its condition: it matters when only one of them fits in the turn. */
export const DAMAGE_PRIORITY: readonly DamageCondition[] = ["marked", "advantage", "wounded"];

/** The most enemies that stand in a battle at once: a group has at most this many, and those called come only while there is room. */
export const MAX_GROUP = 5;

/** A condition that ends with a save ends after this many of its turns at most (D&D: 1 minute). */
export const CONDITION_TURNS = 10;

/** The conditions of a game without a `conditions` table: the ones this engine had before it had one. Asleep: shaken off with a save (the spell's), at most 3 turns, or when hurt. */
export const BUILT_IN_CONDITIONS: Readonly<Record<string, ConditionStats>> = {
  prone: { id: "prone", attacksAgainst: { melee: "advantage", ranged: "disadvantage" }, ownAttacks: "disadvantage", ends: ["ownTurn"] },
  paralyzed: { id: "paralyzed", attacksAgainst: "advantage", saves: { str: "fail", dex: "fail" }, skipsTurn: true, meleeCrits: true, ends: ["save"] },
  asleep: { id: "asleep", attacksAgainst: "advantage", skipsTurn: true, ends: ["damage", "save", { turns: 3 }] },
};

/** What advantage does in games whose rules don't say (D&D's: two d20). */
export const DEFAULT_ADVANTAGE = { dice: 2 } as const;
