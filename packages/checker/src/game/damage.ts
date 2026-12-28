// Damage types, enemy types and the numbers that go with them.

import { idsOf, isObj, num, obj, rowsOf, type Obj } from "../data";
import { error, warning } from "../report";
import type { Problem } from "../types";

export function damage(game: Obj): Problem[] {
  const out: Problem[] = [];
  const typed = idsOf(game.damageTypes).length > 0;
  for (const [key, s] of rowsOf(game.spells)) {
    if ("fire" in s) out.push(error(`spells.${key}.fire`, `"fire" is gone from spells. Give the spell "damageType": "fire" and add "stoppedBy": ["fire"] to the enemies that stop regenerating.`));
    // The engine takes a spell with no type as plain damage, so this is a warning: it works, but nothing can ever resist it.
    if (typed && s.power !== undefined && s.damageType === undefined) {
      out.push(warning(`spells.${key}.damageType`, `A damage spell without a damage type: nothing is weak to it or resists it. Add "damageType" (an id of "damageTypes").`));
    }
  }
  for (const [key, e] of rowsOf(game.enemies)) {
    if (e.stoppedBy !== undefined && e.regenerates === undefined) {
      out.push(warning(`enemies.${key}.stoppedBy`, `It never regenerates, so there is nothing to stop. Add "regenerates", or remove "stoppedBy".`));
    }
  }
  for (const [key, t] of rowsOf(game.enemyTypes)) {
    if (t.healing !== undefined && num(t.healing) === undefined) out.push(error(`enemyTypes.${key}.healing`, `This has to be a number: 0.5 is half the healing, -1 makes healing hurt. It is ${String(t.healing)}.`));
  }
  // Weak and resists: a list (the rule's numbers) or a table of percents by type; immune and absorbs, lists.
  for (const table of ["races", "enemies", "enemyTypes"] as const) {
    for (const [key, row] of rowsOf(game[table])) {
      for (const name of ["weak", "resists", "immune", "absorbs"] as const) {
        const value = row[name];
        const where = `${table}.${key}.${name}`;
        if (value === undefined || Array.isArray(value)) continue;
        if (name === "immune" || name === "absorbs" || !isObj(value)) {
          out.push(error(where, name === "immune" || name === "absorbs" ? `A list of damage type ids, like ["fire"].` : `A list of damage type ids, like ["fire"] (the rule's numbers), or how much by type in percent, like { "fire": 20 }.`));
          continue;
        }
        for (const [id, percent] of Object.entries(value)) {
          const isWhole = typeof percent === "number" && Number.isInteger(percent);
          if (name === "resists" && !(isWhole && percent >= 1 && percent <= 100)) out.push(error(`${where}.${id}`, `How much less of it, in percent: a whole number from 1 to 100 (20 is a fifth less; 100, none: or put it in "immune"). It is ${JSON.stringify(percent)}.`));
          if (name === "weak" && !(isWhole && percent >= 1)) out.push(error(`${where}.${id}`, `How much more of it, in percent: a whole number, 1 or more (50 is half again; 100, double). It is ${JSON.stringify(percent)}.`));
        }
      }
    }
  }
  if (game.rules !== undefined && obj(game.rules).damage !== undefined) {
    const rules = obj(obj(game.rules).damage);
    const weak = num(rules.weak);
    const resists = num(rules.resists);
    if (weak === undefined || weak < 1) out.push(error("rules.damage.weak", `This is how many times more damage the weak take, 1 or more (2 is double). It is ${String(rules.weak)}.`));
    if (resists === undefined || resists < 0 || resists > 1) out.push(error("rules.damage.resists", `This is the share of the damage the resistant take, from 0 to 1 (0.5 is half). It is ${String(rules.resists)}.`));
  }
  return out;
}
