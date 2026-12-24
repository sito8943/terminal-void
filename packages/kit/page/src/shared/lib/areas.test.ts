import { expect, it } from "vitest";
import { chancesAt, enemyGroupsOf, groupWith, roomsIn, scenariosIn, setGroups } from "./areas";
import { changedData } from "./data";
import type { GameTables } from "./types";

const data: GameTables = {
  areas: { sewer: { levels: [1, 3], groups: [{ enemies: ["rat"], weight: 3, maxLevel: 2 }, { enemies: ["bat"] }, { enemies: ["king"], minLevel: 2 }] }, moor: {} },
  scenarios: { pipes: { area: "sewer" }, drain: { area: "sewer" }, fog: { area: "moor" } },
  rooms: { gate: { scenario: "pipes", exits: [] }, hall: { scenario: "pipes", exits: [] } },
};
const groups = enemyGroupsOf(data, "sewer");

it("the chance of each group depends on the level of the hero", () => {
  expect(chancesAt(groups, 1)).toEqual([0.75, 0.25, null]);
  expect(chancesAt(groups, 2)).toEqual([0.6, 0.2, 0.2]);
  expect(chancesAt(groups, 3)).toEqual([null, 0.5, 0.5]);
  expect(chancesAt([], 1)).toEqual([]);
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
