// The named attacks of enemies: a wolf's Bite, a goblin's Scimitar or Shortbow.

import { isObj, num, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import { CONDITIONS } from "./constants";
import { savesOf } from "./utils";
import type { Problem } from "../types";

/** Each attack of each enemy: its `attack`, then those in its `or`, with where they are. */
export const attacksOf = (game: Obj): { where: string; attack: Obj }[] =>
  rowsOf(game.enemies).flatMap(([k, e]) => {
    const attack = obj(e.attack);
    const or = Array.isArray(attack.or) ? attack.or : [];
    return [{ where: `enemies.${k}.attack`, attack }, ...or.map((one: unknown, i) => ({ where: `enemies.${k}.attack.or[${i}]`, attack: obj(one) }))];
  });

/** The names of the attacks, each once: keys of `content.attacks` in the texts. */
export const attackNames = (game: Obj): string[] => [...new Set(attacksOf(game).flatMap(({ attack }) => str(attack.name) ?? []))];

/** What a hit may leave: a condition the engine knows, a save of the game, and a whole DC. */
function conditionHit(game: Obj, where: string, value: unknown): Problem[] {
  const hit = obj(value);
  const name = str(hit.condition) ?? "";
  const save = str(hit.save) ?? "";
  return [
    ...(CONDITIONS.includes(name) ? [] : [error(`${where}.condition`, `There is no condition "${name}". ${suggestion(name, CONDITIONS)}`)]),
    ...(savesOf(game).includes(save) ? [] : [error(`${where}.save`, `There is no save "${save}". ${suggestion(save, savesOf(game))}`)]),
    ...(Number.isInteger(hit.dc) && Number(hit.dc) > 0 ? [] : [error(`${where}.dc`, `This is what the save has to reach: a whole number, like 11. It is ${JSON.stringify(hit.dc)}.`)]),
  ];
}

export function attacks(game: Obj): Problem[] {
  const out: Problem[] = [];
  for (const [k, e] of rowsOf(game.enemies)) {
    const attack = obj(e.attack);
    if (attack.or !== undefined && !Array.isArray(attack.or)) out.push(error(`enemies.${k}.attack.or`, `This has to be a list of other attacks, like [{ "name": "shortbow", "damage": "1d6+2" }].`));
    else if (Array.isArray(attack.or) && attack.or.length > 0 && str(attack.name) === undefined) {
      out.push(warning(`enemies.${k}.attack.name`, `It has other attacks, but this one has no name, so the log can't say which one it used. Add "name" (a key of "attacks" in the texts).`));
    }
  }
  for (const { where, attack } of attacksOf(game)) {
    const extra = where.includes(".or[");
    if (extra && !isObj(attack)) continue;
    if (attack.name !== undefined && !/^[a-z0-9_]+$/.test(str(attack.name) ?? "")) out.push(error(`${where}.name`, `This is the key of its name in the texts: lowercase letters, digits and "_", like "bite". It is ${JSON.stringify(attack.name)}.`));
    if (extra && attack.name === undefined) out.push(error(`${where}.name`, `Every other attack needs a name, so the log can say which one it used. Add "name", like "shortbow".`));
    if (attack.ranged !== undefined && typeof attack.ranged !== "boolean") out.push(error(`${where}.ranged`, `This is true for an attack from afar (a shortbow), or left out. It is ${JSON.stringify(attack.ranged)}.`));
    if (attack.onHit !== undefined) out.push(...conditionHit(game, `${where}.onHit`, attack.onHit));
    if (extra && attack.bonus !== undefined && num(attack.bonus) === undefined) out.push(error(`${where}.bonus`, `This has to be a number (the attack's "bonus", if missing). It is ${JSON.stringify(attack.bonus)}.`));
  }
  return out;
}
