import { describe, expect, it } from "vitest";
import { addName, gendersWithNames, racesWithNames, removeName, setNames } from "./names";

const data = { races: { elf: {} }, genders: { female: {}, male: {} }, names: { elf: { female: ["Aelin", "Mira"], male: ["Thalion"] }, orc: { any: ["Gor"] } } };

describe("names", () => {
  it("lists the races and genders, with any and what only the names know", () => {
    expect(racesWithNames(data)).toEqual(["any", "elf", "orc"]);
    expect(racesWithNames({})).toEqual(["any"]);
    expect(gendersWithNames(data, "elf")).toEqual(["female", "male", "any"]);
    expect(gendersWithNames(data, "orc")).toEqual(["female", "male", "any"]);
  });

  it("adds a name at the end, trimmed, and not twice", () => {
    expect(addName(data, "elf", "female", "  Sora ")).toEqual([{ file: "data/names.json", path: ["elf", "female"], value: ["Aelin", "Mira", "Sora"], was: ["Aelin", "Mira"] }]);
    expect(addName(data, "elf", "female", "Mira")).toEqual([]);
    expect(addName(data, "elf", "female", "  ")).toEqual([]);
    // The first name creates the file.
    expect(addName({}, "any", "any", "Robin")).toEqual([{ file: "data/names.json", path: ["any", "any"], value: ["Robin"], was: null }]);
  });

  it("takes a name out, and cleans what is left empty", () => {
    expect(removeName(data, "elf", "female", 0)[0]).toMatchObject({ path: ["elf", "female"], value: ["Mira"] });
    // The last name of a gender: the list goes, the race stays while it has others.
    expect(removeName(data, "elf", "male", 0)[0]).toMatchObject({ path: ["elf", "male"], value: null, was: ["Thalion"] });
    // The last list of a race: the race goes.
    expect(removeName(data, "orc", "any", 0)[0]).toMatchObject({ path: ["orc"], value: null });
    expect(setNames(data, "elf", "male", [])[0]).toMatchObject({ value: null });
  });
});
