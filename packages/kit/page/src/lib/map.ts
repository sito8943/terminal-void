import { isTable } from "./menus";
import { textsFile } from "./texts";
import type { Edit, GameMap, Path, Places, Point, RoomData, TextRow } from "./types";

const ROOMS_FILE = "data/rooms.json";
const GAME_FILE = "data/game.json";
const STUDIO_FILE = "studio.json";

/** From one card to the next, with room for the path. */
export const COLUMN = 280;
export const ROW = 190;
export const GRID = 20;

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
      const next = exitsOf(map, id).filter((to) => own.includes(to) && !places[to]).sort((a, b) => exitsOf(map, b).length - exitsOf(map, a).length);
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

/** An id made from a name: `Café 2` → `cafe_2`, and one that no room has. */
export function idFrom(name: string, taken: readonly string[]): string {
  const plain = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const id = /^[a-z]/.test(plain) ? plain : `room${plain && `_${plain}`}`;
  if (!taken.includes(id)) return id;
  let n = 2;
  while (taken.includes(`${id}_${n}`)) n += 1;
  return `${id}_${n}`;
}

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

/** Without the room, the ways to it, its texts and its place. */
export function removeRoom(map: GameMap, texts: readonly TextRow[], langs: readonly string[], id: string): Edit[] {
  const isIn = (path: Path) => path[0] === "content" && path[1] === "rooms" && path[2] === id;
  const words = langs.flatMap((lang): Edit[] => {
    const own = texts.filter(({ path, values }) => isIn(path) && values[lang] != null).map(({ path, values }) => [path[3] ?? "", values[lang]] as const);
    return own.length > 0 ? [{ file: textsFile(lang), path: ["content", "rooms", id], value: null, was: Object.fromEntries(own) }] : [];
  });
  const { [id]: _, ...places } = placesOf(map);
  return [
    ...Object.keys(map.rooms).filter((other) => other !== id).flatMap((other) => without(map, other, id)),
    { file: ROOMS_FILE, path: [id], value: null, was: map.rooms[id] ?? null },
    ...words,
    placesEdit(map, places),
  ];
}

/** An immutable copy with the value at a place changed, or taken out (`null`). */
function withValue(table: unknown, [key = "", ...rest]: Path, value: unknown): unknown {
  const { [key]: inner, ...others } = isTable(table) ? table : {};
  if (rest.length === 0 && value === null) return others;
  const next = rest.length > 0 ? withValue(inner, rest, value) : value;
  // In its place: the order of the exits and of the rooms is the file's.
  return isTable(table) && key in table ? { ...table, [key]: next } : { ...others, [key]: next };
}

/** The map with a saved edit in it. */
export function changedMap(map: GameMap, { file, path, value }: Pick<Edit, "file" | "path" | "value">): GameMap {
  if (file === ROOMS_FILE) return { ...map, rooms: withValue(map.rooms, path, value) as GameMap["rooms"] };
  if (file === GAME_FILE) return { ...map, startRoom: value as string | null };
  if (file === STUDIO_FILE) return { ...map, places: value as Places | null };
  return map;
}
