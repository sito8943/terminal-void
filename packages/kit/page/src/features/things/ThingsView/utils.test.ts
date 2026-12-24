import { expect, it } from "vitest";
import type { Project } from "@/shared/lib";
import { factsOf, portraitsOf, shapeOf } from "./utils";

const project = {
  editing: { data: { genders: { female: {}, male: {} }, races: { human: {}, dwarf: { hpPerLevel: 1, initiative: -1, attackBonus: 0 }, elf: { initiative: 2 } } }, pictures: { races: { dwarf_male: "x.png" } } },
} as unknown as Project;
const name = (id: string) => id;

it("a race shows its bonuses and one portrait per gender", () => {
  expect(shapeOf("races")).toBe("portrait");
  expect(factsOf(project, "races", "human", name)).toEqual([]);
  expect(factsOf(project, "races", "dwarf", name)).toEqual(["+1 HP per level", "−1 initiative"]);
  expect(factsOf(project, "races", "elf", name)).toEqual(["+2 initiative"]);
  expect(portraitsOf(project, "races", "dwarf", name).map(({ pictureId, picture }) => [pictureId, picture])).toEqual([["dwarf_female", undefined], ["dwarf_male", "x.png"]]);
});
