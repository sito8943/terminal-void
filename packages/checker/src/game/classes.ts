import { idsOf, list, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";
import { REQUIRED_CHECKS } from "./constants";
import { savesOf } from "./utils";

/** Each class can fight from the start, and the checks the rules ask for exist. */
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
    const own = spells.filter((s) => obj(s.classes)[key] !== undefined);
    if (own.length > 0 && !own.some((s) => obj(s.classes)[key] === 1 && s.power !== undefined && !s.reaction)) {
      out.push(warning(`classes.${key}`, `"${key}" has spells, but none that does damage at level 1. Give it one with "power", like a cantrip.`));
    }
    return out;
  });
  const checks = REQUIRED_CHECKS.filter((id) => obj(game.checks)[id] === undefined).map((id) =>
    error(`checks.${id}`, `The rules need a check called "${id}". Add "${id}: { expert: <class id>, target: <number> }" to "checks".`),
  );
  return [...perClass, ...checks];
}
