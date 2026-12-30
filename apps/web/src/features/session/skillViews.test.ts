import { describe, expect, it } from "vitest";
import { FULL_BUDGET, NO_EFFECTS, type BattlePhase } from "@terminal-void/engine";
import { createCharacter, createEnemy, createGame } from "@/shared/lib/engine";
import { LOCALES } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import { battleView } from "@/features/battle";
import { buildView } from "./buildView";
import { characterView } from "@/features/hero";
import { matchCommand } from "@/shared/views/utils";

const battle = (over: Partial<BattlePhase> = {}): BattlePhase => ({
  kind: "battle", enemies: [createEnemy("orc"), createEnemy("wolf")], order: ["hero", 0, 1], budget: FULL_BUDGET, effects: NO_EFFECTS, ...over,
});
const labels = (cls: "warrior" | "hunter" | "rogue", level: number, b = battle()) =>
  battleView(LOCALES.en, { ...createCharacter("Ada", cls), level }, b, { kind: "skills" }).options.map((o) => o.label);

const SRD_ATTRIBUTION =
  "This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.";

describe("skills on screen", () => {
  it("Skills → Hunter's Mark → enemy", () => {
    const hunter = createCharacter("Ada", "hunter");
    expect(labels("hunter", 1)).toEqual(["Hunter's Mark", "Back"]);
    const targets = battleView(LOCALES.en, hunter, battle(), { kind: "skill", skill: "hunters_mark" });
    expect(targets.question).toBe("Hunter's Mark: which enemy?");
    expect(targets.options.map((o) => o.echo ?? o.label)).toEqual(["Hunter's Mark Orc", "Hunter's Mark Wolf", "Back"]);
  });

  it("only the ones that can be used now; passive ones and reactions never", () => {
    expect(labels("rogue", 7)).toEqual(["Hide", "Steady Aim", "Back"]);
    expect(labels("rogue", 7, battle({ budget: { ...FULL_BUDGET, actions: 0 } }))).toEqual(["Hide", "Back"]);
    expect(labels("warrior", 5)).toEqual(["Second Wind (2 left)", "Shove", "Action Surge (1 left)", "Back"]);
    const spent = battle({ effects: { ...NO_EFFECTS, used: { action_surge: 1 } }, budget: { ...FULL_BUDGET, bonus: false } });
    expect(battleView(LOCALES.en, { ...createCharacter("Ada", "warrior"), level: 5 }, spent).options.map((o) => o.label)).not.toContain("Skills");
  });

  it("shows who is hidden, marked and asleep", () => {
    const view = battleView(LOCALES.es, createCharacter("Ada", "hunter"), battle({ effects: { ...NO_EFFECTS, hidden: true, marked: 1, conditions: { 1: ["asleep"] } } }));
    expect(view.lines[0]).toMatch(/\(en las sombras\)$/);
    expect(view.foes?.[1]?.notes).toEqual(["marcado", "dormido"]);
  });

  it("the character sheet doesn't list the skills; their own screen explains them, and what is still to learn", () => {
    const rogue = createCharacter("Ada", "rogue");
    const sheet = characterView(LOCALES.en, rogue);
    expect(sheet.lines.some((line) => line.includes("Sneak Attack"))).toBe(false);
    expect(sheet.lines).toEqual(expect.arrayContaining(["Attack: +5", "Armor 14", "XP: 0/100"]));
    expect(sheet.lines).toContain("Stats: STR 8 (−1) · DEX 16 (+3) · CON 14 (+2) · INT 12 (+1) · WIS 10 (+0) · CHA 13 (+1)");
    expect(characterView(LOCALES.es, rogue).lines).toContain("Estadísticas: FUE 8 (−1) · DES 16 (+3) · CON 14 (+2) · INT 12 (+1) · SAB 10 (+0) · CAR 13 (+1)");
    expect(characterView(LOCALES.en, { ...createCharacter("Ada", "warrior"), level: 20 }).lines).toEqual(expect.arrayContaining(["Attack: +11, 2 attacks per turn", "XP: last level"]));
    const skills = buildView(LOCALES.en, { ...createGame(), character: rogue }, SCREENS.skills, DEFAULT_SETTINGS.dice);
    expect(skills.lines[0]).toMatch(/^Sneak Attack: by itself/);
    expect(skills.lines.slice(2)).toEqual(["Level 2: Hide", "Level 5: Uncanny Dodge", "Level 7: Reliable Talent"]);
    expect(matchCommand(skills, "back")?.effect).toEqual({ kind: "go", screen: "character" });
  });

  it("credits show the SRD attribution in every language", () => {
    for (const t of Object.values(LOCALES)) expect(buildView(t, createGame(), SCREENS.credits, DEFAULT_SETTINGS.dice).lines).toEqual([SRD_ATTRIBUTION]);
  });
});

describe("dice details", () => {
  const { messages } = LOCALES.en;
  const attack = { attacker: "Ada", target: "Orc", roll: 14, other: 0, advantage: 0, bonus: 5, ac: 13, crit: 20 };

  it("an attack shows the roll, the armor and the damage", () => {
    const hit = messages["battle.hit"]({ ...attack, damage: 8, plus: 3, dice: "1d8", diceRoll: 5 }, DEFAULT_SETTINGS.dice, {});
    expect(hit).toContain("🎲 14 + 5 = 19 vs armor 13 · 1d8=5 + 3");
    expect(messages["battle.miss"]({ ...attack, roll: 3, other: 9, advantage: -1 }, DEFAULT_SETTINGS.dice)).toContain("3 + 5 = 8 (disadvantage: 3, 9) vs armor 13");
    expect(messages["battle.hit"]({ ...attack, damage: 8, plus: 3, dice: "1d8", diceRoll: 5 }, { ...DEFAULT_SETTINGS.dice, attack: false, damage: false }, {})).toBe("Ada hits Orc for 8 damage.");
  });

  it("a named attack says what the enemy hits with, in each language", () => {
    const quiet = { ...DEFAULT_SETTINGS.dice, attack: false, damage: false };
    const bite = { ...attack, attacker: "Wolf", target: "Ada", damage: 5, plus: 0, dice: "2d4", diceRoll: 5 };
    expect(messages["battle.hit"]({ ...bite, weapon: "Bite" }, quiet, {})).toBe("Wolf hits Ada with its Bite for 5 damage.");
    expect(messages["battle.miss"]({ ...attack, attacker: "Wolf", target: "Ada", weapon: "Bite" }, quiet)).toBe("Wolf misses Ada with its Bite.");
    expect(LOCALES.es.messages["battle.crit"]({ ...bite, attacker: "Lobo", weapon: "Mordisco" }, quiet, {})).toBe("¡Golpe crítico! Lobo golpea a Ada con su Mordisco: 5 de daño.");
  });

  it("a save shows what the enemy needed", () => {
    expect(messages["battle.spell.half"]({ target: "Orc", damage: 4, roll: 12, bonus: 1, dc: 13, dice: "3d6", diceRoll: 9 }, DEFAULT_SETTINGS.dice)).toContain("save 🎲 12 + 1 = 13 (resists on 13+)");
  });
});
