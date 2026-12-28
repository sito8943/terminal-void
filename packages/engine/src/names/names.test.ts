import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { seq, TERMINAL_VOID } from "../test/helpers";

const names = {
  elf: { female: ["Aelin", "Mira"], male: ["Thalion"], any: ["Sylas"] },
  any: { female: ["Robin"], any: ["Sam", "Kim"] },
};
const races = { ...TERMINAL_VOID.races, elf: { id: "elf" }, wood_elf: { id: "wood_elf", of: "elf" }, orc: { id: "orc" }, dark_orc: { id: "dark_orc", of: "orc" } };
const game = (extra: object = {}) => createEngine({ ...TERMINAL_VOID, races, names, ...extra } as typeof TERMINAL_VOID);

describe("nameFor", () => {
  it("picks from the race's names for the gender, and for any gender", () => {
    // elf.female + elf.any = Aelin, Mira, Sylas
    expect(game().nameFor("elf", "female", seq(0))).toBe("Aelin");
    expect(game().nameFor("elf", "female", seq(0.5))).toBe("Mira");
    expect(game().nameFor("elf", "female", seq(0.99))).toBe("Sylas");
    expect(game().nameFor("elf", "male", seq(0.99))).toBe("Sylas");
    expect(game().nameFor("elf", undefined, seq(0))).toBe("Sylas");
  });

  it("a subrace with no names goes to its race's", () => {
    expect(game().nameFor("wood_elf", "male", seq(0))).toBe("Thalion");
    const own = game({ names: { ...names, wood_elf: { any: ["Wynn"] } } });
    expect(own.nameFor("wood_elf", "male", seq(0))).toBe("Wynn");
  });

  it("a race with none goes to the names for any race", () => {
    expect(game().nameFor("orc", "female", seq(0))).toBe("Robin");
    expect(game().nameFor("orc", "male", seq(0.99))).toBe("Kim");
    expect(game().nameFor("dark_orc", "male", seq(0))).toBe("Sam");
    expect(game().nameFor(undefined, undefined, seq(0))).toBe("Sam");
  });

  it("is undefined when there is no name at all", () => {
    expect(game({ names: undefined }).nameFor("elf", "female", seq(0))).toBeUndefined();
    expect(game({ names: { elf: { female: [] } } }).nameFor("elf", "female", seq(0))).toBeUndefined();
  });
});
