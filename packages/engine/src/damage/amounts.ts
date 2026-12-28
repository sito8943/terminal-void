// How much a `weak` or `resists` of a race or an enemy changes a damage type's damage: a list uses the game's rule, a table says it by type.

import type { GameData } from "../game-data";
import type { DefenseAmounts } from "./types";
import { DEFAULT_DAMAGE } from "./constants";

/** Where a damage type changes by an amount. */
export type AmountList = "weak" | "resists";

/** The damage type ids of a list or a table. */
export const typesIn = (amounts: DefenseAmounts | undefined): string[] => (amounts === undefined ? [] : Array.isArray(amounts) ? [...amounts] : Object.keys(amounts));

/** The percent the game's rule gives every type of a list: weak 2 → 100 (more), resists 0.5 → 50 (less). */
export function rulePercent(game: Pick<GameData, "rules">, list: AmountList): number {
  const { weak, resists } = game.rules.damage ?? DEFAULT_DAMAGE;
  return Math.round(list === "weak" ? (weak - 1) * 100 : (1 - resists) * 100);
}

/** The percent of one type in a list or a table; undefined when it isn't there. */
export function percentIn(game: Pick<GameData, "rules">, list: AmountList, amounts: DefenseAmounts | undefined, damageType: string): number | undefined {
  if (amounts === undefined) return undefined;
  if (Array.isArray(amounts)) return amounts.includes(damageType) ? rulePercent(game, list) : undefined;
  return (amounts as Readonly<Record<string, number>>)[damageType];
}

/** A subrace's on top of its race's: two lists stay one list; with a table, a table whose list types have the rule's percent. */
export function mergedAmounts(game: Pick<GameData, "rules">, list: AmountList, under: DefenseAmounts | undefined, over: DefenseAmounts | undefined): DefenseAmounts | undefined {
  if (under === undefined || over === undefined) return over ?? under;
  if (Array.isArray(under) && Array.isArray(over)) return [...new Set([...under, ...over])];
  const asTable = (amounts: DefenseAmounts) => Object.fromEntries(typesIn(amounts).map((id) => [id, percentIn(game, list, amounts, id) ?? 0]));
  return { ...asTable(under), ...asTable(over) };
}
