import { idsOf, isObj, obj } from "../data";
import { suggestion, warning } from "../report";
import type { Problem } from "../types";
import { BATTLE_MOVES } from "./constants";
import type { Subject } from "./types";

/** The battle menu's order by class: classes and moves that don't exist, and moves written twice. */
export function battleOrder({ game, look }: Subject): Problem[] {
  if (look.battleOrder === undefined) return [];
  if (!isObj(look.battleOrder)) return [warning("battleOrder", `It is not a table, so it is not used. Write { <class id>: ["spells", "attack"] }.`)];
  const classes = idsOf(game.classes);
  return Object.entries(obj(look.battleOrder)).flatMap(([id, moves]) => {
    const where = `battleOrder.${id}`;
    const unknownClass = classes.includes(id) ? [] : [warning(where, `The game has no such class, so it is never used. ${suggestion(id, classes)}`)];
    if (!Array.isArray(moves)) return [...unknownClass, warning(where, `It is not a list of moves. Write one, like ["spells", "attack"].`)];
    const wrong = moves.flatMap((move: unknown, i) => {
      const name = String(move);
      if (!BATTLE_MOVES.includes(name)) return [warning(`${where}[${i}]`, `No battle move is called "${name}", so it is skipped. ${suggestion(name, BATTLE_MOVES)}`)];
      return moves.indexOf(move) < i ? [warning(`${where}[${i}]`, `"${name}" is already in the list: only the first time counts. Remove this one.`)] : [];
    });
    return [...unknownClass, ...wrong];
  });
}
