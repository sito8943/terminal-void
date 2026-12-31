// NPCs: the shape of a row. The ids they name (room, race, gender, class, items) are checked with the other references.

import { idsOf, list, rowsOf, str, type Obj } from "../data";
import { error, warning } from "../report";
import type { Problem } from "../types";

export function npcs(game: Obj): Problem[] {
  const priced = new Set(idsOf(game.shopItems));
  const items = new Set(idsOf(game.items));
  const rows = rowsOf(game.npcs).flatMap(([id, npc]) => {
    const where = `npcs.${id}`;
    const gives =
      npc.gives === undefined || Array.isArray(npc.gives)
        ? []
        : [error(`${where}.gives`, `This is a list of rewards, like the "rewards" of a room feature.`)];
    const kinds = (["race", "gender", "class"] as const).flatMap((key) => (npc[key] === undefined || str(npc[key]) !== undefined ? [] : [error(`${where}.${key}`, `This is the id of a ${key}, as text.`)]));
    const shop = shopProblems(npc, where, priced, items);
    const quests =
      npc.quests === undefined || (Array.isArray(npc.quests) && npc.quests.every((q) => str(q) !== undefined)) ? [] : [error(`${where}.quests`, "This is a list of quest ids, the ones it gives.")];
    return [...gives, ...kinds, ...shop, ...quests];
  });
  return [...rows, ...unsold(game)];
}

/** `shop` is a list of ids of items that have a price in `shopItems` (an id that is no item is reported with the other references). */
function shopProblems(npc: Obj, where: string, priced: Set<string>, items: Set<string>): Problem[] {
  if (npc.shop === undefined) return [];
  if (!Array.isArray(npc.shop) || npc.shop.some((id) => str(id) === undefined)) return [error(`${where}.shop`, "This is a list of item ids, the ones it sells.")];
  return npc.shop.flatMap((id, i) => (priced.has(id) || !items.has(id) ? [] : [error(`${where}.shop[${i}]`, `"${id}" has no price in "shopItems": the shop sells at the game's prices. Add it there.`)]));
}

/** With NPC shops, what is in `shopItems` but sold by none of them can never be bought. */
function unsold(game: Obj): Problem[] {
  const shops = rowsOf(game.npcs).filter(([, n]) => n.shop !== undefined);
  if (shops.length === 0) return [];
  const sold = new Set(shops.flatMap(([, n]) => list(n.shop)));
  return idsOf(game.shopItems).filter((id) => !sold.has(id)).map((id) => warning(`shopItems.${id}`, "No NPC sells it, and the shop is only where NPCs sell: it can never be bought. Add it to the \"shop\" of an NPC."));
}
