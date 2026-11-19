import { describe, expect, it } from "vitest";
import { createCharacter, createEnemy, damageOf, gainXp, heal, takeDamage, validateName } from ".";
import { maxHp, maxMp } from "../stats";
import type { Character } from "../types";

const defaultHero = (): Character => ({
  ...createCharacter("Test", "warrior"),
  // default CharacterClass from the Python tests: hp 100, mp 50, multipliers 1.0
  stats: {
    id: "no_class", hp: 100, mp: 50, atk: 10, defense: 5,
    hpMultiplier: 1, mpMultiplier: 1, atkMultiplier: 1, defenseMultiplier: 1,
  },
  hp: 100,
  mp: 50,
});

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
    expect(c.hp).toBe(80);
    expect(c.weapon).toEqual({ id: "bow", damage: 4 });
    expect(c.inventory).toHaveLength(2);
    expect(c.level).toBe(1);
    expect(c.gold).toBe(0);
  });
});

describe("createEnemy", () => {
  it("scales HP and XP reward with level", () => {
    const orc = createEnemy("orc", 3);
    expect(orc.hp).toBe(120 + 15 * 2);
    expect(orc.xpReward).toBe(25 + 50);
    expect(createEnemy("slime").xpReward).toBe(5 + 16);
  });
});

describe("gainXp", () => {
  it("below threshold keeps level", () => {
    const c = gainXp(defaultHero(), 30);
    expect([c.level, c.xp]).toEqual([1, 30]);
  });

  it("exact threshold levels up", () => {
    const c = gainXp(defaultHero(), 50);
    expect([c.level, c.xp]).toEqual([2, 0]);
  });

  it("can level up multiple times", () => {
    const c = gainXp(defaultHero(), 160);
    expect([c.level, c.xp]).toEqual([3, 10]);
  });

  it("adds HP/MP gain without refilling", () => {
    const hero = { ...defaultHero(), hp: 1, mp: 0 };
    const c = gainXp(hero, 50);
    expect(c.hp).toBe(1 + maxHp(hero.stats, 2) - maxHp(hero.stats, 1));
    expect(c.mp).toBe(maxMp(hero.stats, 2) - maxMp(hero.stats, 1));
  });

  it("full HP stays full", () => {
    const c = gainXp(defaultHero(), 50);
    expect(c.hp).toBe(maxHp(c.stats, 2));
  });
});

describe("damage and heal", () => {
  it("damage = attack power + weapon", () => {
    expect(damageOf(createCharacter("Sito", "hunter"))).toBe(15);
  });

  it("HP never goes below 0 or above max", () => {
    const hero = defaultHero();
    expect(takeDamage(hero, 999).hp).toBe(0);
    expect(heal({ ...hero, hp: 90 }, 50).hp).toBe(100);
  });
});
