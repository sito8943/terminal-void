// Damage types, enemy types and the numbers that go with them.

import { idsOf, num, obj, rowsOf, type Obj } from "../data";
import { error, warning } from "../report";
import type { Problem } from "../types";
import { CONDITIONS } from "./constants";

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
    const immune = e.conditionImmunities;
    if (immune !== undefined && !(Array.isArray(immune) && immune.every((one) => CONDITIONS.includes(String(one))))) {
      out.push(error(`enemies.${key}.conditionImmunities`, `The conditions it never gets: a list of ${CONDITIONS.join(", ")}.`));
    }
  }
  for (const [key, t] of rowsOf(game.enemyTypes)) {
    if (t.healing !== undefined && num(t.healing) === undefined) out.push(error(`enemyTypes.${key}.healing`, `This has to be a number: 0.5 is half the healing, -1 makes healing hurt. It is ${String(t.healing)}.`));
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
