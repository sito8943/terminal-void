import { obj, rowsOf, type Obj } from "../data";
import { error, warning } from "../report";
import type { Problem } from "../types";
import { REQUIRED_CHECKS } from "./constants";
import { bossesOf } from "./utils";

/** Each class can fight from the start, and the checks the rules ask for exist. */
export function classes(game: Obj): Problem[] {
  const boss = bossesOf(game).length > 0;
  const spells = rowsOf(game.spells).map(([, s]) => s);
  const perClass = rowsOf(game.classes).flatMap(([key, cls]) => {
    const out: Problem[] = [];
    if (obj(game.starterWeapons)[key] === undefined) {
      out.push(error(`starterWeapons.${key}`, `The class "${key}" has no starter weapon. Add "${key}: <weapon id>" to "starterWeapons".`));
    }
    if (boss && obj(game.legendaryWeapons)[key] === undefined) {
      out.push(warning(`legendaryWeapons.${key}`, `The class "${key}" wins no weapon from a boss. Add one to "legendaryWeapons".`));
    }
    if (cls.caster && !spells.some((s) => s.class === key && s.level === 1 && s.power !== undefined && !s.reaction)) {
      out.push(warning(`classes.${key}`, `The caster "${key}" has no damage spell at level 1. Give it one with "power", like a cantrip.`));
    }
    return out;
  });
  const checks = REQUIRED_CHECKS.filter((id) => obj(game.checks)[id] === undefined).map((id) =>
    error(`checks.${id}`, `The rules need a check called "${id}". Add "${id}: { expert: <class id>, target: <number> }" to "checks".`),
  );
  return [...perClass, ...checks];
}
