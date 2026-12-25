import { afterEach, describe, expect, it } from "vitest";
import { LOCALES } from "@/lang";
import { createCharacter, createWeapon } from "@/shared/lib/engine";
import { LOOK } from "@/shared/lib/game";
import { boughtView } from "@/features/shop";
import { classView } from "@/features/hero";
import { inventoryView } from "@/features/shop";
import { shopView } from "@/features/shop";
import { heroPortrait } from "@/shared/views/utils";

const shown = (gender: string) => classView(LOCALES.en, "elf", gender).options.map((o) => o.portrait);

const { pictures } = LOOK;
const before = { ...pictures };
afterEach(() => void Object.assign(pictures, before));

describe("pictures of items and classes", () => {
  const hero = { ...createCharacter("Ada", "warrior", "elf", "female"), spareWeapons: [createWeapon("axe")] };

  it("items: in the shop, in the bag and when bought, and only the ones that have one", () => {
    pictures.items = { potion: { src: "potion.webp" }, sword: { src: "sword.webp" }, axe: { src: "axe.webp" } };
    expect(shopView(LOCALES.en, hero).options.map((o) => o.picture)).toEqual(["potion.webp", undefined, undefined, undefined, undefined, "axe.webp", undefined]);
    expect(inventoryView(LOCALES.en, hero).options.map((o) => o.picture)).toEqual(["potion.webp", "potion.webp", "axe.webp", undefined]);
    expect(boughtView(LOCALES.en, hero).portrait).toBe("axe.webp");
  });

  it("classes: the one of the gender, or the one for all", () => {
    pictures.classes = { warrior_female: { src: "w-f.webp" }, warrior: { src: "w.webp" }, mage: { src: "m.webp" } };
    expect(shown("female")).toEqual(["w-f.webp", undefined, undefined, "m.webp", undefined]);
    expect(shown("male")).toEqual(["w.webp", undefined, undefined, "m.webp", undefined]);
  });

  it("the hero has the portrait of their race, or of their class without those", () => {
    pictures.classes = { warrior: { src: "w.webp" } };
    expect(heroPortrait(hero)).toContain("elf_female");
    pictures.races = {};
    expect(heroPortrait(hero)).toBe("w.webp");
  });
});
