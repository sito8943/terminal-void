import { describe, expect, it } from "vitest";
import { BUILT_IN_CONDITIONS, conditionsIn, usersOfCondition, withoutCondition } from "./conditions";
import { addThing, blockersOf } from "./things";
import type { Edit, GameTables } from "./types";

const where = (edits: readonly Edit[]) => edits.map(({ file, path }) => `${file} ${path.join(".")}`);

const game: GameTables = {
  enemies: {
    wolf: { attack: { onHit: { condition: "prone", save: "str", dc: 11 }, or: [{ name: "bite", onHit: { condition: "prone", save: "str", dc: 11 } }] } },
    wraith: { conditionImmunities: ["prone", "paralyzed"] },
  },
  races: { elf: { conditionImmunities: ["paralyzed"] } },
  skills: { shove: { effects: [{ do: "condition", condition: "prone", save: "str", dcStat: "str" }] } },
  spells: { lullaby: { effects: [{ do: "condition", condition: "asleep", save: "wis" }] } },
};

describe("conditions in the studio", () => {
  it("a game without its own has the built-in ones; its first one brings them along, with their numbers and names", () => {
    expect(conditionsIn(game)).toEqual(["prone", "paralyzed", "asleep"]);
    const first = addThing(game, [], { table: "conditions", id: "poisoned", names: { en: "Poisoned", es: "Envenenado" }, like: undefined });
    expect(where(first)).toEqual([
      "data/conditions.json poisoned",
      "texts/en.json content.conditions.poisoned",
      "texts/es.json content.conditions.poisoned",
      "data/conditions.json prone",
      "texts/en.json content.conditions.prone",
      "texts/es.json content.conditions.prone",
      "data/conditions.json paralyzed",
      "texts/en.json content.conditions.paralyzed",
      "texts/es.json content.conditions.paralyzed",
      "data/conditions.json asleep",
      "texts/en.json content.conditions.asleep",
      "texts/es.json content.conditions.asleep",
    ]);
    expect(first[0]?.value).toEqual({});
    expect(first[1]?.value).toEqual({ name: "Poisoned" });
    expect(first[3]?.value).toEqual(BUILT_IN_CONDITIONS.prone);
    // Adding Prone itself first: it gets the built-in numbers.
    expect(addThing(game, [], { table: "conditions", id: "prone", names: { en: "Prone" }, like: undefined })[0]?.value).toEqual(BUILT_IN_CONDITIONS.prone);
    // The second one comes alone.
    expect(addThing({ ...game, conditions: { poisoned: {} } }, [], { table: "conditions", id: "charmed", names: { en: "Charmed" }, like: undefined })).toHaveLength(2);
  });

  it("an empty table is a game with no conditions: its first one comes alone", () => {
    expect(conditionsIn({ ...game, conditions: {} })).toEqual([]);
    expect(where(addThing({ ...game, conditions: {} }, [], { table: "conditions", id: "poisoned", names: { en: "Poisoned" }, like: undefined }))).toEqual(["data/conditions.json poisoned", "texts/en.json content.conditions.poisoned"]);
  });

  it("what uses one, and taking it out of attacks and immunities; a shove keeps it until it leaves another", () => {
    expect(usersOfCondition(game, "prone")).toEqual({ enemies: ["wolf", "wraith"], skills: ["shove"], spells: [], races: [] });
    expect(usersOfCondition(game, "paralyzed")).toEqual({ enemies: ["wraith"], skills: [], spells: [], races: ["elf"] });
    // A skill that gives it to its user, and one that needs it.
    const angry: GameTables = { ...game, skills: { rage: { effects: [{ do: "condition", to: "self", condition: "raging" }] }, frenzy: { effects: [{ do: "damage", when: "hit", dice: "2d6", if: "advantage", while: "raging" }] }, aim: { effects: [{ do: "roll", gives: "advantage" }] } } };
    expect(usersOfCondition(angry, "raging").skills).toEqual(["rage", "frenzy"]);
    // A spell of before conditions still leaves Asleep, and keeps it until it leaves another.
    expect(usersOfCondition(game, "asleep").spells).toEqual(["lullaby"]);
    expect(blockersOf(game, "conditions", "asleep")).toEqual([{ why: "leaves", ids: ["lullaby"] }]);
    expect(blockersOf(game, "conditions", "prone")).toEqual([{ why: "shoves", ids: ["shove"] }]);
    const gone = withoutCondition(game, "prone");
    expect(where(gone)).toEqual(["data/enemies.json wraith.conditionImmunities", "data/enemies.json wolf.attack.onHit", "data/enemies.json wolf.attack.or"]);
    expect(gone.map(({ value }) => value)).toEqual([["paralyzed"], null, [{ name: "bite" }]]);
  });
});
