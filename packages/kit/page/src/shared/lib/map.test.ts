import { expect, it } from "vitest";
import { changedData } from "./data";
import { idFrom } from "./ids";
import { sparWith, addRoom, areConnected, beforeAt, connect, disconnect, mapOf, moveRoom, moveRooms, placesOf, removeRoom, setDirection, setInRoom, startIn, STUDIO_FILE } from "./map";
import type { Edit, Editing, GameMap, Places, TextRow } from "./types";

const data = {
  rooms: {
    gate: { scenario: "yard", exits: ["hall"] },
    hall: { scenario: "yard", exits: ["gate", "pit", "stair"] },
    pit: { scenario: "yard", exits: ["hall"] },
    stair: { scenario: "deep", exits: ["hall", "end"] },
    end: { scenario: "deep", exits: ["stair"], boss: "king" },
    lost: { scenario: "deep", exits: [] },
  },
  scenarios: { yard: { area: "top" }, deep: { area: "bottom" } },
  areas: { top: {}, bottom: {} },
  enemies: { rat: {}, king: { boss: true } },
  game: { startRoom: "gate" },
};
type State = Pick<Editing, "data" | "places">;
const read = (state: State): GameMap => mapOf(state) ?? expect.unreachable();
const map = read({ data, places: null });
/** What is on the map, back as files. */
const stateOf = ({ rooms, startRoom, places }: GameMap): State => ({ data: { ...data, rooms, game: { startRoom } }, places });
const change = (state: State, edit: Edit): State => (edit.file === STUDIO_FILE ? { ...state, places: edit.value as Places } : { ...state, data: changedData(state.data, edit) });
const after = (edits: readonly Edit[], from = map) => read(edits.reduce(change, stateOf(from)));
const undone = (edits: readonly Edit[]) => after(edits.map((edit) => ({ ...edit, value: edit.was, was: edit.value })).toReversed(), after(edits));

it("knows what can go in a room", () => {
  expect(map).toMatchObject({ areas: ["top", "bottom"], features: [], bosses: ["king"], startRoom: "gate" });
  expect(mapOf({ data: { ...data, rooms: undefined }, places: null })).toBeUndefined();
});

it("gives every room a place of its own", () => {
  const places = placesOf(map);
  expect(new Set(Object.values(places).map(String)).size).toBe(6);
  expect(places.gate).toEqual([0, 0]);
  // The next area is under the first one.
  expect(places.stair?.[1]).toBeGreaterThan(places.pit?.[1] ?? 0);
});

it("keeps the other rooms where they are when one moves", () => {
  const next = after(moveRooms(map, { pit: [500, 500] }));
  expect(placesOf(next)).toEqual({ ...placesOf(map), pit: [500, 500] });
  expect(placesOf(after(connect(next, "lost", "gate"), next))).toEqual(placesOf(next));
});

it("puts a room added outside the studio next to a placed room it is joined to, where no card is", () => {
  const placed = read({ data, places: { gate: [0, 0], hall: [280, 0], stair: [280, 190], end: [560, 190] } });
  const places = placesOf(placed);
  // pit hangs off hall: under it is stair, so it goes right of hall
  expect(places.pit).toEqual([560, 0]);
  // lost is joined to nothing: under all of them
  expect(places.lost).toEqual([0, 380]);
  expect(places.gate).toEqual([0, 0]);
});

it("joins and parts rooms both ways", () => {
  expect(areConnected(after(connect(map, "end", "lost")), "lost", "end")).toBe(true);
  expect(connect(map, "gate", "hall")).toEqual([]);
  expect(connect(map, "gate", "gate")).toEqual([]);
  const parted = after(disconnect(map, "hall", "pit"));
  expect([parted.rooms.hall?.exits, parted.rooms.pit?.exits]).toEqual([["gate", "stair"], []]);
  // A way that only went one way is mended.
  const broken: GameMap = { ...map, rooms: { ...map.rooms, lost: { scenario: "deep", exits: ["end"] } } };
  expect(connect(broken, "lost", "end")).toEqual([{ file: "data/rooms.json", path: ["end", "exits"], value: ["stair", "lost"], was: ["stair"] }]);
});

it("adds a room with its path, its names and its place, and takes it all back", () => {
  const edits = addRoom(map, { id: "cave", scenario: "deep", names: { en: "Cave ", es: "" }, from: "end", at: [103, 98] });
  const next = after(edits);
  expect(next.rooms.cave).toEqual({ scenario: "deep", exits: ["end"] });
  expect(next.rooms.end?.exits).toEqual(["stair", "cave"]);
  expect(next.places?.cave).toEqual([100, 100]);
  expect(edits.filter(({ file }) => file.startsWith("texts/"))).toEqual([{ file: "texts/en.json", path: ["content", "rooms", "cave"], value: { name: "Cave" }, was: null }]);
  expect(undone(edits)).toEqual(map);
});

it("takes a room out with everything about it, and puts it back", () => {
  const texts: TextRow[] = [
    { path: ["content", "rooms", "hall", "name"], blanks: [], values: { en: "Hall", es: null } },
    { path: ["content", "rooms", "gate", "name"], blanks: [], values: { en: "Gate", es: null } },
  ];
  const edits = removeRoom(map, texts, ["en", "es"], "hall");
  const next = after(edits);
  expect(Object.keys(next.rooms)).toEqual(["gate", "pit", "stair", "end", "lost"]);
  expect([next.rooms.gate?.exits, next.rooms.stair?.exits]).toEqual([[], ["end"]]);
  expect(next.places).not.toHaveProperty("hall");
  expect(edits.filter(({ file }) => file.startsWith("texts/"))).toEqual([{ file: "texts/en.json", path: ["content", "rooms", "hall"], value: null, was: { name: "Hall" }, next: "gate" }]);
  expect(undone(edits)).toEqual(map);
});

it("changes what is in a room, and where heroes start", () => {
  expect(after(setInRoom(map, "end", "boss", null)).rooms.end).toEqual({ scenario: "deep", exits: ["stair"] });
  expect(after(startIn(map, "hall")).startRoom).toBe("hall");
});

it("turns sparring on and off in a room, leaving out what says the default", () => {
  expect(after(setInRoom(map, "gate", "spar", {})).rooms.gate).toEqual({ scenario: "yard", exits: ["hall"], spar: {} });
  const on = after(setInRoom(map, "gate", "spar", { onLoss: "respawn" }));
  expect(after(setInRoom(on, "gate", "spar", null)).rooms.gate).toEqual({ scenario: "yard", exits: ["hall"] });
  expect(sparWith({}, "levels", [-1, 1])).toEqual({ levels: [-1, 1] });
  expect(sparWith({ onLoss: "respawn" }, "enemies", ["dummy"])).toEqual({ onLoss: "respawn", enemies: ["dummy"] });
  expect(sparWith({ levels: [-1, 1], enemies: ["dummy"] }, "enemies", [])).toEqual({ levels: [-1, 1] });
  expect(sparWith({ levels: [-1, 1], onLoss: "respawn" }, "levels", [0, 0])).toEqual({ onLoss: "respawn" });
  expect(sparWith({ onLoss: "respawn" }, "onLoss", "keep")).toEqual({});
  expect(sparWith({}, "xpShare", 0.1)).toEqual({});
  expect(sparWith({ xpShare: 0.5 }, "xpShare", 0.25)).toEqual({ xpShare: 0.25 });
});

it("makes ids from names", () => {
  expect(idFrom("  El Café del Ñandú 2! ", [], "room")).toBe("el_cafe_del_nandu_2");
  expect(idFrom("Cave", ["cave", "cave_2"], "room")).toBe("cave_3");
  expect(idFrom("404", [], "room")).toBe("room_404");
  expect(idFrom("洞窟", [], "room")).toBe("room");
});

/** The rooms in the order of the file, after the edits. */
const order = (edits: readonly Edit[]) => Object.keys(after(edits).rooms);

it("sorts the rooms of a scenario in the file, and undoing puts them back", () => {
  const yard = ["gate", "hall", "pit"];
  // Pit first in its scenario: before gate.
  expect(order(moveRoom(map, "pit", beforeAt(map, yard, "pit", 0)))).toEqual(["pit", "gate", "hall", "stair", "end", "lost"]);
  // Gate last in its scenario: right after pit, so still before the next scenario.
  expect(order(moveRoom(map, "gate", beforeAt(map, yard, "gate", 2)))).toEqual(["hall", "pit", "gate", "stair", "end", "lost"]);
  // The very last room of the file goes up and comes back to the end.
  const moved = moveRoom(map, "lost", beforeAt(map, ["stair", "end", "lost"], "lost", 0));
  expect(order(moved)).toEqual(["gate", "hall", "pit", "lost", "stair", "end"]);
  expect(Object.keys(undone(moved).rooms)).toEqual(Object.keys(map.rooms));
  expect(undone(moveRoom(map, "gate", "stair")).rooms).toEqual(map.rooms);
  expect(Object.keys(undone(moveRoom(map, "gate", "stair")).rooms)).toEqual(Object.keys(map.rooms));
  // Where it already is: nothing.
  expect(moveRoom(map, "hall", beforeAt(map, yard, "hall", 1))).toEqual([]);
});

it("gives the way back the opposite direction, only where none is said", () => {
  const edits = setDirection(map, "gate", "hall", "forward");
  expect(after(edits).rooms.gate?.directions).toEqual({ hall: "forward" });
  expect(after(edits).rooms.hall?.directions).toEqual({ gate: "back" });
  expect(undone(edits).rooms.hall?.directions).toBeUndefined();
  // Changed: what the way back says stays.
  expect(after(setDirection(after(edits), "gate", "hall", "left"), after(edits)).rooms.hall?.directions).toEqual({ gate: "back" });
  // Another exit of the room back already goes that way.
  const taken = after(setDirection(map, "hall", "pit", "back"));
  expect(after(setDirection(taken, "gate", "hall", "forward"), taken).rooms.hall?.directions).toEqual({ pit: "back" });
  expect(setDirection(map, "gate", "hall", null)).toEqual([]);
});

it("takes the direction away with the path or the room", () => {
  const set = after([...setDirection(map, "gate", "hall", "forward")]);
  const apart = after(disconnect(set, "gate", "hall"), set);
  expect(apart.rooms.gate?.directions).toBeUndefined();
  expect(apart.rooms.hall?.directions).toBeUndefined();
  const gone = after(removeRoom(set, [], [], "gate"), set);
  expect(gone.rooms.hall?.directions).toBeUndefined();
});
