import { describe, expect, it } from "vitest";
import { createCharacter } from "@terminal-void/engine";
import { LOCALES } from "../lang";
import { characterView } from "./characterView";
import { shopView } from "./shopView";

describe("weapon bonuses on screen", () => {
  it("the shop shows them in both languages", () => {
    const labels = (lang: "en" | "es", cls: "hunter" | "rogue") =>
      shopView(LOCALES[lang], createCharacter("Ada", cls)).options.map((o) => o.label).join("\n");
    expect(labels("en", "hunter")).toMatch(/Longbow +Damage 2d6\+4, crit 17\+ +80 g/);
    expect(labels("es", "rogue")).toMatch(/Dagas gemelas +Daño 2d4\+2, \+5 DEF +80 o/);
  });

  it("the character sheet adds the weapon's DEF", () => {
    expect(characterView(LOCALES.en, createCharacter("Ada", "rogue")).lines.join("\n")).toMatch(/DEF: 4\b/);
  });
});
