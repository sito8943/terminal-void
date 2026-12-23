import type { BattleEffects, TurnBudget } from "../types";

export const NO_EFFECTS: BattleEffects = {
  used: {}, hidden: false, aiming: false, marked: null, shielded: false, asleep: {}, burned: {}, raised: false, reactions: true,
};

/** What the hero has at the start of each of their turns. */
export const FULL_BUDGET: TurnBudget = { actions: 1, attacks: 0, bonus: true, reaction: true, extra: true };
