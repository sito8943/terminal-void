import type { BattleEffects, ConditionStats, DamageCondition, TurnBudget } from "../types";

export const NO_EFFECTS: BattleEffects = {
  used: {}, hidden: false, hideTotal: 0, aiming: false, marked: null, shield: 0, asleep: {}, burned: {}, enemyUsed: {}, reactions: true, heroAsleep: 0, sleptTurns: 0, heroConditions: [], heroSaves: {}, conditions: {}, enemySaves: {}, enemyHidden: {}, round: 1,
};

/** Sleep is shaken off with this save, as D&D's Sleep (Wisdom). Without that stat the save gets no modifier. */
export const SLEEP_SAVE = "wis";

/** A sleeping hero wakes up after this many lost turns, even without a good save. */
export const MAX_SLEEP = 3;

/** What the hero has at the start of each of their turns. */
export const FULL_BUDGET: TurnBudget = { actions: 1, attacks: 0, bonus: true, reaction: true, extra: true, second: true };

/** Which extra damage lands first, by its condition: it matters when only one of them fits in the turn. */
export const DAMAGE_PRIORITY: readonly DamageCondition[] = ["marked", "advantage", "wounded"];

/** A condition that ends with a save ends after this many of its turns at most (D&D: 1 minute). */
export const CONDITION_TURNS = 10;

/** The conditions of a game without a `conditions` table: the two this engine had before it had one. */
export const BUILT_IN_CONDITIONS: Readonly<Record<string, ConditionStats>> = {
  prone: { id: "prone", attacksAgainst: { melee: "advantage", ranged: "disadvantage" }, ownAttacks: "disadvantage", ends: ["ownTurn"] },
  paralyzed: { id: "paralyzed", attacksAgainst: "advantage", saves: { str: "fail", dex: "fail" }, skipsTurn: true, meleeCrits: true, ends: ["save"] },
};

/** What advantage does in games whose rules don't say (D&D's: two d20). */
export const DEFAULT_ADVANTAGE = { dice: 2 } as const;
