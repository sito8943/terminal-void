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

/** The places a group names: ids of scenarios and rooms. */
const placesOf = (group: Obj) => ({ scenarios: list(group.scenarios).filter((s): s is string => typeof s === "string"), rooms: list(group.rooms).filter((r): r is string => typeof r === "string") });
const isPlaced = (group: Obj) => placesOf(group).scenarios.length > 0 || placesOf(group).rooms.length > 0;
/** Whether a group shows up in a room of its area: it names no place, or the room or its scenario. */
const showsIn = (group: Obj, room: string, scenario: unknown) => !isPlaced(group) || placesOf(group).scenarios.includes(String(scenario)) || placesOf(group).rooms.includes(room);

/** At every level of the hero somebody can show up in each area; where groups name places, a room nobody comes to at some levels is said too. */
function empty(game: Obj): Problem[] {
  const maxLevel = maxLevelOf(game);
  if (maxLevel === undefined || maxLevel > 1000) return [];
  const levels = Array.from({ length: maxLevel }, (_, i) => i + 1);
  const fits = (g: Obj, level: number) => level >= (num(g.minLevel) ?? 1) && level <= (num(g.maxLevel) ?? maxLevel);
  return rowsOf(game.areas).flatMap(([key, area]) => {
    const groups = list(area.groups).map(obj).filter((g) => list(g.enemies).length > 0);
    const alone = levels.filter((level) => !groups.some((g) => fits(g, level)));
    if (alone.length > 0) return [error(`areas.${key}.groups`, `Nobody can show up for a hero of level ${alone.join(", ")}. Add a group for it, or widen "minLevel" and "maxLevel".`)];
    if (!groups.some(isPlaced)) return [];
    const scenarios = new Set(rowsOf(game.scenarios).filter(([, s]) => s.area === key).map(([k]) => k));
    return rowsOf(game.rooms)
      .filter(([, room]) => scenarios.has(String(room.scenario)))
      .flatMap(([room, { scenario }]) => {
        const calm = levels.filter((level) => !groups.some((g) => fits(g, level) && showsIn(g, room, scenario)));
        return calm.length === 0 ? [] : [warning(`areas.${key}.groups`, `In "${room}", nobody shows up for a hero of level ${calm.join(", ")}: walking there is always calm. Add a group for it, or name that room or its scenario in one.`)];
      });
  });
}

const scenarioOf = (game: Obj, room: string) => obj(obj(game.rooms)[room]).scenario;
const areaOf = (game: Obj, scenario: unknown) => obj(obj(game.scenarios)[String(scenario)]).area;

/** The scenarios and rooms a group names are of its area. */
function groupPlaces(game: Obj): Problem[] {
  return rowsOf(game.areas).flatMap(([key, area]) =>
    list(area.groups).flatMap((g, i) => {
      const { scenarios, rooms } = placesOf(obj(g));
      const where = `areas.${key}.groups[${i}]`;
      return [
        ...scenarios.filter((s) => obj(game.scenarios)[s] !== undefined && areaOf(game, s) !== key).map((s) => error(`${where}.scenarios`, `"${s}" is not a scenario of this area, so the group never shows up there. Remove it, or name one of this area's.`)),
        ...rooms.filter((r) => obj(game.rooms)[r] !== undefined && areaOf(game, scenarioOf(game, r)) !== key).map((r) => error(`${where}.rooms`, `"${r}" is not a room of this area, so the group never shows up there. Remove it, or name one of this area's.`)),
      ];
    }),
  );
}

/**
 * An enemy waiting in a room is marked as a boss, and it waits in that room only (beaten once, it is gone from all). The last boss
 * (`final`) is a boss too, and there is one: the story has one ending.
 */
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

/** The last boss waits in a room like any boss, and only one ends the story. */
function finalBoss(game: Obj): Problem[] {
  const finals = rowsOf(game.enemies).filter(([, e]) => e.final === true);
  const waiting = new Set(rowsOf(game.rooms).map(([, r]) => str(r.boss)));
  return [
    ...finals.filter(([, e]) => e.boss !== true).map(([k]) => error(`enemies.${k}.final`, `The last boss is a boss too. Add boss: true to enemies.${k}.`)),
    ...finals.filter(([k]) => !waiting.has(k)).map(([k]) => warning(`enemies.${k}.final`, `It waits in no room, so the story never ends. Give a room "boss": "${k}".`)),
    ...finals.slice(1).map(([k]) => error(`enemies.${k}.final`, `"${finals[0]?.[0]}" is the last boss already: the story has one ending. Remove final from one of them.`)),
  ];
}

/** The scenarios an enemy lists are in its areas, and every group of an area has a scenario that all of its enemies come to. */
function scenariosOfEnemies(game: Obj): Problem[] {
  const scenariosOf = (area: string) => rowsOf(game.scenarios).filter(([, s]) => s.area === area).map(([k]) => k);
  const only = (enemy: unknown) => list(obj(obj(game.enemies)[String(enemy)]).scenarios).filter((s): s is string => typeof s === "string");
  const comes = (enemy: unknown, scenario: string) => only(enemy).length === 0 || only(enemy).includes(scenario);
  const areas = rowsOf(game.areas).map(([k, a]) => ({ key: k, groups: list(a.groups).map((g) => list(obj(g).enemies)), rows: list(a.groups).map(obj) }));
  // The scenarios a group may come to: those it names and those of the rooms it names, or all of its area.
  const reachOf = (key: string, group: Obj | undefined) => {
    if (!group || !isPlaced(group)) return scenariosOf(key);
    const { scenarios, rooms } = placesOf(group);
    return [...new Set([...scenarios, ...rooms.map((r) => String(obj(obj(game.rooms)[r]).scenario))])].filter((s) => scenariosOf(key).includes(s));
  };
  const outside = rowsOf(game.enemies).flatMap(([k]) => {
    const own = new Set(areas.filter(({ groups }) => groups.some((g) => g.includes(k))).flatMap(({ key }) => scenariosOf(key)));
    return only(k)
      .filter((s) => obj(game.scenarios)[s] !== undefined && !own.has(s))
      .map((s) => warning(`enemies.${k}.scenarios`, `"${s}" is not in an area where it shows up, so it never comes there. Add it to a group of that scenario's area, or remove "${s}".`));
  });
  const never = areas.flatMap(({ key, groups, rows }) =>
    groups.flatMap((enemies, i) =>
      // An area with no scenario has its own warning; a place of another area, its error.
      enemies.length > 0 && reachOf(key, rows[i]).length > 0 && !reachOf(key, rows[i]).some((s) => enemies.every((e) => comes(e, s)))
        ? [warning(`areas.${key}.groups[${i}]`, `No scenario ${rows[i] && isPlaced(rows[i]) ? "it is placed in" : "of this area"} takes all of its enemies (their "scenarios"), so the group never shows up.`)]
        : [],
    ),
  );
  return [...outside, ...never];
}

/** `canCamp` is false for a room where the hero can't make camp, or left out. */
function camping(rooms: Obj): Problem[] {
  return rowsOf(rooms).flatMap(([key, room]) =>
    room.canCamp === undefined || typeof room.canCamp === "boolean" ? [] : [error(`rooms.${key}.canCamp`, `This is false for a room where the hero can't make camp, or left out. It is ${JSON.stringify(room.canCamp)}.`)],
  );
}

export function map(game: Obj): Problem[] {
  const rooms = obj(game.rooms);
  return [...exits(rooms), ...unreachable(game, rooms), ...empty(game), ...groupPlaces(game), ...camping(rooms), ...bosses(game), ...finalBoss(game), ...scenariosOfEnemies(game)];
}
