import { describe, expect, it } from "vitest";
import { CLASSES } from "./data";
import { attackPower, defensePower, maxHp, maxMp, xpToNextLevel } from "./stats";

describe("stats", () => {
  it("xp to next level grows 50 per level", () => {
    expect(xpToNextLevel(1)).toBe(50);
    expect(xpToNextLevel(3)).toBe(150);
  });

  it("truncates multiplier products like Python int()", () => {
    const hunter = CLASSES.hunter; // hp×1.2, mp×0.8, atk×1.2, def×0.4
    expect(maxHp(hunter, 3)).toBe(80 + 12 * 2);
    expect(maxMp(hunter, 3)).toBe(30 + 4 * 2);
    expect(attackPower(hunter, 3)).toBe(11 + 2 * 2);
    expect(defensePower(hunter, 3)).toBe(1);
    expect(attackPower(CLASSES.rogue, 2)).toBe(12 + 3);
  });

  it("level 1 is the base stat", () => {
    expect(maxHp(CLASSES.warrior, 1)).toBe(100);
  });
});
