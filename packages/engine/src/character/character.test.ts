import { describe, expect, it } from "vitest";
import { createCharacter as createIn, takeDamage, validateName } from ".";
import { TERMINAL_VOID } from "../test/terminalVoid";
import { RULES, applyItem, createCharacter, createEnemy, d, flatPotion, gainXp, heal, seq, xpToNextLevel } from "../test/helpers";
import type { Character, Potion } from "../types";

const after = (xp: number) => { const c = gainXp(defaultHero(), xp); return [c.level, c.xp]; };

const defaultHero = (): Character => createCharacter("Test", "warrior");

describe("validateName", () => {
  it.each([
    ["", "error.nameEmpty"],
    ["Al", "error.nameShort"],
    ["R2D2", "error.nameLetters"],
  ])("rejects %j", (name, key) => {
    expect(validateName(name)?.key).toBe(key);
  });

  it("accepts letters and spaces", () => {
    expect(validateName("Sir Sito")).toBeNull();
  });

  it("accepts accented and non-Latin letters", () => {
    expect(validateName("José Núñez")).toBeNull();
    expect(validateName("Zoë")).toBeNull();
  });
});

describe("createCharacter", () => {
  it("starts with full HP, starter weapon and 2 potions", () => {
    const c = createCharacter("Sito", "hunter");
    expect(c.hp).toBe(12);
    expect(c.weapon).toEqual({ id: "bow", type: "weapon", class: "hunter", ranged: true, damage: { count: 1, sides: 6, bonus: 0 }, damageType: "piercing" });
    expect(c.inventory).toHaveLength(2);
    expect(c.level).toBe(1);
    expect(c.gold).toBe(0);
  });

  it("carries its class's and its race's starting items, on top of the game's potions: weapons with the spare ones", () => {
    const game = {
      ...TERMINAL_VOID,
      classes: { ...TERMINAL_VOID.classes, warrior: { ...TERMINAL_VOID.classes.warrior!, startingItems: { holy_water: 2, war_hammer: 1 } } },
      races: { ...TERMINAL_VOID.races, dwarf: { ...TERMINAL_VOID.races!.dwarf!, startingItems: { potion: 1 } }, hill: { id: "hill", of: "dwarf", startingItems: { greater_potion: 1 } } },
    };
    const c = createIn(game, "Ada", "warrior", "hill");
    expect(c.inventory.map(({ id }) => id)).toEqual(["potion", "potion", "holy_water", "holy_water", "potion", "greater_potion"]);
    expect(c.spareWeapons.map(({ id }) => id)).toEqual(["war_hammer"]);
    expect(c.stats).not.toHaveProperty("startingItems");
  });

  it("a game without potions for everyone gives none", () => {
    const { potionItem: _, starterPotions: __, ...game } = TERMINAL_VOID;
    expect(createIn(game, "Ada", "warrior").inventory).toEqual([]);
  });
});

describe("createEnemy", () => {
  it("has the fixed stats of its kind", () => {
    expect(createEnemy("goblin")).toMatchObject({ id: "goblin", hp: 7, maxHp: 7, ac: 12, xpReward: 25 });
    expect(createEnemy("goblin")).not.toHaveProperty("level");
  });
});

describe("gainXp", () => {
  const next = xpToNextLevel(1);

  it("levels up at the exact threshold, as many times as needed", () => {
    expect(after(next - 1)).toEqual([1, next - 1]);
    expect(after(next)).toEqual([2, 0]);
    expect(after(next + xpToNextLevel(2) + 10)).toEqual([3, 10]);
  });

  it("adds HP/MP gain without refilling", () => {
    expect(gainXp({ ...defaultHero(), hp: 1 }, next).hp).toBe(1 + 8);
    const mage = { ...createCharacter("Ada", "mage"), mp: 0 };
    expect(gainXp(mage, next).mp).toBe(2);
  });

  it("stops at the last level", () => {
    expect(gainXp({ ...defaultHero(), level: RULES.maxLevel }, 1e6)).toMatchObject({ level: RULES.maxLevel, xp: 0 });
  });
});

describe("damage and heal", () => {
  it("potions roll their dice and never overheal", () => {
    const hero = { ...defaultHero(), hp: 1 };
    const potion = hero.inventory[0] as Potion; // 2d4+2
    expect(applyItem(hero, potion, seq(0))).toMatchObject({ hpRoll: 4, character: { hp: 5 } });
    expect(applyItem({ ...hero, hp: 10 }, potion, seq(0.99))).toMatchObject({ hpRoll: 10, character: { hp: 12 } });
    expect(applyItem(hero, flatPotion(30), seq(d(1))).hpRoll).toBe(30);
  });

  it("HP never goes below 0 or above max", () => {
    expect(takeDamage(defaultHero(), 999).hp).toBe(0);
    expect(heal({ ...defaultHero(), hp: 9 }, 50).hp).toBe(12);
  });
});
