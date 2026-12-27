// Each item is of a type the engine knows, and is used where that type fits.

import { idsOf, isObj, num, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion } from "../report";
import type { Problem } from "../types";
import { ITEM_TYPES } from "./constants";
import type { Reference } from "./types";

export function items(game: Obj): Problem[] {
  const types = rowsOf(game.items).flatMap(([id, { type }]) =>
    ITEM_TYPES.includes(str(type) ?? "") ? [] : [error(`items.${id}.type`, `This has to say what the item is. ${suggestion(str(type) ?? "", ITEM_TYPES)}`)],
  );
  /** Items that don't exist are told by the references. */
  const wrong = (places: Reference[], wanted: string) =>
    places.flatMap(({ where, id }) => {
      const type = str(obj(obj(game.items)[str(id) ?? ""]).type);
      return type === undefined || type === wanted ? [] : [error(where, `This needs a ${wanted}, and "${String(id)}" is a ${type}.`)];
    });
  // What new heroes carry: the potions for everyone (a count needs its potion), and each class's and race's own.
  const forAll =
    game.potionItem === undefined && (num(game.starterPotions) ?? 0) > 0
      ? [error("starterPotions", `Every new hero carries ${String(game.starterPotions)} potions, but "potionItem" doesn't say which. Name it, or make it 0: classes and races can have their own "startingItems".`)]
      : [];
  const counts = (["classes", "races"] as const).flatMap((table) =>
    rowsOf(game[table]).flatMap(([k, row]) => {
      if (row.startingItems === undefined) return [];
      if (!isObj(row.startingItems)) return [error(`${table}.${k}.startingItems`, `What its new heroes carry: a table of item ids and how many, like { "potion": 2 }.`)];
      return Object.entries(row.startingItems)
        .filter(([, count]) => !Number.isInteger(count) || (count as number) < 1)
        .map(([id, count]) => error(`${table}.${k}.startingItems.${id}`, `How many new heroes carry: a whole number, 1 or more. It is ${JSON.stringify(count)}.`));
    }),
  );
  return [
    ...types,
    ...forAll,
    ...counts,
    ...wrong([{ where: "potionItem", id: game.potionItem }], "potion"),
    ...wrong(Object.entries(obj(game.starterWeapons)).map(([cls, id]) => ({ where: `starterWeapons.${cls}`, id })), "weapon"),
    ...wrong(idsOf(game.sellValues).map((id) => ({ where: `sellValues.${id}`, id })), "weapon"),
  ];
}
