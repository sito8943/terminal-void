import { expect, it } from "vitest";
import type { Project } from "@/shared/lib";
import { describeBlock, factsOf, portraitsOf, shapeOf } from "./utils";

const project = {
  editing: { data: { classes: { mage: { saves: ["con", "wis"] }, rogue: {} }, enemies: { orc: { skills: ["surge"], spells: ["bolt", "spark"] }, imp: { skills: ["surge"] } }, skills: { surge: { cost: "free", effects: [] }, horde: { class: "mage", level: 2, cost: "action", effects: [] } }, spells: { bolt: { class: "mage", level: 3, cost: 4 }, spark: { class: "mage", cost: 0 } }, genders: { female: {}, male: {} }, races: { human: {}, dwarf: { hpPerLevel: 1, initiative: -1, attackBonus: 0 }, elf: { initiative: 2 } } }, pictures: { races: { dwarf_male: "x.png" } } },
} as unknown as Project;
const name = (id: string) => id;

it("a race shows its bonuses and one portrait per gender", () => {
  expect(shapeOf("races")).toBe("portrait");
  expect(factsOf(project, "races", "human", name)).toEqual([]);
  expect(factsOf(project, "races", "dwarf", name)).toEqual(["+1 HP per level", "−1 initiative"]);
  expect(factsOf(project, "races", "elf", name)).toEqual(["+2 initiative"]);
  expect(portraitsOf(project, "races", "dwarf", name).map(({ pictureId, picture }) => [pictureId, picture])).toEqual([["dwarf_female", undefined], ["dwarf_male", "x.png"]]);
});

it("skills and spells show who has them and what they cost", () => {
  expect(shapeOf("skills")).toBe("row");
  expect(factsOf(project, "skills", "surge", name)).toEqual(["Free", "Enemies: 2"]);
  expect(factsOf(project, "skills", "horde", name)).toEqual(["Action", "mage, level 2"]);
  expect(factsOf(project, "spells", "bolt", name)).toEqual(["mage, level 3", "4 MP"]);
  expect(factsOf(project, "spells", "spark", name)).toEqual(["mage", "Free"]);
  expect([describeBlock({ do: "heal", dice: "1d10", perLevel: 1 }, name), describeBlock({ do: "extraActions", count: 1 }, name), describeBlock({ do: "later" }, name)]).toEqual(["Heals 1d10 + level", "1 more action this turn", "later"]);
});

it("enemies and classes show their spells and good saves", () => {
  expect(factsOf(project, "enemies", "orc", name)).toContain("Spells: 2");
  expect(factsOf(project, "enemies", "imp", name).some((fact) => fact.startsWith("Spells"))).toBe(false);
  expect(factsOf(project, "classes", "mage", name)).toContain("Good saves: Constitution, Wisdom");
  expect(factsOf(project, "classes", "rogue", name).some((fact) => fact.startsWith("Good saves"))).toBe(false);
});
