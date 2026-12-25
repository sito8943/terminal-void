import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { abilityModifier, abilityScores, armorClass } from "../stats";
import { attackBonus, createCharacter, createGame, deserialize, gainXp, maxHp, never, step, TERMINAL_VOID } from "../test/helpers";
import { serialize } from "../save";

/** Each ability of the hero: [score, modifier]. */
const scores = (c: ReturnType<typeof createCharacter>) => Object.fromEntries(abilityScores(TERMINAL_VOID, c).map(({ ability, score, modifier }) => [ability, [score, modifier]]));

const saved = (character: object) => JSON.stringify({ ...JSON.parse(serialize({ ...createGame(), character: createCharacter("Ada", "warrior") })), character });

describe("races", () => {
  it("add their bonuses to the class", () => {
    const human = createCharacter("Ada", "warrior", "human");
    const dwarf = createCharacter("Ada", "warrior", "dwarf");
    expect(dwarf).toMatchObject({ race: "dwarf", hp: human.hp + 1, stats: { id: "warrior" } });
    expect(maxHp(dwarf.stats, 5)).toBe(maxHp(human.stats, 5) + 5);
    expect(gainXp(dwarf, 1_000_000).hp).toBe(maxHp(dwarf.stats, TERMINAL_VOID.rules.maxLevel));
    expect(createCharacter("Ada", "warrior", "elf").stats.initiative).toBe(human.stats.initiative + 2);
    expect(attackBonus(createCharacter("Ada", "hunter", "orc"))).toBe(attackBonus(createCharacter("Ada", "hunter")) + 1);
  });

  it("add to the class's scores, and a hero has a score in every ability of the game, 10 if nobody gave one", () => {
    expect(scores(createCharacter("Ada", "warrior"))).toEqual({ str: [16, 3], dex: [12, 1], con: [14, 2], int: [8, -1], wis: [10, 0], cha: [10, 0] });
    expect(scores(createCharacter("Ada", "warrior", "dwarf")).con).toEqual([16, 3]);
    const races = { fey: { id: "fey", abilities: { cha: 3, luck: 1 } } };
    const fey = createEngine({ ...TERMINAL_VOID, races, defaultRace: "fey" }).createCharacter("Ada", "warrior");
    expect(fey.stats.abilities).toMatchObject({ cha: 13, luck: 11 });
    expect(abilityScores({ ...TERMINAL_VOID, abilities: undefined }, fey)).toEqual([]);
    expect([abilityModifier(1), abilityModifier(9), abilityModifier(11), abilityModifier(30)]).toEqual([-5, -1, 0, 10]);
  });

  it("human, the default one, leaves the class as it is", () => {
    expect(createCharacter("Ada", "mage")).toEqual(createCharacter("Ada", "mage", "human"));
    expect(createCharacter("Ada", "mage").stats).toEqual(TERMINAL_VOID.classes.mage);
  });

  it("can change AC, and MP only for casters", () => {
    const races = { fey: { id: "fey", armor: 1, mpPerLevel: 2 } };
    const own = createEngine({ ...TERMINAL_VOID, races, defaultRace: "fey" });
    const plain = createCharacter("Ada", "mage");
    const mage = own.createCharacter("Ada", "mage");
    expect([mage.mp, armorClass(mage)]).toEqual([plain.mp + 2, armorClass(plain) + 1]);
    expect(own.createCharacter("Ada", "warrior").mp).toBe(0);
  });

  it("a new game takes a race, and refuses one that doesn't exist", () => {
    const start = createGame();
    const made = step(start, { type: "newGame", name: "Ada", classKey: "rogue", raceKey: "elf" }, never);
    expect(made.state.character?.race).toBe("elf");
    const refused = step(start, { type: "newGame", name: "Ada", classKey: "rogue", raceKey: "gnome" }, never);
    expect(refused).toMatchObject({ state: start, messages: [{ key: "error.unknownRace", params: { race: "gnome" } }] });
  });

  it("a save keeps the race and adds its bonuses once", () => {
    const state = { ...createGame(), character: createCharacter("Ada", "warrior", "dwarf") };
    const again = deserialize(serialize(deserialize(serialize(state))!));
    expect(again?.character).toEqual(state.character);
  });

  it("heroes saved before there were races, or with one that is gone, are human with the same numbers", () => {
    const { race: _, ...old } = { ...createCharacter("Ada", "warrior"), level: 4, hp: 20, xp: 7 };
    expect(deserialize(saved(old))?.character).toEqual({ ...old, race: "human" });
    expect(deserialize(saved({ ...old, race: "gnome" }))?.character?.race).toBe("human");
  });

  it("a game without races has none", () => {
    const own = createEngine({ ...TERMINAL_VOID, races: undefined, defaultRace: undefined });
    expect(own.createCharacter("Ada", "warrior")).not.toHaveProperty("race");
    expect(own.step(own.createGame(), { type: "newGame", name: "Ada", classKey: "warrior", raceKey: "elf" }, never).messages[0]?.key).toBe("error.unknownRace");
  });
});
