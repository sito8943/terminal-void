// Tables by level: long enough for the last level, and in order.

import { idsOf, list, num, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion } from "../report";
import type { Problem } from "../types";
import { EVENTS } from "./constants";
import { maxLevelOf } from "./utils";

const ascending = (values: (number | undefined)[], strictly = true): boolean =>
  values.every((v, i) => v !== undefined && (i === 0 || (strictly ? v > (values[i - 1] ?? v) : v >= (values[i - 1] ?? v))));

/** One value per level: the XP to be it, the MP at it. */
function perLevel(rules: Obj, maxLevel: number): Problem[] {
  return (["xpTable", "mpTable"] as const).flatMap((name) => {
    const values = list(rules[name]).map(num);
    const out: Problem[] = [];
    if (values.length < maxLevel) out.push(error(`rules.${name}`, `It has ${values.length} levels and maxLevel is ${maxLevel}. Add the missing ones.`));
    const rising = name === "xpTable";
    if (!ascending(values, rising)) out.push(error(`rules.${name}`, `The numbers must ${rising ? "go up" : "never go down"}, one level after another.`));
    return out;
  });
}

/** [from this level, value] pairs. */
function steps(where: string, table: unknown): Problem[] {
  const from = list(table).map((row) => num(list(row)[0]));
  if (from[0] !== 1) return [error(where, "It must start at level 1. Make the first pair [1, value].")];
  return ascending(from) ? [] : [error(where, "The levels of the pairs must go up: [1, …], [3, …], [5, …].")];
}

/** The levels at which the main stat goes up: whole, going up, from 2 to the last level. */
function increases(rules: Obj, maxLevel: number | undefined): Problem[] {
  if (rules.statIncreases === undefined) return [];
  const at = list(rules.statIncreases).map(num);
  const fits = at.every((level) => level !== undefined && Number.isInteger(level) && level >= 2 && level <= (maxLevel ?? Infinity));
  return Array.isArray(rules.statIncreases) && fits && ascending(at) ? [] : [error("rules.statIncreases", `These are the levels at which the main stat goes up by 2: whole numbers that go up, from 2 to ${maxLevel ?? "the last level"}, like [4, 8].`)];
}

/** The d20 of exploring: each event up to its number, the last one 20. */
function explore(rules: Obj): Problem[] {
  const rows = list(rules.exploreTable).map(list);
  const where = "rules.exploreTable";
  const out = rows.flatMap(([kind]) => {
    const name = str(kind) ?? "";
    return EVENTS.includes(name) ? [] : [error(where, `There is no event "${name}". ${suggestion(name, EVENTS)}`)];
  });
  const max = rows.map(([, v]) => num(v));
  if (!ascending(max)) out.push(error(where, "The numbers must go up, one event after another."));
  if ((max.at(-1) ?? 0) < 20) out.push(error(where, "The table stops before 20. Make the last number 20."));
  return out;
}

export function levels(game: Obj): Problem[] {
  const rules = obj(game.rules);
  const maxLevel = maxLevelOf(game);
  const top = maxLevel === undefined || !Number.isInteger(maxLevel) || maxLevel < 1;
  const cantrips = list(rules.cantripLevels).map(num);
  return [
    ...(top ? [error("rules.maxLevel", "It must be a whole number, 1 or more.")] : perLevel(rules, maxLevel)),
    // With stats, the main stat's modifier does its work.
    ...(idsOf(game.stats).length === 0 ? steps("rules.abilityBonus", rules.abilityBonus) : []),
    ...increases(rules, maxLevel),
    ...steps("rules.proficiency", rules.proficiency),
    ...rowsOf(game.classes).flatMap(([key, c]) => steps(`classes.${key}.armor`, c.armor)),
    ...(ascending(cantrips) ? [] : [error("rules.cantripLevels", "The levels must go up.")]),
    ...explore(rules),
  ];
}
