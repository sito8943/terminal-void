import { describe, expect, it } from "vitest";
import { createCharacter, createEnemy, createGame, NO_EFFECTS, type BattlePhase } from "@terminal-void/engine";
import { LOCALES } from "../lang";
import { SCREENS } from "../lib/screens";
import { DEFAULT_SETTINGS } from "../lib/settings";
import { battleView } from "./battleView";
import { buildView } from "./buildView";
import { characterView } from "./characterView";
import { SRD_ATTRIBUTION } from "./constants";
import { matchCommand } from "./utils";

const battle = (over: Partial<BattlePhase> = {}): BattlePhase => ({
  kind: "battle", enemies: [createEnemy("orc"), createEnemy("wolf")], heroFirst: true, effects: NO_EFFECTS, ...over,
});
const labels = (cls: "warrior" | "hunter" | "rogue", b: BattlePhase, lang: "en" | "es" = "en") =>
  battleView(LOCALES[lang], createCharacter("Ada", cls), b, { kind: "skills" }).options.map((o) => o.label);

describe("skills on screen", () => {
  it("Skills → Hunter's Mark → enemy; Volley needs no enemy", () => {
    const hunter = createCharacter("Ada", "hunter");
    const skills = battleView(LOCALES.en, hunter, battle(), { kind: "skills" });
    expect(skills.options.map((o) => o.label)).toEqual(["Hunter's Mark (1 left)", "Volley (1 left)", "Back"]);
    expect(skills.options[1]).toMatchObject({ echo: "Volley", detail: "shoot every enemy at 80% damage", effect: { action: { type: "skill", skill: "volley" } } });
    const targets = battleView(LOCALES.en, hunter, battle(), { kind: "skill", skill: "hunters_mark" });
    expect(targets.question).toBe("Hunter's Mark: which enemy?");
    expect(targets.options.map((o) => o.echo ?? o.label)).toEqual(["Hunter's Mark Orc", "Hunter's Mark Wolf", "Back"]);
    expect(matchCommand(skills, "hunter's mark wolf")?.effect).toEqual({ kind: "action", action: { type: "skill", skill: "hunters_mark", target: 1 } });
  });

  it("no Skills option when none can be used", () => {
    const spent = battle({ effects: { ...NO_EFFECTS, used: { action_surge: 1 } } });
    expect(battleView(LOCALES.en, createCharacter("Ada", "warrior"), spent).options.map((o) => o.label)).toEqual(["Attack", "Use potion", "Flee"]);
  });

  it("skills that can't be used now are not offered", () => {
    expect(labels("rogue", battle({ heroFirst: false })).join()).not.toMatch(/Sneak/);
    expect(labels("rogue", battle({ heroFirst: false, effects: { ...NO_EFFECTS, hidden: true } })).join()).toMatch(/Sneak Attack \(2 left\)/);
    expect(labels("hunter", battle({ effects: { ...NO_EFFECTS, used: { volley: 1 } } })).join()).not.toMatch(/Volley/);
    expect(labels("warrior", battle()).join()).not.toMatch(/Second Wind/); // full HP
  });

  it("shows who is hidden and who is marked", () => {
    const view = battleView(LOCALES.es, createCharacter("Ada", "hunter"), battle({ effects: { ...NO_EFFECTS, hidden: true, marked: 1, asleep: { 1: 2 } } }));
    expect(view.lines[0]).toMatch(/\(oculto\)$/);
    expect(view.lines[2]).toMatch(/Lobo.*\(marcado, dormido\)$/);
  });

  it("the character sheet names the skills; their own screen explains them", () => {
    const rogue = createCharacter("Ada", "rogue");
    const sheet = characterView(LOCALES.en, rogue);
    expect(sheet.lines.at(-1)).toBe("Skills: Sneak Attack, Hide");
    expect(sheet.options.map((o) => o.label)).toEqual(["Skills", "Back"]);
    const skills = buildView(LOCALES.en, { ...createGame(), character: rogue }, SCREENS.skills, DEFAULT_SETTINGS.dice);
    expect(skills.lines[0]).toMatch(/^Sneak Attack \(2 per battle\): extra damage/);
    expect(skills.options[0]?.effect).toEqual({ kind: "go", screen: "character" });
  });

  it("skills aimed at hurt enemies only list those", () => {
    const hunter = { ...createCharacter("Ada", "hunter"), level: 3 };
    const wolf = createEnemy("wolf");
    const view = battleView(LOCALES.en, hunter, battle({ enemies: [createEnemy("orc"), { ...wolf, hp: 5 }] }), { kind: "skill", skill: "colossus_slayer" });
    expect(view.options.map((o) => o.echo ?? o.label)).toEqual(["Colossus Slayer Wolf", "Back"]);
    expect(battleView(LOCALES.en, hunter, battle(), { kind: "skills" }).options.map((o) => o.label).join()).not.toMatch(/Colossus/);
  });

  it("the skills screen lists what is still to learn; passive skills stay out of battle", () => {
    const warrior = { ...createCharacter("Ada", "warrior"), level: 5 };
    expect(buildView(LOCALES.en, { ...createGame(), character: warrior }, SCREENS.skills, DEFAULT_SETTINGS.dice).lines.at(-1)).toBe("Level 8: Indomitable");
    const view = battleView(LOCALES.en, { ...warrior, level: 8 }, battle(), { kind: "skills" });
    expect(view.options.map((o) => o.label)).toEqual(["Second Wind (1 left)", "Action Surge (1 left)", "Cleave (2 left)", "Reckless Attack (2 left)", "Back"]);
  });

  it("credits show the SRD attribution in every language", () => {
    for (const t of Object.values(LOCALES)) expect(buildView(t, createGame(), SCREENS.credits, DEFAULT_SETTINGS.dice).lines).toEqual([SRD_ATTRIBUTION]);
  });
});
