import { CHECK_BONUS, CHECK_EXPERT_BONUS, CHECK_LEVELS_PER_BONUS, CHECKS, RELIABLE_ROLL, type CheckKey } from "../data";
import { d20 } from "../dice";
import { skillsOf } from "../skills";
import type { Rng } from "../rng";
import type { Character } from "../types";
import type { CheckRoll } from "./types";

/** What the hero adds to the d20: more if their class is the expert, and +1 every few levels. */
export const checkBonus = (c: Character, key: CheckKey): number =>
  (CHECKS[key].expert === c.stats.id ? CHECK_EXPERT_BONUS : CHECK_BONUS) + Math.floor(c.level / CHECK_LEVELS_PER_BONUS);

/** Lowest d20 that counts: Reliable Talent never rolls low in the class's best check. */
const lowestRoll = (c: Character, key: CheckKey): number =>
  CHECKS[key].expert === c.stats.id && skillsOf(c).includes("reliable_talent") ? RELIABLE_ROLL : 1;

/** Chance of success, 0–1. */
export function checkChance(c: Character, key: CheckKey): number {
  const needed = CHECKS[key].target - checkBonus(c, key);
  return needed <= lowestRoll(c, key) ? 1 : Math.max(0, 21 - needed) / 20;
}

export function rollCheck(c: Character, key: CheckKey, rng: Rng): CheckRoll & { success: boolean } {
  const roll = Math.max(d20(rng), lowestRoll(c, key));
  const bonus = checkBonus(c, key);
  const { target } = CHECKS[key];
  return { roll, bonus, target, success: roll + bonus >= target };
}
