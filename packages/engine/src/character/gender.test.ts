import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { serialize } from "../save";
import { createCharacter, createGame, deserialize, never, step, TERMINAL_VOID } from "../test/helpers";

const start = createGame();

describe("genders", () => {
  it("change nothing but who the hero is", () => {
    const { gender, ...female } = createCharacter("Ada", "mage", "elf", "female");
    const { gender: other, ...male } = createCharacter("Ada", "mage", "elf", "male");
    expect([gender, other]).toEqual(["female", "male"]);
    expect(female).toEqual(male);
  });

  it("a new game takes one, says it with the class, and refuses one that doesn't exist", () => {
    const made = step(start, { type: "newGame", name: "Ada", classKey: "mage", raceKey: "elf", genderKey: "female" }, never);
    expect(made.state.character).toMatchObject({ race: "elf", gender: "female" });
    expect(made.messages[0]?.params).toEqual({ hero: "Ada", class: { ref: "class", id: "mage", gender: "female" } });
    const refused = step(start, { type: "newGame", name: "Ada", classKey: "mage", genderKey: "robot" }, never);
    expect(refused).toMatchObject({ state: start, messages: [{ key: "error.unknownGender", params: { gender: "robot" } }] });
  });

  it("a save keeps it; heroes saved without one, or with one that is gone, get the default", () => {
    const character = createCharacter("Ada", "mage", "elf", "female");
    const load = (c: object) => deserialize(JSON.stringify({ ...JSON.parse(serialize({ ...start, character })), character: c }))?.character;
    expect(load(character)).toEqual(character);
    const { gender: _, ...old } = character;
    expect(load(old)).toEqual({ ...character, gender: "male" });
    expect(load({ ...character, gender: "robot" })?.gender).toBe("male");
  });

  it("a game without genders has none", () => {
    const own = createEngine({ ...TERMINAL_VOID, genders: undefined, defaultGender: undefined });
    const made = own.step(own.createGame(), { type: "newGame", name: "Ada", classKey: "mage" }, never);
    expect(made.state.character).not.toHaveProperty("gender");
    expect(made.messages[0]?.params).toEqual({ hero: "Ada", class: { ref: "class", id: "mage" } });
  });
});
