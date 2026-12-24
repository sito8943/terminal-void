// Each item is of a type the engine knows, and is used where that type fits.

import { idsOf, obj, rowsOf, str, type Obj } from "../data";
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
  return [
    ...types,
    ...wrong([{ where: "potionItem", id: game.potionItem }], "potion"),
    ...wrong(Object.entries(obj(game.starterWeapons)).map(([cls, id]) => ({ where: `starterWeapons.${cls}`, id })), "weapon"),
    ...wrong(idsOf(game.sellValues).map((id) => ({ where: `sellValues.${id}`, id })), "weapon"),
  ];
}
