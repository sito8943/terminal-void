// The named attacks of enemies: a wolf's Bite, a goblin's Scimitar or Shortbow.

import { isObj, num, obj, rowsOf, str, type Obj } from "../data";
import { error, warning } from "../report";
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
    if (extra && attack.bonus !== undefined && num(attack.bonus) === undefined) out.push(error(`${where}.bonus`, `This has to be a number (the attack's "bonus", if missing). It is ${JSON.stringify(attack.bonus)}.`));
  }
  return out;
}
