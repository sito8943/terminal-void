import { expect, it } from "vitest";
import { LOCALES } from "@/lang";
import { raceDefenses } from "./utils";

it("says what damage types and healing do to a race, and nothing for a plain one", () => {
  const race = { id: "revenant", weak: ["holy"], resists: ["dark", "cold"], immune: [], healing: 0.5 };
  expect(raceDefenses(LOCALES.en, race)).toEqual(["weak to holy", "resists dark, cold", "50% of any healing"]);
  expect(raceDefenses(LOCALES.es, race)[0]).toBe("débil a sagrado");
  expect(raceDefenses(LOCALES.en, { id: "elf", initiative: 2, healing: 1 })).toEqual([]);
  expect(raceDefenses(LOCALES.en, { id: "elf", regeneratesHp: 0.05, regeneratesMp: 0.07 })).toEqual(["5% of its HP back each turn in battle", "7% of its MP back each turn in battle"]);
  expect(raceDefenses(LOCALES.en, { id: "dark_elf", resists: { dark: 20 }, weak: { holy: 50 } })).toEqual(["weak to holy (50%)", "resists dark (20%)"]);
});
