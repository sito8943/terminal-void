import { expect, it } from "vitest";
import { chancesAt, enemyGroupsOf, groupsByPlace, groupWith, roomsIn, scenariosIn, setGroups } from "./areas";
import { changedData } from "./data";
import type { GameTables } from "./types";

const data: GameTables = {
  areas: { sewer: { levels: [1, 3], groups: [{ enemies: ["rat"], weight: 3, maxLevel: 2 }, { enemies: ["bat"] }, { enemies: ["king"], minLevel: 2 }] }, moor: {} },
  scenarios: { pipes: { area: "sewer" }, drain: { area: "sewer" }, fog: { area: "moor" } },
  rooms: { gate: { scenario: "pipes", exits: [] }, hall: { scenario: "pipes", exits: [] } },
};
const groups = enemyGroupsOf(data, "sewer");

it("the chance of each group depends on the level of the hero", () => {
  const at = (level: number) => chancesAt(data, "sewer", groups, level).map((chance) => chance && chance.high);
  expect(at(1)).toEqual([0.75, 0.25, null]);
  expect(at(2)).toEqual([0.6, 0.2, 0.2]);
  expect(at(3)).toEqual([null, 0.5, 0.5]);
  expect(chancesAt(data, "sewer", [], 1)).toEqual([]);
});

it("groups in different places don't share their chances", () => {
  const apart = [{ enemies: ["rat"], scenarios: ["pipes"] }, { enemies: ["bat"], rooms: ["gate"] }, { enemies: ["king"], rooms: ["hall"], weight: 3 }];
  expect(chancesAt(data, "sewer", apart, 1)).toEqual([
    { low: 0.25, high: 0.5 },
    { low: 0.5, high: 0.5 },
    { low: 0.75, high: 0.75 },
  ]);
});

it("a group whose enemy can't come there doesn't show up there", () => {
  const picky: GameTables = { ...data, enemies: { bat: { scenarios: ["drain"] } } };
  expect(chancesAt(picky, "sewer", [{ enemies: ["rat"] }, { enemies: ["bat"] }], 1)).toEqual([{ low: 1, high: 1 }, null]);
});

it("an area with no rooms rolls over all of its groups", () => {
  expect(chancesAt(data, "moor", [{ enemies: ["rat"] }, { enemies: ["bat"] }], 1)).toEqual([
    { low: 0.5, high: 0.5 },
    { low: 0.5, high: 0.5 },
  ]);
});

it("changes a group and leaves the rest as it was", () => {
  const first = groups[0] ?? { enemies: [] };
  expect(groupWith(first, "weight", null)).toEqual({ enemies: ["rat"], maxLevel: 2 });
  expect(groupWith(first, "minLevel", 2)).toEqual({ enemies: ["rat"], weight: 3, maxLevel: 2, minLevel: 2 });
  const next = setGroups(data, "sewer", groups.slice(1)).reduce(changedData, data);
  expect(next.areas).toEqual({ sewer: { levels: [1, 3], groups: groups.slice(1) }, moor: {} });
  expect(enemyGroupsOf(data, "moor")).toEqual([]);
});

it("knows the scenarios of an area and the rooms of a scenario", () => {
  expect(scenariosIn(data, "sewer")).toEqual(["pipes", "drain"]);
  expect(roomsIn(data, "pipes")).toEqual(["gate", "hall"]);
  expect(roomsIn(data, "fog")).toEqual([]);
});

it("puts together the groups that show up in the same place", () => {
  const mixed = [{ enemies: ["rat"], scenarios: ["pipes"] }, { enemies: ["bat"] }, { enemies: ["king"], scenarios: ["pipes"] }, { enemies: ["rat"], rooms: ["gate", "hall"] }, { enemies: ["bat"], rooms: ["hall", "gate"] }];
  expect(groupsByPlace(mixed)).toEqual([
    { scenarios: ["pipes"], rooms: [], indexes: [0, 2] },
    { scenarios: [], rooms: [], indexes: [1] },
    { scenarios: [], rooms: ["gate", "hall"], indexes: [3, 4] },
  ]);
});
