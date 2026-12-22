import { CHECK_BONUS, CHECK_EXPERT_BONUS, CHECK_LEVELS_PER_BONUS, CHECKS, type CheckKey } from "../data";
import { d20 } from "../dice";
import type { Rng } from "../rng";
import type { Character } from "../types";
import type { CheckRoll } from "./types";

/** What the hero adds to the d20: more if their class is the expert, and +1 every few levels. */
export const checkBonus = (c: Character, key: CheckKey): number =>
  (CHECKS[key].expert === c.stats.id ? CHECK_EXPERT_BONUS : CHECK_BONUS) + Math.floor(c.level / CHECK_LEVELS_PER_BONUS);

/** Chance of success, 0–1. */
export function checkChance(c: Character, key: CheckKey): number {
  const faces = 21 - (CHECKS[key].target - checkBonus(c, key));
  return Math.min(20, Math.max(0, faces)) / 20;
}

export function rollCheck(c: Character, key: CheckKey, rng: Rng): CheckRoll & { success: boolean } {
  const roll = d20(rng);
  const bonus = checkBonus(c, key);
  const { target } = CHECKS[key];
  return { roll, bonus, target, success: roll + bonus >= target };
}
