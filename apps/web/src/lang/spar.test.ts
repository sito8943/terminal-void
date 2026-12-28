import { describe, expect, it } from "vitest";
import type { Enemy, Message } from "@terminal-void/engine";
import { LOCALES } from "./index";
import { formatMessage, resolveName } from "./utils";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { createEnemy } from "@/shared/lib/engine";
import { toFoe } from "@/shared/views";
import { imageOf } from "@/features/battle/components/EnemyScene/utils";

const fighter = (over: object = {}) => ({ ref: "fighter" as const, id: "mage", race: "elf", ...over });
const say = (t: (typeof LOCALES)["en"], message: Message) => formatMessage(t, message, DEFAULT_SETTINGS.dice);

describe("a sparring opponent", () => {
  it("without a name is called by its race and class, as the language writes them", () => {
    expect(resolveName(LOCALES.en, fighter())).toBe("Elf Mage");
    expect(resolveName(LOCALES.en, fighter({ race: undefined }))).toBe("Mage");
    expect(resolveName(LOCALES.es, fighter())).toMatch(/^Elfo\s+Mago$/);
    expect(resolveName(LOCALES.es, fighter({ gender: "female" }))).toMatch(/Maga$/);
  });

  it("says it in both languages", () => {
    const start: Message = { key: "spar.start", params: { enemy: "Robin" }, tone: "warn" };
    const won: Message = { key: "spar.won", params: { enemy: fighter(), xp: 12 }, tone: "good" };
    const lost: Message = { key: "spar.lost", params: { enemy: "Robin" }, tone: "warn" };
    expect(say(LOCALES.en, start)).toContain("Robin");
    expect(say(LOCALES.en, won)).toContain("+12 XP");
    expect(say(LOCALES.es, won)).toContain("+12 XP");
    expect(say(LOCALES.es, lost)).toContain("descansado de nuevo");
    expect(say(LOCALES.en, { ...won, params: { enemy: "Robin", xp: 0 } })).not.toContain("XP");
  });

  it("shows who it is as its description, and shows its race's portrait (its class's without one), else nothing", () => {
    const enemy: Enemy = { ...createEnemy("orc"), id: "spar", hero: { name: "Robin", race: "elf", class: "mage", level: 3 } };
    expect(toFoe(LOCALES.en, enemy)).toMatchObject({ name: "Robin", description: "Elf Mage, level 3" });
    expect(imageOf(enemy)?.src).toMatch(/races\/elf_/);
    expect(imageOf({ ...enemy, hero: { race: "ghost", class: "ghost", level: 3 } })).toBeUndefined();
  });
});
