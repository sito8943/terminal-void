import { describe, expect, it } from "vitest";
import { CLASSES, TERMINAL_VOID, attackBonus, createEnemy, damageBonus, heroOf, maxHp, maxMp, spellDc, xpToNextLevel } from "./test/helpers";
import { armorClass, enemySave, halfLevel, heroSave, mainBonus, statScore } from "./stats";

const hp = (cls: keyof typeof CLASSES) => [1, 8, 10].map((level) => maxHp(CLASSES[cls], level));

describe("stats", () => {
  it("HP: the whole hit die at level 1, then its average, +2 each level", () => {
    expect(hp("warrior")).toEqual([12, 68, 84]);
    expect(hp("rogue")).toEqual([10, 59, 73]);
    expect(hp("mage")).toEqual([8, 50, 62]);
  });

  it("only casters have MP", () => {
    expect([1, 5, 20].map((level) => maxMp(CLASSES.mage, level))).toEqual([4, 27, 133]);
    expect(maxMp(CLASSES.warrior, 20)).toBe(0);
  });

  it("a third of the SRD's XP, and none after the last level", () => {
    expect([1, 2, 3, 4].map(xpToNextLevel)).toEqual([100, 200, 600, 1267]);
    expect(xpToNextLevel(20)).toBe(Infinity);
  });

  it("attack: proficiency + stat + class + weapon; damage: stat + weapon", () => {
    expect([1, 4, 5, 8, 9].map((level) => attackBonus(heroOf("warrior", level)))).toEqual([5, 6, 7, 8, 9]);
    expect(attackBonus(heroOf("hunter", 1))).toBe(7);
    const armed = heroOf("warrior", 1, { weapon: { id: "test", type: "weapon" as const, damage: { count: 1, sides: 6, bonus: 0 }, bonus: 2 } });
    expect([attackBonus(armed), damageBonus(armed)]).toEqual([7, 5]);
  });

  it("AC and spell save", () => {
    expect([1, 4, 5, 8].map((level) => armorClass(heroOf("rogue", level)))).toEqual([14, 15, 16, 17]);
    expect([1, 8].map((level) => spellDc(heroOf("mage", level)))).toEqual([13, 16]);
  });

  it("dice that grow every two levels", () => {
    expect([1, 2, 3, 8].map(halfLevel)).toEqual([1, 1, 2, 4]);
  });
});

describe("saves", () => {
  it("a hero's: the modifier of the stat, plus proficiency in the class's good saves", () => {
    const warrior = heroOf("warrior", 1);
    // CON 14 (+2) + proficiency 2; WIS 10 (+0); STR 16 (+3).
    expect([heroSave(TERMINAL_VOID, warrior, "con"), heroSave(TERMINAL_VOID, warrior, "wis"), heroSave(TERMINAL_VOID, warrior, "str")]).toEqual([4, 0, 3]);
    expect(heroSave(TERMINAL_VOID, heroOf("warrior", 5), "con")).toBe(5);
    // Without stats, the class's ability bonus stands in.
    expect(heroSave({ ...TERMINAL_VOID, stats: undefined, rules: { ...TERMINAL_VOID.rules, abilityBonus: [[1, 3]] } }, warrior, "wis")).toBe(3);
  });

  it("an enemy's: the modifier of its score, plus the proficiency of its CR in the saves it is good at", () => {
    const troll = createEnemy("troll");
    expect([enemySave(TERMINAL_VOID, troll, "con"), enemySave(TERMINAL_VOID, troll, "wis"), enemySave(TERMINAL_VOID, troll, "luck")]).toEqual([5, -1, 0]);
    // A troll is CR 5: proficiency +3.
    expect(enemySave(TERMINAL_VOID, { ...troll, saves: ["wis"] }, "wis")).toBe(2);
  });
});

describe("the main stat", () => {
  it("goes on weapon attacks, damage and spells, and grows by 2 at the levels of rules.statIncreases, up to 20", () => {
    // Warrior STR 16: +3; 18 at level 4 (+4); 20 at level 8 (+5), and no more.
    expect([1, 4, 8, 20].map((level) => statScore(TERMINAL_VOID, heroOf("warrior", level), "str"))).toEqual([16, 18, 20, 20]);
    expect([1, 4, 8].map((level) => mainBonus(TERMINAL_VOID, heroOf("warrior", level)))).toEqual([3, 4, 5]);
    // Other stats don't grow.
    expect(statScore(TERMINAL_VOID, heroOf("warrior", 20), "dex")).toBe(12);
    // The mage's is INT: its spells and its staff.
    expect(mainBonus(TERMINAL_VOID, heroOf("mage", 1))).toBe(3);
    // A score above 20 stays as it is.
    const strong = { ...heroOf("warrior", 8), stats: { ...heroOf("warrior", 8).stats, stats: { str: 22 } } };
    expect(statScore(TERMINAL_VOID, strong, "str")).toBe(22);
  });
});
