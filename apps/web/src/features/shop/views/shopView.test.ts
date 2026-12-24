import { describe, expect, it } from "vitest";
import { createCharacter } from "@/shared/lib/engine";
import { LOCALES } from "@/lang";
import { shopView } from "./shopView";

const labels = (lang: "en" | "es", cls: "hunter" | "rogue") =>
  shopView(LOCALES[lang], createCharacter("Ada", cls)).options.map((o) => o.label).join("\n");

describe("shop items", () => {
  it("say how many of each you already have (potions and throwables); weapons don't", () => {
    const hero = createCharacter("Ada", "warrior");
    const details = (lang: "en" | "es") => shopView(LOCALES[lang], hero).options.map((o) => o.detail);
    expect(hero.inventory.map((i) => i.id)).toEqual(["potion", "potion"]);
    expect(details("en").slice(0, 4)).toEqual(["You have 2", "You have none", "You have none", undefined]);
    expect(details("es").slice(0, 2)).toEqual(["Tienes 2", "No tienes ninguna"]);
  });
});

describe("weapon bonuses on screen", () => {
  it("the shop shows them in both languages", () => {
    expect(labels("en", "hunter")).toMatch(/Crossbow +Damage 1d10 \(1–10\) piercing, \+1 magic +150 g/);
    expect(labels("es", "rogue")).toMatch(/Hoja sombría +Daño 2d4 \(2–8\) (\w+), \+1 mágica +150 o/);
  });
});
