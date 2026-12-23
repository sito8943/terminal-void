import { lookup, type GameData } from "../game-data";
import { d20 } from "../dice";
import { knownEffects } from "../skills/utils";
import type { Rng } from "../rng";
import type { Character } from "../types";
import type { CheckRoll } from "./types";

/** What the hero adds to the d20: more if their class is the expert, and +1 every few levels. */
export const checkBonus = (game: GameData, c: Character, key: string): number =>
  (lookup(game, "checks", key).expert === c.stats.id ? game.rules.checkExpertBonus : game.rules.checkBonus) + Math.floor(c.level / game.rules.checkLevelsPerBonus);

/** Lowest d20 that counts: some skills never roll low in the class's best check. */
const lowestRoll = (game: GameData, c: Character, key: string): number =>
  lookup(game, "checks", key).expert === c.stats.id ? Math.max(1, ...knownEffects(game, c, "minimumRoll").map(({ effect }) => effect.roll)) : 1;

/** Chance of success, 0–1. */
export function checkChance(game: GameData, c: Character, key: string): number {
  const needed = lookup(game, "checks", key).target - checkBonus(game, c, key);
  return needed <= lowestRoll(game, c, key) ? 1 : Math.max(0, 21 - needed) / 20;
}

export function rollCheck(game: GameData, c: Character, key: string, rng: Rng): CheckRoll & { success: boolean } {
  const roll = Math.max(d20(rng), lowestRoll(game, c, key));
  const bonus = checkBonus(game, c, key);
  const { target } = lookup(game, "checks", key);
  return { roll, bonus, target, success: roll + bonus >= target };
}
