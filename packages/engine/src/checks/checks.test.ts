import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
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
    // Minions don't see well (WIS 8: 9); wolves do (+3: 13).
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

const withChecks = (classes: Record<string, unknown>, races: Record<string, unknown> = {}) => {
  const game = {
    ...TERMINAL_VOID,
    classes: Object.fromEntries(Object.entries(TERMINAL_VOID.classes).map(([id, row]) => [id, { ...row, checks: undefined, ...(classes[id] as object) }])),
    races: Object.fromEntries(Object.entries(TERMINAL_VOID.races ?? {}).map(([id, row]) => [id, { ...row, ...(races[id] as object) }])),
  };
  return { game: game as typeof TERMINAL_VOID, ...createEngine(game as typeof TERMINAL_VOID) };
};

const warriorOf = (engine: ReturnType<typeof createEngine>, raceKey = "human") => engine.createCharacter("Ada", "warrior", raceKey);

describe("proficiency from classes and races", () => {
  it("proficient adds the proficiency once, expert twice; the best of class and race counts", () => {
    // Warrior: DEX 12 (+1), proficiency +2 at level 1.
    const none = withChecks({});
    const proficient = withChecks({ warrior: { checks: { sneak: "proficient" } } });
    const expert = withChecks({ warrior: { checks: { sneak: "expert" } } });
    const race = withChecks({}, { dwarf: { checks: { sneak: "proficient" } } });
    const both = withChecks({ warrior: { checks: { sneak: "proficient" } } }, { dwarf: { checks: { sneak: "expert" } } });
    expect(warriorOf(none).stats.checks).toBeUndefined();
    expect([none, proficient, expert].map((e) => e.checkBonus(warriorOf(e), "sneak"))).toEqual([1, 3, 5]);
    expect(race.checkBonus(warriorOf(race, "dwarf"), "sneak")).toBe(3);
    expect(race.checkBonus(warriorOf(race, "elf"), "sneak")).toBe(2); // the elf: DEX +2, no proficiency
    expect(both.checkBonus(warriorOf(both, "dwarf"), "sneak")).toBe(5);
  });

  it("a subrace's checks merge over its race's, by check", () => {
    const { game } = withChecks({}, { dwarf: { checks: { sneak: "proficient", spot: "proficient" } }, elf: { of: "dwarf", checks: { spot: "expert" } } });
    expect(createEngine(game).raceOf("elf")?.checks).toEqual({ sneak: "proficient", spot: "expert" });
  });

  it("a proficient hero without stats gets checkProficientBonus, or checkBonus if the game has none", () => {
    const rules = { ...TERMINAL_VOID.rules, checkExpertBonus: 6, checkBonus: 1, checkProficientBonus: 3 };
    const plain = { ...TERMINAL_VOID, stats: undefined, rules };
    const proficient = { ...warrior, stats: { ...warrior.stats, checks: { sneak: "proficient" as const } } };
    expect(checkBonusOf(plain, proficient, "sneak")).toBe(3);
    expect(checkBonusOf({ ...plain, rules: { ...rules, checkProficientBonus: undefined } }, proficient, "sneak")).toBe(1);
  });

  it("the old expert of a check still works, unless the class says something else", () => {
    const old = { ...TERMINAL_VOID, checks: { ...TERMINAL_VOID.checks, sneak: { target: 13, stat: "dex", opposedBy: "spot", expert: "warrior" } } };
    const bare = { ...warrior, stats: { ...warrior.stats, checks: undefined } };
    expect(checkBonusOf(old, bare, "sneak")).toBe(5);
    expect(checkBonusOf(old, { ...bare, stats: { ...bare.stats, checks: { sneak: "proficient" } } }, "sneak")).toBe(3);
  });

  it("Reliable Talent works on the checks the hero is proficient in, not on the others", () => {
    const proficient = withChecks({ warrior: { checks: { force: "proficient" } } }, {});
    const level7 = { ...proficient.createCharacter("Ada", "warrior"), level: 7 };
    expect(proficient.rollCheck(level7, "force", seq(d(1))).roll).toBe(1);
    const rogueHero = withChecks({ rogue: { checks: { force: "proficient" } } });
    expect(rogueHero.rollCheck({ ...rogueHero.createCharacter("Ada", "rogue"), level: 7 }, "force", seq(d(1))).roll).toBe(10);
  });
});
