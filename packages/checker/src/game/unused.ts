// Content that is written but that no player will ever meet or get.

import { idsOf, list, num, obj, rowsOf, type Obj } from "../data";
import { warning } from "../report";
import type { Problem } from "../types";
import { blocksOf, dropsOf, effectsIn, formsOf, givesOf, learnersOf, mechanicsOf, rewardsOf } from "./utils";

/** Rows of `table` whose id is in none of `used`. */
const left = (game: Obj, table: string, used: unknown[], message: string): Problem[] => {
  const seen = new Set(used);
  return idsOf(game[table]).filter((id) => !seen.has(id)).map((id) => warning(`${table}.${id}`, message));
};

export function unused(game: Obj): Problem[] {
  const rooms = rowsOf(game.rooms).map(([, r]) => r);
  const enemies = [
    ...rowsOf(game.areas).flatMap(([, a]) => list(a.groups).flatMap((g) => list(obj(g).enemies))),
    ...effectsIn(game).flatMap(({ b }) => [...list(b.enemies), ...formsOf(b).map(([, id]) => id)]),
    ...rooms.map((r) => r.boss),
    ...rooms.flatMap((r) => list(obj(r.spar).enemies)),
  ];
  const items = [
    ...((num(game.starterPotions) ?? 0) > 0 ? [game.potionItem] : []),
    ...idsOf(game.shopItems),
    ...rowsOf(game.features).flatMap(([, f]) => rewardsOf(f).map((r) => r.item)),
    ...rowsOf(game.npcs).flatMap(([, n]) => givesOf(n).map((r) => r.item)),
    ...rowsOf(game.npcs).flatMap(([, n]) => list(n.shop)),
    ...rowsOf(game.quests).flatMap(([, q]) => rewardsOf(q).map((r) => r.item)),
    ...Object.values(obj(game.starterWeapons)),
    ...(["classes", "races"] as const).flatMap((table) => rowsOf(game[table]).flatMap(([, row]) => Object.keys(obj(row.startingItems)))),
    ...rowsOf(game.enemies).flatMap(([, e]) => dropsOf(e).filter((d) => d.chance !== 0).map((d) => d.item)),
  ];
  const scenarios = rooms.map((r) => r.scenario);
  const areas = rowsOf(game.scenarios).filter(([id]) => scenarios.includes(id)).map(([, s]) => s.area);
  // A skill that only holds the uses of others, and a spell a skill makes better, count as known.
  const known = new Set([
    ...rowsOf(game.enemies).flatMap(([, e]) => [...list(e.skills), ...mechanicsOf(e).map(([, m]) => m.use)]),
    ...rowsOf(game.skills).flatMap(([, s]) => [s.sharesUses, ...blocksOf(s).map((b) => obj(b.sendsBack).spends)]),
  ]);
  const cast = new Set([
    ...rowsOf(game.enemies).flatMap(([, e]) => [...list(e.spells), ...mechanicsOf(e).map(([, m]) => m.cast)]),
    ...rowsOf(game.skills).flatMap(([, s]) => blocksOf(s).map((b) => b.spell)),
  ]);
  return [
    ...left(game, "enemies", enemies, "Nobody can meet it. Add it to a group of an area, to a boss room, to the sparring of a room or to a skill or spell that calls others."),
    ...rowsOf(game.skills)
      .filter(([id, s]) => learnersOf(s).length === 0 && !known.has(id))
      .map(([id]) => warning(`skills.${id}`, "Nobody knows it: no class learns it and no enemy has it. Give it \"classes\" or add it to the \"skills\" or the \"mechanics\" of an enemy.")),
    ...rowsOf(game.spells)
      .filter(([id, s]) => learnersOf(s).length === 0 && !cast.has(id))
      .map(([id]) => warning(`spells.${id}`, "Nobody knows it: no class learns it and no enemy casts it. Give it \"classes\" or add it to the \"spells\" or the \"mechanics\" of an enemy.")),
    ...left(game, "items", items, "Nobody can get it. Sell it in \"shopItems\", add it to the \"drops\" of an enemy or put it in a room feature's loot."),
    ...left(game, "features", rooms.map((r) => r.feature), "No room has it. Add feature: \"<its id>\" to a room."),
    ...left(game, "scenarios", scenarios, "It has no rooms. Put a room in it, or remove it."),
    ...left(game, "areas", areas, "It has no rooms. Give it a scenario with rooms, or remove it."),
  ];
}
