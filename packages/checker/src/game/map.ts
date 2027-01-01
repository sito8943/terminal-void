import { MAX_GROUP, type Direction } from "@terminal-void/engine";
import { isObj, list, num, obj, rowsOf, str, type Obj } from "../data";
import { error, suggestion, warning } from "../report";
import type { Problem } from "../types";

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

const OPPOSITE: Readonly<Record<Direction, Direction>> = { forward: "back", back: "forward", left: "right", right: "left", up: "down", down: "up" };

/** `directions`: by exit, one of the ways, each used once. Warns when the way back doesn't go the opposite one. */
function directions(rooms: Obj): Problem[] {
  return rowsOf(rooms).flatMap(([key, room]) => {
    if (room.directions === undefined) return [];
    const where = `rooms.${key}.directions`;
    if (!isObj(room.directions)) return [error(where, `This is a table by exit, like { "library": "left" }. It is ${JSON.stringify(room.directions)}.`)];
    const ways = list(room.exits);
    const used = new Map<string, string>();
    return Object.entries(obj(room.directions)).flatMap(([to, way]) => {
      const at = `${where}.${to}`;
      if (!ways.includes(to)) return [error(at, `"${to}" is not an exit of this room. Add it to rooms.${key}.exits, or remove this direction.`)];
      const direction = str(way);
      if (direction === undefined || !Object.hasOwn(OPPOSITE, direction)) {
        return [error(at, `There is no direction "${String(way)}". ${suggestion(String(way), Object.keys(OPPOSITE))}`)];
      }
      const taken = used.get(direction);
      if (taken !== undefined) return [error(at, `"${taken}" already goes ${direction}. Only one exit goes each way.`)];
      used.set(direction, to);
      const back = str(obj(obj(obj(rooms)[to]).directions)[key]);
      const opposite = OPPOSITE[direction as Direction];
      if (back === undefined || !Object.hasOwn(OPPOSITE, back) || back === opposite) return [];
      return [warning(at, `This goes ${direction}, but the way back from "${to}" goes ${back}. Its opposite is ${opposite}.`)];
    });
  });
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

const scenarioOf = (game: Obj, room: string) => obj(obj(game.rooms)[room]).scenario;
const areaOf = (game: Obj, scenario: unknown) => obj(obj(game.scenarios)[String(scenario)]).area;

/** The scenarios and rooms a group names are of its area, and it has no more enemies than a battle takes. */
function groupPlaces(game: Obj): Problem[] {
  return rowsOf(game.areas).flatMap(([key, area]) =>
    list(area.groups).flatMap((g, i) => {
      const { scenarios, rooms } = placesOf(obj(g));
      const where = `areas.${key}.groups[${i}]`;
      const many = list(obj(g).enemies).length;
      return [
        ...(many > MAX_GROUP ? [error(`${where}.enemies`, `${many} enemies: a group has ${MAX_GROUP} at most. Split it into two groups.`)] : []),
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

/** `quiet` is true for a room where nothing happens, or left out. */
function quietness(rooms: Obj): Problem[] {
  return rowsOf(rooms).flatMap(([key, room]) =>
    room.quiet === undefined || typeof room.quiet === "boolean" ? [] : [error(`rooms.${key}.quiet`, `This is true for a room where nothing happens, or left out. It is ${JSON.stringify(room.quiet)}.`)],
  );
}

/** `canCamp` is false for a room where the hero can't make camp, or left out. */
function camping(rooms: Obj): Problem[] {
  return rowsOf(rooms).flatMap(([key, room]) =>
    room.canCamp === undefined || typeof room.canCamp === "boolean" ? [] : [error(`rooms.${key}.canCamp`, `This is false for a room where the hero can't make camp, or left out. It is ${JSON.stringify(room.canCamp)}.`)],
  );
}

const whole = (v: unknown): boolean => num(v) !== undefined && Number.isInteger(v);
const SPAR_FIELDS = ["enemies", "levels", "onLoss", "xpShare"];
const SPAR_LOSSES = ["keep", "respawn"];

/** `spar`: the enemies to fight, or else a made-up hero's levels (two whole numbers, from the lower); what a loss costs, and the XP share (checked with the other shares). A made-up hero needs classes. */
function sparring(game: Obj): Problem[] {
  const hasClasses = rowsOf(game.classes).length > 0;
  return rowsOf(game.rooms).flatMap(([key, room]) => {
    if (room.spar === undefined) return [];
    const where = `rooms.${key}.spar`;
    if (!isObj(room.spar)) return [error(where, `This is an object: { "enemies": ["dummy"], "levels": [0, 0], "onLoss": "keep", "xpShare": 0.1 }, each one optional. It is ${JSON.stringify(room.spar)}.`)];
    const { enemies, levels, onLoss } = room.spar;
    const [from, to] = list(levels);
    const problems: Problem[] = [];
    if (enemies !== undefined && !(Array.isArray(enemies) && enemies.length > 0 && enemies.every((id) => str(id) !== undefined))) {
      problems.push(error(`${where}.enemies`, `This is a list of enemy ids, the ones to spar against. Without "enemies", the opponent is a made-up hero.`));
    }
    if (enemies === undefined && !hasClasses) problems.push(error(where, `The opponent is made from the game's classes, and it has none. Remove spar, add a class or name the "enemies" to fight.`));
    if (enemies !== undefined && levels !== undefined) problems.push(warning(`${where}.levels`, `With "enemies" this is not used: an enemy has its own numbers.`));
    if (levels !== undefined && !(Array.isArray(levels) && levels.length === 2 && whole(from) && whole(to) && (from as number) <= (to as number))) {
      problems.push(error(`${where}.levels`, `This is two whole numbers, the lowest and the highest level of the opponent compared with the hero's: [-1, 1]. It is ${JSON.stringify(levels)}.`));
    }
    if (onLoss !== undefined && !SPAR_LOSSES.includes(str(onLoss) ?? "")) {
      problems.push(error(`${where}.onLoss`, `There is no loss "${String(onLoss)}". ${suggestion(String(onLoss), SPAR_LOSSES)}`));
    }
    return [...problems, ...Object.keys(room.spar).filter((field) => !SPAR_FIELDS.includes(field)).map((field) => warning(`${where}.${field}`, `Sparring has no "${field}". ${suggestion(field, SPAR_FIELDS)}`))];
  });
}

export function map(game: Obj): Problem[] {
  const rooms = obj(game.rooms);
  return [...exits(rooms), ...directions(rooms), ...unreachable(game, rooms), ...groupPlaces(game), ...camping(rooms), ...quietness(rooms), ...sparring(game), ...bosses(game), ...finalBoss(game), ...scenariosOfEnemies(game)];
}
