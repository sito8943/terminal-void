import type { GameData } from "../game-data";
import { d20 } from "../dice";
import { skillsOf } from "../skills";
import type { Rng } from "../rng";
import type { Character } from "../types";
import type { CheckKey, CheckRoll } from "./types";

/** What the hero adds to the d20: more if their class is the expert, and +1 every few levels. */
export const checkBonus = ({ checks, rules }: GameData, c: Character, key: CheckKey): number =>
  (checks[key].expert === c.stats.id ? rules.checkExpertBonus : rules.checkBonus) + Math.floor(c.level / rules.checkLevelsPerBonus);

/** Lowest d20 that counts: Reliable Talent never rolls low in the class's best check. */
const lowestRoll = (game: GameData, c: Character, key: CheckKey): number =>
  game.checks[key].expert === c.stats.id && skillsOf(game, c).includes("reliable_talent") ? game.rules.reliableRoll : 1;

/** Chance of success, 0–1. */
export function checkChance(game: GameData, c: Character, key: CheckKey): number {
  const needed = game.checks[key].target - checkBonus(game, c, key);
  return needed <= lowestRoll(game, c, key) ? 1 : Math.max(0, 21 - needed) / 20;
}

export function rollCheck(game: GameData, c: Character, key: CheckKey, rng: Rng): CheckRoll & { success: boolean } {
  const roll = Math.max(d20(rng), lowestRoll(game, c, key));
  const bonus = checkBonus(game, c, key);
  const { target } = game.checks[key];
  return { roll, bonus, target, success: roll + bonus >= target };
}
