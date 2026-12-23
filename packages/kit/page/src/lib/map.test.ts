import { expect, it } from "vitest";
import { addRoom, areConnected, changedMap, connect, disconnect, idFrom, moveRooms, placesOf, removeRoom, setInRoom, startIn } from "./map";
import type { Edit, GameMap, TextRow } from "./types";

const map: GameMap = {
  rooms: {
    gate: { scenario: "yard", exits: ["hall"] },
    hall: { scenario: "yard", exits: ["gate", "pit", "stair"] },
    pit: { scenario: "yard", exits: ["hall"] },
    stair: { scenario: "deep", exits: ["hall", "end"] },
    end: { scenario: "deep", exits: ["stair"], boss: "king" },
    lost: { scenario: "deep", exits: [] },
  },
  scenarios: { yard: { area: "top" }, deep: { area: "bottom" } },
  areas: ["top", "bottom"],
  features: [],
  bosses: ["king"],
  startRoom: "gate",
  places: null,
};
const after = (edits: readonly Edit[], from = map) => edits.reduce(changedMap, from);
const undone = (edits: readonly Edit[]) => after(edits.map((edit) => ({ ...edit, value: edit.was, was: edit.value })).reverse(), after(edits));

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
  expect(edits.filter(({ file }) => file.startsWith("texts/"))).toEqual([{ file: "texts/en.json", path: ["content", "rooms", "hall"], value: null, was: { name: "Hall" } }]);
  expect(undone(edits)).toEqual(map);
});

it("changes what is in a room, and where heroes start", () => {
  expect(after(setInRoom(map, "end", "boss", null)).rooms.end).toEqual({ scenario: "deep", exits: ["stair"] });
  expect(after(startIn(map, "hall")).startRoom).toBe("hall");
});

it("makes ids from names", () => {
  expect(idFrom("  El Café del Ñandú 2! ", [])).toBe("el_cafe_del_nandu_2");
  expect(idFrom("Cave", ["cave", "cave_2"])).toBe("cave_3");
  expect(idFrom("404", [])).toBe("room_404");
  expect(idFrom("洞窟", [])).toBe("room");
});
