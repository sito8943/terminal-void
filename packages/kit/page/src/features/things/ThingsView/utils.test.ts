import { expect, it } from "vitest";
import type { Project } from "@/shared/lib";
import { describeBlock, factsOf, portraitsOf, shapeOf } from "./utils";

const project = {
  editing: { data: { classes: { mage: { saves: ["con", "wis"] }, rogue: {} }, enemies: { orc: { skills: ["surge"], spells: ["bolt", "spark"], type: "undead" }, imp: { skills: ["surge"] } }, skills: { surge: { cost: "free", effects: [] }, horde: { classes: { mage: 2 }, cost: "action", effects: [] } }, items: { torch: { damage: "1d6", damageType: "fire" } }, spells: { bolt: { classes: { mage: 3 }, cost: 4, damageType: "fire" }, spark: { classes: { mage: 1 }, cost: 0 } }, genders: { female: {}, male: {} }, damageTypes: { fire: {} }, enemyTypes: { undead: { sleepless: true }, beast: {} }, races: { human: {}, dwarf: { hpPerLevel: 1, initiative: -1, attackBonus: 0 }, elf: { initiative: 2 } } }, pictures: { races: { dwarf_male: "x.png" } } },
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
  expect([describeBlock({ do: "heal", dice: "1d10", perLevel: 1 }, name), describeBlock({ do: "extraActions", count: 1 }, name), describeBlock({ do: "cutRoll", dice: "1d6" }, name), describeBlock({ do: "missDamage", stat: "str" }, name), describeBlock({ do: "moreAttacks", count: 2 }, name), describeBlock({ do: "healOnKill", hp: 3, perLevel: 1 }, name), describeBlock({ do: "extraDamage", dice: "1d6", when: "marked", spells: true }, name), describeBlock({ do: "later" }, name)]).toEqual(["Heals 1d10 + level", "1 more action this turn", "Takes 1d6 off an attack roll that hits", "A miss still does the str modifier in damage", "2 more attacks this turn", "3 + level HP back when an enemy falls", "Extra damage 1d6 (against a marked enemy, spells too)", "later"]);
});

it("says the blocks of the class rules in a line", () => {
  const blocks = [
    { do: "heal", perLevel: 5, stat: "wis", upTo: 0.5 },
    { do: "heal", points: true },
    { do: "moreAttacks", count: 1, damage: "1d6" },
    { do: "healOnKill", stat: "cha", perLevel: 1, temporary: true },
    { do: "shapeshift", forms: { "2": "wolf" } },
    { do: "spellBonus", spell: "bolt", stat: "cha" },
    { do: "unarmored", base: 10, stats: ["dex", "wis"] },
    { do: "reduceHit", dice: "1d10", stat: "dex", types: ["slashing"], sendsBack: { dice: "2d6", stat: "dex" } },
    { do: "inspire", dice: "1d6" },
    { do: "quicken" },
    { do: "damage", dice: "1d8", stat: "wis", save: "con", dcStat: "wis" },
  ];
  expect(blocks.map((block) => describeBlock(block, name))).toEqual(["Heals 5 × level + wis modifier, up to 50% of max HP", "Heals from its pool of uses", "1 more attack this turn, unarmed 1d6", "level + cha modifier temporary HP when an enemy falls", "Changes shape: wolf", "cha modifier on each hit of bolt", "Unarmored: 10 + dex + wis", "Takes 1d10 + dex modifier off a hit of slashing, and sends it back: 2d6 + dex modifier", "Keeps 1d6 for a failed attack or save", "The next spell takes the bonus action", "1d8 + wis modifier damage, con save"]);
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
