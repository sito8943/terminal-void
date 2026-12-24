import { describe, expect, it } from "vitest";
import { CLASSES, attackBonus, damageBonus, heroOf, maxHp, maxMp, spellDc, xpToNextLevel } from "./test/helpers";
import { armorClass, halfLevel } from "./stats";

describe("stats", () => {
  it("HP: the whole hit die at level 1, then its average, +2 each level", () => {
    const hp = (cls: keyof typeof CLASSES) => [1, 8, 10].map((level) => maxHp(CLASSES[cls], level));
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

  it("attack: proficiency + ability + class + weapon; damage: ability + weapon", () => {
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
