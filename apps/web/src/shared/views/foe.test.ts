import { expect, it } from "vitest";
import { LOCALES, type Locale } from "@/lang";
import { createEnemy } from "@/shared/lib/engine";
import { toFoe } from "./utils";

it("an enemy's texts can be its name alone, or a name with what players read about it", () => {
  const en = LOCALES.en;
  const withAbout = { ...en, content: { ...en.content, enemies: { ...en.content.enemies, orc: { name: "Orc", description: "Medium humanoid. It fights with Greataxe." } } } } as Locale;
  expect(toFoe(withAbout, createEnemy("orc"))).toMatchObject({ name: "Orc", description: "Medium humanoid. It fights with Greataxe." });
  expect(toFoe(en, createEnemy("orc"))).toMatchObject({ name: "Orc" });
  expect(toFoe(en, createEnemy("orc")).description).toBeUndefined();
});
