import { describe, expect, it } from "vitest";
import { checkBonus as checkBonusOf } from "./utils";
import { TERMINAL_VOID, checkBonus, checkChance, checkFoe, checkTarget, createCharacter, createEnemy, d, rollCheck, seq } from "../test/helpers";

const rogue = createCharacter("Ada", "rogue");
const warrior = createCharacter("Ada", "warrior");

describe("skill checks", () => {
  it("the check's stat, plus twice the proficiency for the expert class", () => {
    // Rogue: DEX 16 → 18 → 20 (its main stat) + 2 × proficiency (2, 3 at 5, 4 at 9).
    expect([1, 3, 4, 5, 8, 10].map((level) => checkBonus({ ...rogue, level }, "sneak"))).toEqual([7, 7, 8, 10, 11, 13]);
    // The warrior's DEX 12, and nothing else.
    expect([1, 10].map((level) => checkBonus({ ...warrior, level }, "sneak"))).toEqual([1, 1]);
    // Hunter: WIS 13 (+1) + 4.
    expect(checkBonus(createCharacter("Ada", "hunter"), "spot")).toBe(5);
  });

  it("without stats, the old rules: the expert adds checkExpertBonus, the rest checkBonus, and +1 every few levels", () => {
    const rules = { ...TERMINAL_VOID.rules, checkExpertBonus: 6, checkBonus: 1, checkLevelsPerBonus: 3 };
    const plain = { ...TERMINAL_VOID, stats: undefined, rules };
    expect([1, 3, 10].map((level) => checkBonusOf(plain, { ...rogue, level }, "sneak"))).toEqual([6, 7, 9]);
    expect([1, 3, 10].map((level) => checkBonusOf(plain, { ...warrior, level }, "sneak"))).toEqual([1, 2, 4]);
  });

  it("chance of success", () => {
    expect(checkChance(rogue, "sneak")).toBe(0.75);
    expect(checkChance(warrior, "sneak")).toBe(0.45);
    expect(checkChance({ ...rogue, level: 99 }, "sneak")).toBe(1);
  });

  it("sneak and spot go against the best of the enemies: 10 + their bonus, their own or their stat's", () => {
    const goblin = createEnemy("goblin");
    const wolf = createEnemy("wolf");
    // Goblins don't see well (WIS 8: 9); wolves do (+3: 13).
    expect([checkTarget("sneak", [goblin]), checkTarget("sneak", [goblin, wolf])]).toEqual([9, 13]);
    expect(checkFoe("sneak", [goblin, wolf])).toBe(1);
    // A goblin hides well (+6: spotting its ambush needs 16).
    expect(checkTarget("spot", [goblin])).toBe(16);
    expect(rollCheck(warrior, "sneak", seq(d(8)), [goblin])).toEqual({ roll: 8, bonus: 1, target: 9, success: true });
    expect(checkChance(warrior, "sneak", [wolf])).toBe(0.45);
    // No enemies, or a check nobody opposes: its own target.
    expect([checkTarget("sneak"), checkTarget("force", [wolf]), checkFoe("force", [wolf])]).toEqual([13, 13, undefined]);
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
