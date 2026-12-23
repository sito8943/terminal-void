import { idsOf, obj, rowsOf, str } from "../data";
import { suggestion, warning } from "../report";
import type { Problem } from "../types";
import type { Subject } from "./types";

/** Enemies and areas without a picture, damage spells without an element, and entries nothing uses. */
export function pictures({ game, look }: Subject): Problem[] {
  const all = obj(look.pictures);
  const elements = obj(look.spellElements);
  const damaging = rowsOf(game.spells).filter(([, s]) => s.power !== undefined).map(([id]) => id);
  const without = [
    ...(["enemies", "areas"] as const).flatMap((table) =>
      idsOf(game[table])
        .filter((id) => str(obj(obj(all[table])[id]).src) === undefined)
        .map((id) => warning(`pictures.${table}.${id}`, "It has no picture: the screen shows none. Add one.")),
    ),
    ...damaging.filter((id) => elements[id] === undefined).map((id) => warning(`spellElements.${id}`, `A damage spell without an element: it sounds and looks like "force". Add "fire", "cold", "force" or "dark".`)),
  ];
  const unknown = [
    { where: "pictures.enemies", entries: obj(all.enemies), ids: idsOf(game.enemies) },
    { where: "pictures.areas", entries: obj(all.areas), ids: idsOf(game.areas) },
    { where: "spellElements", entries: elements, ids: idsOf(game.spells) },
  ].flatMap(({ where, entries, ids }) =>
    Object.keys(entries)
      .filter((id) => !ids.includes(id))
      .map((id) => warning(`${where}.${id}`, `The game has no such id, so it is never used. ${suggestion(id, ids)}`)),
  );
  return [...without, ...unknown];
}
