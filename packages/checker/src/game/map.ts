import { list, num, obj, rowsOf, str, type Obj } from "../data";
import { error, warning } from "../report";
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

/** An enemy waiting in a room ends the story, so it is marked as a boss; and it waits in that room only (beaten once, it is gone from all). */
function bosses(game: Obj): Problem[] {
  const firstRoom = new Map<string, string>();
  return rowsOf(game.rooms).flatMap(([key, room]): Problem[] => {
    const boss = str(room.boss);
    if (boss === undefined) return [];
    const first = firstRoom.get(boss);
    if (first !== undefined) return [error(`rooms.${key}.boss`, `"${boss}" already waits in ${first}. A boss waits in one room only: for another fight, add a new enemy with the same numbers.`)];
    firstRoom.set(boss, key);
    const enemy = obj(game.enemies)[boss];
    if (enemy === undefined || obj(enemy).boss === true) return [];
    return [error(`rooms.${key}.boss`, `"${boss}" is not a boss. Add boss: true to enemies.${boss}.`)];
  });
}

/** The scenarios an enemy lists are in its areas, and every group of an area has a scenario that all of its enemies come to. */
function scenariosOfEnemies(game: Obj): Problem[] {
  const scenariosOf = (area: string) => rowsOf(game.scenarios).filter(([, s]) => s.area === area).map(([k]) => k);
  const only = (enemy: unknown) => list(obj(obj(game.enemies)[String(enemy)]).scenarios).filter((s): s is string => typeof s === "string");
  const comes = (enemy: unknown, scenario: string) => only(enemy).length === 0 || only(enemy).includes(scenario);
  const areas = rowsOf(game.areas).map(([k, a]) => ({ key: k, groups: list(a.groups).map((g) => list(obj(g).enemies)) }));
  const outside = rowsOf(game.enemies).flatMap(([k]) => {
    const own = new Set(areas.filter(({ groups }) => groups.some((g) => g.includes(k))).flatMap(({ key }) => scenariosOf(key)));
    return only(k)
      .filter((s) => obj(game.scenarios)[s] !== undefined && !own.has(s))
      .map((s) => warning(`enemies.${k}.scenarios`, `"${s}" is not in an area where it shows up, so it never comes there. Add it to a group of that scenario's area, or remove "${s}".`));
  });
  const never = areas.flatMap(({ key, groups }) =>
    groups.flatMap((enemies, i) =>
      // An area with no scenario has its own warning.
      enemies.length > 0 && scenariosOf(key).length > 0 && !scenariosOf(key).some((s) => enemies.every((e) => comes(e, s)))
        ? [warning(`areas.${key}.groups[${i}]`, `No scenario of this area takes all of its enemies (their "scenarios"), so the group never shows up.`)]
        : [],
    ),
  );
  return [...outside, ...never];
}

export function map(game: Obj): Problem[] {
  const rooms = obj(game.rooms);
  return [...exits(rooms), ...unreachable(game, rooms), ...empty(game), ...bosses(game), ...scenariosOfEnemies(game)];
}
