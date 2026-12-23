// Content that is written but that no player will ever meet or get.

import { idsOf, list, num, obj, rowsOf, type Obj } from "../data";
import { warning } from "../report";
import type { Problem } from "../types";
import { rewardsOf } from "./utils";

/** Rows of `table` whose id is in none of `used`. */
const left = (game: Obj, table: string, used: unknown[], message: string): Problem[] => {
  const seen = new Set(used);
  return idsOf(game[table]).filter((id) => !seen.has(id)).map((id) => warning(`${table}.${id}`, message));
};

export function unused(game: Obj): Problem[] {
  const rooms = rowsOf(game.rooms).map(([, r]) => r);
  const enemies = [
    ...rowsOf(game.areas).flatMap(([, a]) => list(a.groups).flatMap((g) => list(obj(g).enemies))),
    ...rowsOf(game.enemies).flatMap(([, e]) => list(obj(e.summons).enemies)),
    ...rooms.map((r) => r.boss),
  ];
  const items = [
    ...((num(game.starterPotions) ?? 0) > 0 ? [game.potionItem] : []),
    ...idsOf(game.shopItems),
    ...rowsOf(game.features).flatMap(([, f]) => rewardsOf(f).map((r) => r.item)),
  ];
  const weapons = [...Object.values(obj(game.starterWeapons)), ...Object.values(obj(game.legendaryWeapons)), ...idsOf(game.shopWeapons)];
  const scenarios = rooms.map((r) => r.scenario);
  const areas = rowsOf(game.scenarios).filter(([id]) => scenarios.includes(id)).map(([, s]) => s.area);
  return [
    ...left(game, "enemies", enemies, "Nobody can meet it. Add it to a group of an area, to a boss room or to a \"summons\" list."),
    ...left(game, "items", items, "Nobody can get it. Sell it in \"shopItems\" or put it in a room feature's loot."),
    ...left(game, "weapons", weapons, "Nobody can get it. Sell it in \"shopWeapons\", or make it a starter or legendary weapon."),
    ...left(game, "features", rooms.map((r) => r.feature), "No room has it. Add feature: \"<its id>\" to a room."),
    ...left(game, "scenarios", scenarios, "It has no rooms. Put a room in it, or remove it."),
    ...left(game, "areas", areas, "It has no rooms. Give it a scenario with rooms, or remove it."),
  ];
}
