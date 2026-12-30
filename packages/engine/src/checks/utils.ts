import { raceOf } from "../character";
import { entryOf, lookup, type GameData } from "../game-data";
import type { Advantage } from "../battle/types";
import { rollD20 } from "../battle/utils";
import { d20 } from "../dice";
import { knownEffects } from "../skills/utils";
import type { Rng } from "../rng";
import { proficiency, statModifier, statScore } from "../stats";
import type { Character, Enemy } from "../types";
import { PASSIVE_BASE } from "./constants";
import type { CheckLevel, CheckRoll } from "./types";

/** Expertise adds the proficiency twice, like D&D's; being proficient adds it once. */
const TIMES = { proficient: 1, expert: 2 } as const;

/** Whether the game has this check: a game may have no sneak or no spot. */
export const hasCheck = (game: GameData, key: string): boolean => entryOf(game.checks, key) !== undefined;

/**
 * How good the hero is at a check: the best of their class's and race's `checks` (expert > proficient), or undefined.
 * The old `expert` on the check itself still counts for its class.
 */
export function checkLevel(game: GameData, c: Character, key: string): CheckLevel | undefined {
  const own = c.stats.checks?.[key] ?? (entryOf(game.checks, key)?.expert === c.stats.id ? "expert" : undefined);
  const race = raceOf(game, c.race)?.checks?.[key];
  return own === "expert" || race === "expert" ? "expert" : own ?? race;
}

/**
 * What the hero adds to the d20. With a `stat`: its modifier, plus the proficiency once (proficient) or twice (expert). Without
 * one: `rules.checkExpertBonus`, `checkProficientBonus` (or `checkBonus`) or `checkBonus`, and +1 every few levels.
 */
export function checkBonus(game: GameData, c: Character, key: string): number {
  const { stat } = lookup(game, "checks", key);
  const level = checkLevel(game, c, key);
  if (game.stats && stat !== undefined) return statModifier(statScore(game, c, stat)) + (level ? TIMES[level] * proficiency(game, c.level) : 0);
  const { checkExpertBonus = 0, checkBonus: plain = 0, checkProficientBonus = plain, checkLevelsPerBonus } = game.rules;
  const levelBonus = checkLevelsPerBonus ? Math.floor(c.level / checkLevelsPerBonus) : 0;
  return (level === "expert" ? checkExpertBonus : level === "proficient" ? checkProficientBonus : plain) + levelBonus;
}

/** An enemy's bonus in a check: its own, or the modifier of the check's stat; undefined if the game has neither. */
export function enemyCheck(game: GameData, e: Enemy, key: string): number | undefined {
  const own = e.checks?.[key];
  if (own !== undefined) return own;
  const stat = entryOf(game.checks, key)?.stat;
  return game.stats && stat !== undefined ? statModifier(e.stats?.[stat] ?? PASSIVE_BASE) : undefined;
}

/** Which of the enemies the check goes against: the one with the best bonus in its `opposedBy`, or undefined (the plain target). */
export function checkFoe(game: GameData, key: string, enemies: readonly Enemy[] = []): number | undefined {
  const opposedBy = entryOf(game.checks, key)?.opposedBy;
  if (opposedBy === undefined) return undefined;
  return enemies.reduce<number | undefined>((best, e, i) => {
    const bonus = enemyCheck(game, e, opposedBy);
    if (bonus === undefined) return best;
    return best === undefined || bonus > (enemyCheck(game, enemies[best] as Enemy, opposedBy) ?? -Infinity) ? i : best;
  }, undefined);
}

/** What the d20 plus the bonus has to reach: 10 + the best enemy's bonus in an opposed check, or the check's `target`. */
export function checkTarget(game: GameData, key: string, enemies: readonly Enemy[] = []): number {
  const check = lookup(game, "checks", key);
  const foe = checkFoe(game, key, enemies);
  const bonus = foe === undefined || check.opposedBy === undefined ? undefined : enemyCheck(game, enemies[foe] as Enemy, check.opposedBy);
  return bonus === undefined ? check.target : PASSIVE_BASE + bonus;
}

/** Lowest d20 that counts: some skills never roll low in a check the hero is proficient or expert in. */
const lowestRoll = (game: GameData, c: Character, key: string): number =>
  checkLevel(game, c, key) !== undefined ? Math.max(1, ...knownEffects(game, c, "roll.always").flatMap(({ effect }) => effect.atLeast ?? [])) : 1;

/** Chance of success, 0–1, against these enemies if the check is opposed. */
export function checkChance(game: GameData, c: Character, key: string, enemies: readonly Enemy[] = []): number {
  const needed = checkTarget(game, key, enemies) - checkBonus(game, c, key);
  return needed <= lowestRoll(game, c, key) ? 1 : Math.max(0, 21 - needed) / 20;
}

/** A check against its target, or against `fixed` if given. */
export function rollCheck(game: GameData, c: Character, key: string, rng: Rng, enemies: readonly Enemy[] = [], fixed?: number, advantage: Advantage = 0): CheckRoll & { success: boolean } {
  // Worse (a condition) or better: the game's advantage rule, as for attacks.
  const d = advantage === 0 ? { roll: d20(rng), flat: 0 } : rollD20(game, rng, advantage);
  const roll = Math.max(d.roll, lowestRoll(game, c, key));
  const bonus = checkBonus(game, c, key) + (d.flat ?? 0);
  const target = fixed ?? checkTarget(game, key, enemies);
  return { roll, bonus, target, success: roll + bonus >= target };
}
