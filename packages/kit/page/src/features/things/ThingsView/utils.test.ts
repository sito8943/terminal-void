import { expect, it } from "vitest";
import type { Project } from "@/shared/lib";
import { describeBlock, factsOf, portraitsOf, shapeOf } from "./utils";

const project = {
  editing: { data: { classes: { mage: { saves: ["con", "wis"] }, rogue: {} }, enemies: { orc: { skills: ["surge"], spells: ["bolt", "spark"], type: "undead" }, imp: { skills: ["surge"] } }, skills: { surge: { cost: "free", effects: [] }, horde: { classes: { mage: 2 }, cost: "action", effects: [] } }, items: { torch: { damage: "1d6", damageType: "fire" } }, spells: { bolt: { classes: { mage: 3 }, cost: 4, effects: [{ do: "damage", dice: "1d8", damageType: "fire" }] }, spark: { classes: { mage: 1 }, cost: 0 } }, genders: { female: {}, male: {} }, damageTypes: { fire: {} }, enemyTypes: { undead: { sleepless: true }, beast: {} }, races: { human: {}, dwarf: { hpPerLevel: 1, initiative: -1, attackBonus: 0 }, elf: { initiative: 2 } } }, pictures: { races: { dwarf_male: "x.png" } } },
} as unknown as Project;
const name = (id: string) => id;

it("a race shows its bonuses, one portrait for all genders and one for each", () => {
  expect(shapeOf("races")).toBe("portrait");
  expect(factsOf(project, "races", "human", name)).toEqual([]);
  expect(factsOf(project, "races", "dwarf", name)).toEqual(["+1 HP per level", "−1 initiative"]);
  expect(factsOf(project, "races", "elf", name)).toEqual(["+2 initiative"]);
  expect(portraitsOf(project, "races", "dwarf", name).map(({ pictureId, picture }) => [pictureId, picture])).toEqual([["dwarf", undefined], ["dwarf_female", undefined], ["dwarf_male", "x.png"]]);
});

it("skills and spells show who has them and what they cost", () => {
  expect(shapeOf("skills")).toBe("row");
  expect(factsOf(project, "skills", "surge", name)).toEqual(["Free", "Enemies: 2"]);
  expect(factsOf(project, "skills", "horde", name)).toEqual(["Action", "mage (level 2)"]);
  expect(factsOf(project, "spells", "bolt", name)).toEqual(["mage (level 3)", "4 MP", "fire"]);
  expect(factsOf(project, "spells", "spark", name)).toEqual(["mage (level 1)", "Free"]);
  expect([describeBlock({ do: "heal", dice: "1d10", perLevel: 1 }, name), describeBlock({ do: "moreActions", count: 1 }, name), describeBlock({ do: "roll", when: "hurt", dice: "1d6" }, name), describeBlock({ do: "damage", when: "miss", stat: "str" }, name), describeBlock({ do: "moreAttacks", count: 2 }, name), describeBlock({ do: "heal", when: "kill", dice: "3", perLevel: 1 }, name), describeBlock({ do: "damage", when: "hit", dice: "1d6", if: "marked", spells: true }, name), describeBlock({ do: "later" }, name)]).toEqual(["1d10 + level", "+1", "−1d6", "STR", "+2", "3 + level", "1d6, against a marked enemy, spells too", ""]);
});

it("says the blocks of the class rules in a line", () => {
  const blocks = [
    { do: "heal", perLevel: 5, stat: "wis", upTo: 0.5 },
    { do: "heal", points: true },
    { do: "moreAttacks", count: 1, damage: "1d6" },
    { do: "heal", when: "kill", stat: "cha", perLevel: 1, temporary: true },
    { do: "shapeshift", forms: { "2": "wolf" } },
    { do: "damage", when: "hit", spell: "bolt", stat: "cha" },
    { do: "armor", base: 10, stats: ["dex", "wis"] },
    { do: "lessDamage", dice: "1d10", stat: "dex", types: ["slashing"], sendsBack: { dice: "2d6", stat: "dex" } },
    { do: "roll", dice: "1d6" },
    { do: "moreActions", spell: "bonus" },
    { do: "damage", dice: "1d8", stat: "wis", save: "con", dcStat: "wis" },
    { do: "damage", dice: "2d6", damageType: "fire", roll: "attack", hits: 3 },
    { do: "damage", to: "enemies", dice: "3d6", save: "dex", maxTargets: 2 },
    { do: "heal", to: "ally", dice: "2d4", stat: "main" },
    { do: "heal", when: "hit", share: 0.5 },
    { do: "condition", condition: "asleep", save: "wis" },
    { do: "condition", when: "hit", condition: "prone" },
    { do: "runAway", to: "enemies", save: "wis", maxTargets: 2 },
    { do: "condition", condition: "prone", becomes: "asleep", save: "wis" },
    { do: "runAway", when: "hit" },
    { do: "mark", dice: "1d6", damageType: "fire", spells: true },
    { do: "armor", when: "hurt", ac: 5 },
    { do: "armor", when: "hurt", ac: 5, stops: ["bolt"] },
    { do: "armor", ac: 1 },
    { do: "roll", gives: "advantage" },
    { do: "roll", when: "always", critFrom: 19 },
    { do: "roll", when: "always", atLeast: 10 },
    { do: "roll", when: "hurt", gives: "disadvantage" },
    { do: "lessDamage", takes: 0.5 },
    { do: "moreAttacks", when: "always", perAction: 2 },
    { do: "moreAttacks", when: "hit" },
    { do: "condition", condition: "prone", save: ["str", "dex"], dcStat: "str" },
    { do: "damage", when: "hit", dice: "1d6", while: "raging" },
  ];
  expect(blocks.map((block) => describeBlock(block, name))).toEqual(["WIS + 5 × level, up to 50% of max HP", "From its pool of uses", "+1, unarmed 1d6", "CHA + level, temporary", "wolf", "CHA, bolt", "10 + DEX + WIS", "−1d10 + DEX, slashing, sends back 2d6 + DEX", "1d6", "The next spell takes the bonus action", "1d8 + WIS, CON save", "3 × 2d6 fire, attack roll", "3d6, DEX save, 2 at most", "2d4 + main stat", "50% of the damage", "asleep, WIS save", "prone", "WIS save, 2 at most", "prone → asleep, WIS save", "", "+1d6 fire, spells too", "+5", "+5, stops bolt", "+1", "Advantage on the next attack", "From 19", "At least 10", "Disadvantage on its other attacks", "50% of the hit", "2 for each action", "One more, at another enemy", "prone, STR / DEX save", "1d6, while raging"]);
});

it("enemies and classes show their spells and good saves", () => {
  expect(factsOf(project, "enemies", "orc", name)).toContain("Spells: 2");
  expect(factsOf(project, "enemies", "imp", name).some((fact) => fact.startsWith("Spells"))).toBe(false);
  expect(factsOf(project, "classes", "mage", name)).toContain("Good saves: Constitution, Wisdom");
  expect(factsOf(project, "classes", "rogue", name).some((fact) => fact.startsWith("Good saves"))).toBe(false);
});

it("cards show the type of an enemy, the damage type of a weapon, and who uses a damage type", () => {
  expect(factsOf(project, "enemies", "orc", name)[0]).toBe("undead");
  expect(factsOf(project, "enemies", "imp", name)).not.toContain("undead");
  expect(factsOf(project, "items", "torch", name)).toEqual(["1d6 damage", "fire"]);
  expect(factsOf(project, "damageTypes", "fire", name)).toEqual(["Used by 2"]);
  expect(factsOf(project, "enemyTypes", "undead", name)).toEqual(["Enemies: 1", "Never sleeps"]);
  expect(factsOf(project, "enemyTypes", "beast", name)).toEqual(["No enemies"]);
});
