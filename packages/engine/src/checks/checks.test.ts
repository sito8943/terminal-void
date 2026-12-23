import { describe, expect, it } from "vitest";
import { checkBonus, checkChance, rollCheck } from ".";
import { createCharacter } from "../character";
import { d, seq } from "../test/helpers";

const rogue = createCharacter("Ada", "rogue");
const warrior = createCharacter("Ada", "warrior");

describe("skill checks", () => {
  it("the expert class adds 6, the rest 1, and everyone +1 every 3 levels", () => {
    expect([1, 2, 3, 6, 10].map((level) => checkBonus({ ...rogue, level }, "sneak"))).toEqual([6, 6, 7, 8, 9]);
    expect([1, 3, 10].map((level) => checkBonus({ ...warrior, level }, "sneak"))).toEqual([1, 2, 4]);
    expect(checkBonus(createCharacter("Ada", "hunter"), "spot")).toBe(6);
  });

  it("chance of success", () => {
    expect(checkChance(rogue, "sneak")).toBe(0.7);
    expect(checkChance(warrior, "sneak")).toBe(0.45);
    expect(checkChance({ ...rogue, level: 99 }, "sneak")).toBe(1);
  });

  it("Reliable Talent: the rogue never rolls under 10 from level 7", () => {
    const expert = { ...rogue, level: 7 };
    expect(rollCheck(expert, "sneak", seq(d(1)))).toMatchObject({ roll: 10, success: true });
    expect(checkChance(expert, "sneak")).toBe(1);
    expect(rollCheck(expert, "force", seq(d(1))).roll).toBe(1);
  });

  it("succeeds when d20 + bonus reaches the target", () => {
    expect(rollCheck(warrior, "sneak", seq(d(12)))).toEqual({ roll: 12, bonus: 1, target: 13, success: true });
    expect(rollCheck(warrior, "sneak", seq(d(11))).success).toBe(false);
  });
});
