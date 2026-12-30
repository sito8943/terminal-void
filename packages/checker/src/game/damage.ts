// Damage types, enemy types and the numbers that go with them.

import { idsOf, isObj, num, obj, rowsOf, str, type Obj } from "../data";
import { attacksOf, extraListsOf, extraPartsOf } from "./attacks";
import { error, warning } from "../report";
import type { Problem } from "../types";
import { momentOf } from "./effects";
import { blockTypesOf, effectsIn } from "./utils";

/** A damage type's group: another type, with no group itself (one level). Whether it is there at all, references say. */
function groups(game: Obj): Problem[] {
  const types = obj(game.damageTypes);
  return rowsOf(game.damageTypes).flatMap(([key, row]) => {
    if (row.of === undefined) return [];
    const where = `damageTypes.${key}.of`;
    if (row.of === key) return [error(where, "A damage type can't be in a group of itself.")];
    return obj(types[str(row.of) ?? ""]).of === undefined ? [] : [error(where, `${String(row.of)} is in a group already: a group has none above it.`)];
  });
}

/** What deals damage names a type, never a group: a group only sorts its types. */
function dealtGroups(game: Obj): Problem[] {
  const groupIds = new Set(rowsOf(game.damageTypes).flatMap(([, row]) => str(row.of) ?? []));
  const dealt = [
    ...rowsOf(game.items).map(([k, i]) => ({ where: `items.${k}.damageType`, id: i.damageType })),
    ...blockTypesOf(game),
    ...attacksOf(game).map(({ where, attack }) => ({ where: `${where}.damageType`, id: attack.damageType })),
    ...rowsOf(game.conditions).map(([k, c]) => ({ where: `conditions.${k}.hurts.damageType`, id: obj(c.hurts).damageType })),
    ...extraPartsOf(game).map(({ where, part }) => ({ where: `${where}.damageType`, id: part.damageType })),
  ];
  return dealt.flatMap(({ where, id }) => {
    const group = str(id);
    if (group === undefined || !groupIds.has(group)) return [];
    const types = rowsOf(game.damageTypes).flatMap(([type, row]) => (row.of === group ? [type] : []));
    return [error(where, `${group} is a group of damage types: it deals no damage itself. Choose one of its types: ${types.join(", ")}.`)];
  });
}

/** Damage of its own, not on top of a weapon's hit or miss, whose type it takes. */
const dealsOwn = (b: Obj): boolean => b.do === "damage" && momentOf(b) !== "hit" && momentOf(b) !== "miss";

/** Extra damage: a list of parts, each with its dice and its type; in an effect, only "damage" uses it. */
function extras(game: Obj): Problem[] {
  const shapes = extraListsOf(game).flatMap(({ where, parts }) => {
    const fine = Array.isArray(parts) && parts.every((part) => isObj(part) && part.damage !== undefined && typeof part.damageType === "string");
    return fine ? [] : [error(where, `A list of the damage that comes on top of a hit, each with its dice and its type: [{ "damage": "1d4", "damageType": "fire" }].`)];
  });
  const unused = effectsIn(game).flatMap(({ where, b }) =>
    b.extraDamage !== undefined && !dealsOwn(b) ? [warning(`${where}.extraDamage`, `Only "damage" effects with their own hits have extra damage: this extra damage never comes. Move it to one, or remove it.`)] : [],
  );
  const aimed = extraPartsOf(game).flatMap(({ where, part: { against } }) => {
    if (against === undefined) return [];
    if (!Array.isArray(against) || against.length === 0) return [error(`${where}.against`, `The types of enemy it comes against: a list of ids of "enemyTypes", like ["undead"]. Leave it out for all.`)];
    return where.startsWith("enemies.") ? [warning(`${where}.against`, `Enemies attack the hero, who has no enemy type: this damage never comes. Remove "against", or the part.`)] : [];
  });
  return [...shapes, ...unused, ...aimed];
}

export function damage(game: Obj): Problem[] {
  const out: Problem[] = [...groups(game), ...dealtGroups(game), ...extras(game)];
  const typed = idsOf(game.damageTypes).length > 0;
  for (const [key, s] of rowsOf(game.spells)) {
    if ("fire" in s) out.push(error(`spells.${key}.fire`, `"fire" is gone from spells. Give the spell "damageType": "fire" and add "stoppedBy": ["fire"] to the enemies that stop regenerating.`));
  }
  for (const { where, b } of effectsIn(game)) {
    // The engine takes damage with no type as plain damage, so this is a warning: it works, but nothing can ever resist it.
    if (typed && dealsOwn(b) && b.damageType === undefined) {
      out.push(warning(`${where}.damageType`, `Damage without a type: nothing is weak to it or resists it. Add "damageType" (an id of "damageTypes").`));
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
  for (const table of ["races", "enemies", "enemyTypes", "conditions"] as const) {
    // A condition only resists.
    const names = table === "conditions" ? (["resists"] as const) : (["weak", "resists", "immune", "absorbs"] as const);
    for (const [key, row] of rowsOf(game[table])) {
      for (const name of names) {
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
          if (name === "weak" && !(isWhole && percent >= 0)) out.push(error(`${where}.${id}`, `How much more of it, in percent: a whole number, 0 or more (50 is half again; 100, double; 0, plain damage, over what its group says). It is ${JSON.stringify(percent)}.`));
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
