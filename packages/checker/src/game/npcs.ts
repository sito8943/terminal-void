// NPCs: the shape of a row. The ids they name (room, race, gender, class, items) are checked with the other references.

import { rowsOf, str, type Obj } from "../data";
import { error } from "../report";
import type { Problem } from "../types";

export function npcs(game: Obj): Problem[] {
  return rowsOf(game.npcs).flatMap(([id, npc]) => {
    const where = `npcs.${id}`;
    const gives =
      npc.gives === undefined || Array.isArray(npc.gives)
        ? []
        : [error(`${where}.gives`, `This is a list of rewards, like the "rewards" of a room feature.`)];
    const kinds = (["race", "gender", "class"] as const).flatMap((key) => (npc[key] === undefined || str(npc[key]) !== undefined ? [] : [error(`${where}.${key}`, `This is the id of a ${key}, as text.`)]));
    return [...gives, ...kinds];
  });
}
