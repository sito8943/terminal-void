import { describe, expect, it } from "vitest";
import { createCharacter } from "@terminal-void/engine";
import { LOCALES } from "../lang";
import { shopView } from "./shopView";

describe("weapon bonuses on screen", () => {
  it("the shop shows them in both languages", () => {
    const labels = (lang: "en" | "es", cls: "hunter" | "rogue") =>
      shopView(LOCALES[lang], createCharacter("Ada", cls)).options.map((o) => o.label).join("\n");
    expect(labels("en", "hunter")).toMatch(/Crossbow +Damage 1d10, \+1 magic +150 g/);
    expect(labels("es", "rogue")).toMatch(/Hoja sombría +Daño 2d4, \+1 mágica +150 o/);
  });
});
