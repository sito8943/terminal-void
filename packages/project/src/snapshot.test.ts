import { describe, expect, it } from "vitest";
import { cellText, snapshotOf } from "./snapshot";

const data = {
  startRoom: "quay",
  weapons: { club: { id: "club", damage: { count: 1, sides: 8, bonus: 0 } } },
  // A table the studio has never heard of.
  races: { human: { id: "human", bonus: 1 } },
  areas: { village: { levels: [1, 3] } },
  starterWeapons: { knight: "club" },
  rules: { maxLevel: 5 },
};
const look = { name: "Glass Hill", defaultLang: "en", texts: { en: { content: { weapons: { club: "Club" }, races: { human: { name: "Human" } } } } } };

describe("what the studio shows", () => {
  const shown = snapshotOf({ data, look, problems: [{ level: "warning", where: "x", message: "y" }] }, "folder");

  it("shows every table, the known ones first", () => {
    expect(shown.tables.map((table) => table.name)).toEqual(["areas", "weapons", "races", "starterWeapons"]);
  });

  it("shows rows with the names of the game's texts", () => {
    expect(shown.tables[1]).toEqual({ name: "weapons", columns: ["damage"], rows: [{ id: "club", name: "Club", cells: ["1d8"] }] });
    expect(shown.tables[2]?.rows[0]?.name).toBe("Human");
    expect(shown.tables[3]).toEqual({ name: "starterWeapons", columns: ["value"], rows: [{ id: "knight", name: "", cells: ["club"] }] });
  });

  it("shows the rest apart", () => {
    expect(shown.name).toBe("Glass Hill");
    expect(shown.settings).toEqual([["startRoom", "quay"]]);
    expect(shown.rules).toEqual([["maxLevel", "5"]]);
    expect(shown.problems).toHaveLength(1);
  });

  it("still shows the problems of a game that doesn't load", () => {
    expect(snapshotOf({ problems: [{ level: "error", where: "a", message: "b" }] }, "folder")).toMatchObject({ name: "folder", tables: [] });
  });
});

it("writes values short", () => {
  expect(cellText({ count: 2, sides: 4, bonus: 2 })).toBe("2d4+2");
  expect(cellText({ count: 0, sides: 0, bonus: 20 })).toBe("20");
  expect(cellText([{ do: "heal", dice: { count: 1, sides: 10, bonus: 0 } }, { do: "roll", gives: "advantage" }])).toBe("do: heal, dice: 1d10; do: roll, gives: advantage");
});
