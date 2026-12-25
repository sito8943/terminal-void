import { dataFile, GAME, idsOf, tableOf, valueAt } from "./data";
import { isTable } from "./menus";
import { textsFile, withoutWords } from "./texts";
import type { Edit, Editing, GameMap, Places, Point, RoomData, TextRow } from "./types";

const ROOMS_FILE = dataFile("rooms");
const GAME_FILE = dataFile(GAME);
export const STUDIO_FILE = "studio.json";

/** From one card to the next, with room for the path. */
export const COLUMN = 280;
export const ROW = 190;
export const GRID = 20;

/** The rooms as their file has them, and what can go in one. Undefined: they can't be read. */
export function mapOf({ data: { rooms, scenarios, areas, features, enemies, game }, places }: Pick<Editing, "data" | "places">): GameMap | undefined {
  if (!isTable(rooms) || !isTable(scenarios) || !isTable(game)) return undefined;
  return {
    rooms: rooms as GameMap["rooms"],
    scenarios: scenarios as GameMap["scenarios"],
    areas: idsOf(areas),
    features: idsOf(features),
    bosses: idsOf(enemies).filter((id) => valueAt(tableOf(enemies)[id], ["boss"]) === true),
    startRoom: typeof game.startRoom === "string" ? game.startRoom : null,
    places,
  };
}

export const exitsOf = (map: GameMap, id: string): readonly string[] => {
  const exits: unknown = map.rooms[id]?.exits;
  return Array.isArray(exits) ? exits.filter((to): to is string => typeof to === "string") : [];
};
export const areaOf = (map: GameMap, id: string): string => map.scenarios[map.rooms[id]?.scenario ?? ""]?.area ?? "";

/** The rooms in the order a hero could find them, each area from the room it is entered by. */
function walk(map: GameMap): string[] {
  const seen = new Set<string>();
  const from = (start: string) => {
    const queue = [start];
    for (const id of queue) {
      if (seen.has(id) || !map.rooms[id]) continue;
      seen.add(id);
      queue.push(...exitsOf(map, id));
    }
  };
  if (map.startRoom) from(map.startRoom);
  Object.keys(map.rooms).forEach(from);
  return [...seen];
}

/** Each area is a band. It goes right, the next one left, so the way between two areas is short. */
function arranged(map: GameMap): Places {
  const places: Record<string, Point> = {};
  const order = walk(map);
  const areas = [...new Set(order.map((id) => areaOf(map, id)))];
  let top = 0;
  areas.forEach((area, index) => {
    const own = order.filter((id) => areaOf(map, id) === area);
    const step = index % 2 === 0 ? COLUMN : -COLUMN;
    let lanes = 0;
    const put = (id: string, x: number, lane: number) => {
      places[id] = [x, top + lane * ROW];
      // The way that goes on stays in line; a dead end goes under it.
      const next = exitsOf(map, id).filter((to) => own.includes(to) && !places[to]).toSorted((a, b) => exitsOf(map, b).length - exitsOf(map, a).length);
      let isFirst = true;
      for (const to of next) {
        if (places[to]) continue;
        put(to, x + step, isFirst ? lane : ++lanes);
        isFirst = false;
      }
    };
    for (const id of own) {
      if (places[id]) continue;
      const door = exitsOf(map, id).find((to) => places[to]);
      const isEntry = own.every((room) => !places[room]);
      put(id, door ? (places[door]?.[0] ?? 0) : 0, isEntry ? 0 : ++lanes);
    }
    top += (lanes + 1) * ROW + GRID * 2;
  });
  return places;
}

const isPoint = (value: unknown): value is Point => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);

/** Where each room is: where the maker put it, or a place of its own. */
export function placesOf(map: GameMap): Places {
  const saved = map.places ?? {};
  const own = arranged(map);
  return Object.fromEntries(Object.keys(map.rooms).map((id) => [id, isPoint(saved[id]) ? saved[id] : (own[id] ?? [0, 0])]));
}

/** Where a new room goes: right of the room it comes from, or under all of them when it comes from none. */
export function spotFor(map: GameMap, from: string | undefined): Point {
  const places = placesOf(map);
  const next = from === undefined ? undefined : places[from];
  if (next) return [next[0] + COLUMN, next[1]];
  const bottom = Math.max(0, ...Object.values(places).map(([, y]) => y));
  return [0, bottom + ROW];
}

export const snap = ([x, y]: Point): Point => [Math.round(x / GRID) * GRID, Math.round(y / GRID) * GRID];

/** All the places are written, so the rooms nobody moved don't jump when the map changes. */
const placesEdit = (map: GameMap, places: Places): Edit => ({ file: STUDIO_FILE, path: ["map"], value: places, was: map.places });
const roomEdit = (map: GameMap, id: string, key: keyof RoomData, value: unknown): Edit => ({ file: ROOMS_FILE, path: [id, key], value, was: map.rooms[id]?.[key] ?? null });

export const moveRooms = (map: GameMap, moved: Places): Edit[] => [placesEdit(map, { ...placesOf(map), ...moved })];

export const areConnected = (map: GameMap, a: string, b: string): boolean => exitsOf(map, a).includes(b) && exitsOf(map, b).includes(a);

/** A path goes both ways. */
export const connect = (map: GameMap, a: string, b: string): Edit[] =>
  a === b
    ? []
    : ([[a, b], [b, a]] as const).filter(([from, to]) => !exitsOf(map, from).includes(to)).map(([from, to]) => roomEdit(map, from, "exits", [...exitsOf(map, from), to]));

const without = (map: GameMap, from: string, to: string): Edit[] =>
  exitsOf(map, from).includes(to)
    ? [roomEdit(map, from, "exits", exitsOf(map, from).filter((id) => id !== to))]
    : [];
export const disconnect = (map: GameMap, a: string, b: string): Edit[] => [...without(map, a, b), ...without(map, b, a)];

/** `null` takes it out of the room. */
export const setInRoom = (map: GameMap, id: string, key: "scenario" | "feature" | "boss", value: string | null): Edit[] => [roomEdit(map, id, key, value)];

export const startIn = (map: GameMap, id: string): Edit[] => [{ file: GAME_FILE, path: ["startRoom"], value: id, was: map.startRoom }];

export interface NewRoom {
  id: string;
  scenario: string;
  /** By language. */
  names: Readonly<Record<string, string>>;
  /** The room it is reached from. */
  from: string | undefined;
  at: Point;
}

export function addRoom(map: GameMap, { id, scenario, names, from, at }: NewRoom): Edit[] {
  const exits = from ? [from] : [];
  return [
    { file: ROOMS_FILE, path: [id], value: { scenario, exits }, was: null },
    ...(from ? [roomEdit(map, from, "exits", [...exitsOf(map, from), id])] : []),
    ...Object.entries(names).flatMap(([lang, name]): Edit[] => (name.trim() ? [{ file: textsFile(lang), path: ["content", "rooms", id], value: { name: name.trim() }, was: null }] : [])),
    placesEdit(map, { ...placesOf(map), [id]: snap(at) }),
  ];
}

/** The room taken out and put back before `before` (at the end without it): the order of rooms.json. Undone, it goes back where it was. */
export function moveRoom(map: GameMap, id: string, before: string | undefined): Edit[] {
  const room = map.rooms[id];
  const keys = Object.keys(map.rooms);
  const after = keys[keys.indexOf(id) + 1];
  if (!room || before === id || before === after) return [];
  return [
    { file: ROOMS_FILE, path: [id], value: null, was: room, ...(after === undefined ? {} : { next: after }) },
    { file: ROOMS_FILE, path: [id], value: room, was: null, ...(before === undefined ? {} : { next: before }) },
  ];
}

/** Where a room goes to be at `index` among `rooms` (it being one of them): the room it goes before in the whole file. */
export function beforeAt(map: GameMap, rooms: readonly string[], id: string, index: number): string | undefined {
  const others = rooms.filter((room) => room !== id);
  if (index < others.length) return others[index];
  // Last of them: right after the last one, wherever that is in the file.
  const keys = Object.keys(map.rooms).filter((room) => room !== id);
  const last = others.at(-1);
  return last === undefined ? undefined : keys[keys.indexOf(last) + 1];
}

/** Without the room, the ways to it, its texts and its place. */
export function removeRoom(map: GameMap, texts: readonly TextRow[], langs: readonly string[], id: string): Edit[] {
  const { [id]: _, ...places } = placesOf(map);
  return [
    ...Object.keys(map.rooms).filter((other) => other !== id).flatMap((other) => without(map, other, id)),
    { file: ROOMS_FILE, path: [id], value: null, was: map.rooms[id] ?? null },
    ...withoutWords(texts, langs, ["content", "rooms", id]),
    placesEdit(map, places),
  ];
}
