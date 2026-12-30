// Conditions (Poisoned, Prone…): what each one does, and every place that names one.

import { idsOf, isObj, list, num, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion } from "../report";
import type { Problem } from "../types";
import { savesOf } from "./utils";

/** The ones a game without a `conditions` table has (the engine's BUILT_IN_CONDITIONS). */
const BUILT_IN = ["prone", "paralyzed", "asleep"];
const EDGES = ["advantage", "disadvantage"];
const SWITCHES = ["skipsTurn", "noReactions", "cantAttack", "cantFlee", "meleeCrits"];
const ENDS = ["ownTurn", "save", "damage", "attacked"];
const DND_SAVES = ["str", "dex", "con", "int", "wis", "cha"];
const PIECES = ["attacksAgainst", "ownAttacks", "checks", "saves", "damageBonus", "attackStat", "spellAttacks", "spellDc", "resists", "hurts", "ends", ...SWITCHES];

/** The ids of the game's conditions. */
export const conditionsIn = (game: Obj): string[] => (game.conditions === undefined ? BUILT_IN : idsOf(game.conditions));

/** A condition a place names has to be one of the game's. */
export function namedCondition(game: Obj, where: string, value: unknown): Problem[] {
  const id = str(value) ?? "";
  const known = conditionsIn(game);
  return known.includes(id) ? [] : [error(where, `There is no condition "${String(value)}". ${suggestion(id, known)}`)];
}

/** A list of conditions (what something never gets). */
export const namedConditions = (game: Obj, where: string, value: unknown): Problem[] =>
  Array.isArray(value) ? value.flatMap((one, i) => namedCondition(game, `${where}[${i}]`, one)) : [error(where, `A list of conditions, like ["prone"]. Use: ${conditionsIn(game).join(", ")}.`)];

const edge = (where: string, value: unknown): Problem[] =>
  EDGES.includes(str(value) ?? "") ? [] : [error(where, `This is "advantage" or "disadvantage". It is ${JSON.stringify(value)}.`)];

/** Its pieces, each as the engine reads it. */
function piece(game: Obj, where: string, name: string, value: unknown): Problem[] {
  switch (name) {
    case "attacksAgainst":
      if (!isObj(value)) return edge(where, value);
      return Object.entries(value).flatMap(([range, one]) =>
        range === "melee" || range === "ranged" ? edge(`${where}.${range}`, one) : [error(`${where}.${range}`, `Only "melee" and "ranged" go here.`)],
      );
    case "ownAttacks":
    case "spellAttacks":
      return edge(where, value);
    case "attackStat":
      // Which stats there are, the references say.
      return str(value) === undefined ? [error(where, `The stat whose modifier goes on its weapon attack rolls: an id like "cha".`)] : [];
    case "spellDc":
      return Number.isInteger(value) ? [] : [error(where, `What it adds to the DC of its spells: a whole number. It is ${JSON.stringify(value)}.`)];
    case "checks":
      return value === "disadvantage" ? [] : [error(where, `This is "disadvantage": its checks roll worse.`)];
    case "saves": {
      // Without a stats table, D&D's six are fine too: a save the game doesn't have does nothing.
      const known = idsOf(game.stats).length > 0 ? savesOf(game) : [...new Set([...savesOf(game), ...DND_SAVES])];
      return Object.entries(obj(value)).flatMap(([save, how]) => [
        ...(known.includes(save) ? [] : [error(`${where}.${save}`, `There is no save "${save}". ${suggestion(save, known)}`)]),
        ...(how === "disadvantage" || how === "fail" ? [] : [error(`${where}.${save}`, `This is "disadvantage" or "fail". It is ${JSON.stringify(how)}.`)]),
      ]);
    }
    case "damageBonus":
      return Number.isInteger(value) && value !== 0 ? [] : [error(where, `What it adds to the damage of its attacks: a whole number, not 0. It is ${JSON.stringify(value)}.`)];
    case "resists":
      // Its shape is checked with every other defense; its damage types with the references.
      return [];
    case "hurts": {
      // Its dice are checked with every other dice; its damage type with the references.
      const hurts = obj(value);
      return hurts.dice === undefined ? [error(`${where}.dice`, `The damage each turn: dice like "1d4".`)] : [];
    }
    case "ends":
      return list(value).flatMap((end, i) => {
        if (ENDS.includes(str(end) ?? "")) return [];
        const turns = num(obj(end).turns);
        return turns !== undefined && Number.isInteger(turns) && turns > 0 ? [] : [error(`${where}[${i}]`, `How it ends: "ownTurn", "save", "damage", "attacked" or { "turns": 2 }. It is ${JSON.stringify(end)}.`)];
      });
    default:
      if (SWITCHES.includes(name)) return typeof value === "boolean" ? [] : [error(where, `This is true or false. It is ${JSON.stringify(value)}.`)];
      return [error(where, `A condition can't do "${name}". ${suggestion(name, PIECES)}`)];
  }
}

export function conditions(game: Obj): Problem[] {
  const own = rowsOf(game.conditions).flatMap(([k, row]) =>
    Object.entries(row).filter(([name]) => name !== "id").flatMap(([name, value]) => piece(game, `conditions.${k}.${name}`, name, value)),
  );
  const shape = game.conditions !== undefined && !isObj(game.conditions) ? [error("conditions", "The conditions are an object: { \"poisoned\": { … } }.")] : [];
  const hurtTypes = rowsOf(game.conditions).flatMap(([k, row]) => {
    const type = obj(row.hurts).damageType;
    if (type === undefined) return [];
    const types = idsOf(game.damageTypes);
    return types.includes(str(type) ?? "") ? [] : [error(`conditions.${k}.hurts.damageType`, `There is no damage type "${String(type)}". ${suggestion(str(type) ?? "", types)}`)];
  });
  const immunities = (["enemies", "races"] as const).flatMap((table) =>
    rowsOf(game[table]).flatMap(([k, row]) => (row.conditionImmunities === undefined ? [] : namedConditions(game, `${table}.${k}.conditionImmunities`, row.conditionImmunities))),
  );
  return [...shape, ...own, ...hurtTypes, ...immunities];
}
