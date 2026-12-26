import type { BattleEffects, DamageCondition, TurnBudget } from "../types";

export const NO_EFFECTS: BattleEffects = {
  used: {}, hidden: false, hideTotal: 0, aiming: false, marked: null, shield: 0, asleep: {}, burned: {}, enemyUsed: {}, reactions: true, heroAsleep: 0, sleptTurns: 0, heroConditions: [], heroSaves: {}, conditions: {}, enemyHidden: {}, round: 1,
};

/** Sleep is shaken off with this save, as D&D's Sleep (Wisdom). Without that stat the save gets no modifier. */
export const SLEEP_SAVE = "wis";

/** A sleeping hero wakes up after this many lost turns, even without a good save. */
export const MAX_SLEEP = 3;

/** What the hero has at the start of each of their turns. */
export const FULL_BUDGET: TurnBudget = { actions: 1, attacks: 0, bonus: true, reaction: true, extra: true, second: true };

/** Which extra damage lands first, by its condition: it matters when only one of them fits in the turn. */
export const DAMAGE_PRIORITY: readonly DamageCondition[] = ["marked", "advantage", "wounded"];

/** A condition that lasts ends after this many of its turns at most (D&D: 1 minute). */
export const CONDITION_TURNS = 10;
/** Saves a paralyzed creature fails by itself, as in D&D. */
export const HELD_FAILS: readonly string[] = ["str", "dex"];

/** What advantage does in games whose rules don't say (D&D's: two d20). */
export const DEFAULT_ADVANTAGE = { dice: 2 } as const;
