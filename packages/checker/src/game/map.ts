import { list, num, obj, rowsOf, str, type Obj } from "../data";
import { error } from "../report";
import type { Problem } from "../types";
import { maxLevelOf } from "./utils";

/** Exits go both ways and lead somewhere else. */
function exits(rooms: Obj): Problem[] {
  return rowsOf(rooms).flatMap(([key, room]) =>
    list(room.exits).flatMap((to) => {
      const where = `rooms.${key}.exits`;
      if (to === key) return [error(where, `The room leads to itself. Remove "${key}" from its exits.`)];
      const other = str(to) === undefined ? undefined : rooms[to as string];
      if (other === undefined || list(obj(other).exits).includes(key)) return [];
      return [error(where, `The way to "${String(to)}" has no way back. Add "${key}" to rooms.${String(to)}.exits.`)];
    }),
  );
}

/** Every room can be walked to from the start. */
function unreachable(game: Obj, rooms: Obj): Problem[] {
  const start = str(game.startRoom);
  if (start === undefined || rooms[start] === undefined) return [];
  const seen = new Set([start]);
  // A set visits what is added while it is walked.
  for (const room of seen) {
    for (const to of list(obj(rooms[room]).exits)) if (typeof to === "string" && rooms[to] !== undefined) seen.add(to);
  }
  return rowsOf(rooms)
    .filter(([key]) => !seen.has(key))
    .map(([key]) => error(`rooms.${key}`, `No way leads here from "${start}". Add an exit to it from a room the hero can reach.`));
}

/** At every level of the hero somebody can show up in each area. */
function empty(game: Obj): Problem[] {
  const maxLevel = maxLevelOf(game);
  if (maxLevel === undefined || maxLevel > 1000) return [];
  const levels = Array.from({ length: maxLevel }, (_, i) => i + 1);
  return rowsOf(game.areas).flatMap(([key, area]) => {
    const groups = list(area.groups).map(obj).filter((g) => list(g.enemies).length > 0);
    const alone = levels.filter((level) => !groups.some((g) => level >= (num(g.minLevel) ?? 1) && level <= (num(g.maxLevel) ?? maxLevel)));
    if (alone.length === 0) return [];
    return [error(`areas.${key}.groups`, `Nobody can show up for a hero of level ${alone.join(", ")}. Add a group for it, or widen "minLevel" and "maxLevel".`)];
  });
}

/** An enemy waiting in a room ends the story, so it is marked as a boss. */
function bosses(game: Obj): Problem[] {
  return rowsOf(game.rooms).flatMap(([key, room]) => {
    const enemy = str(room.boss) === undefined ? undefined : obj(game.enemies)[room.boss as string];
    if (enemy === undefined || obj(enemy).boss === true) return [];
    return [error(`rooms.${key}.boss`, `"${String(room.boss)}" is not a boss. Add boss: true to enemies.${String(room.boss)}.`)];
  });
}

export function map(game: Obj): Problem[] {
  const rooms = obj(game.rooms);
  return [...exits(rooms), ...unreachable(game, rooms), ...empty(game), ...bosses(game)];
}
