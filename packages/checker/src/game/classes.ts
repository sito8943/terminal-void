import { idsOf, isObj, list, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { blocksOf, savesOf } from "./utils";

/** Each class can fight from the start; what classes and races say about checks is right. */
export function classes(game: Obj): Problem[] {
  const spells = rowsOf(game.spells).map(([, s]) => s);
  const perClass = idsOf(game.classes).flatMap((key) => {
    const out: Problem[] = [];
    if (obj(game.starterWeapons)[key] === undefined) {
      out.push(error(`starterWeapons.${key}`, `The class "${key}" has no starter weapon. Add "${key}: <weapon id>" to "starterWeapons".`));
    }
    const saves = list(obj(game.classes)[key] === undefined ? [] : obj(obj(game.classes)[key]).saves);
    saves.forEach((save, i) => {
      const name = str(save) ?? "";
      if (!savesOf(game).includes(name)) out.push(error(`classes.${key}.saves[${i}]`, `There is no save "${name}". ${suggestion(name, savesOf(game))}`));
    });
    // Level-1 spells cast as the action of a turn: a class with none fights with its weapon (a paladin, a ranger), and its spells only help it.
    const first = spells.filter((s) => obj(s.classes)[key] === 1 && !s.reaction && !s.bonusAction && s.afterHit === undefined);
    if (first.length > 0 && !first.some((s) => blocksOf(s).some((b) => b.do === "damage"))) {
      out.push(warning(`classes.${key}`, `"${key}" casts spells at level 1, but none does damage. Give it one with a "damage" effect, like a cantrip.`));
    }
    return out;
  });
  return [...perClass, ...proficiencies(game), ...oldExperts(game)];
}

const LEVELS = ["proficient", "expert"];

/** What classes and races say about checks: existing ones, and proficient or expert. */
function proficiencies(game: Obj): Problem[] {
  const ids = idsOf(game.checks);
  return (["classes", "races"] as const).flatMap((table) =>
    rowsOf(game[table]).flatMap(([k, row]) => {
      if (row.checks === undefined) return [];
      const where = `${table}.${k}.checks`;
      if (!isObj(row.checks)) return [error(where, `This has to be a table of levels by check, like { "${ids[0] ?? "sneak"}": "expert" }.`)];
      return Object.entries(row.checks).flatMap(([id, level]) => [
        ...(ids.includes(id) ? [] : [error(`${where}.${id}`, `There is no check "${id}". ${suggestion(id, ids)}`)]),
        ...(LEVELS.includes(str(level) ?? "") ? [] : [error(`${where}.${id}`, `A level is "proficient" or "expert". It is ${JSON.stringify(level)}.`)]),
      ]);
    }),
  );
}

/** A check's own `expert` still works, but it belongs on the class now. */
const oldExperts = (game: Obj): Problem[] =>
  rowsOf(game.checks).flatMap(([id, check]) =>
    check.expert === undefined ? [] : [warning(`checks.${id}.expert`, `Old way: put "checks": { "${id}": "expert" } on the class ${String(check.expert)} instead.`)],
  );
