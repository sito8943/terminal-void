import { describe, expect, it } from "vitest";
import { createCharacter, createEnemy, NO_EFFECTS, type BattlePhase, type Enemy } from "@terminal-void/engine";
import { LOCALES } from "../lang";
import { battleView } from "./battleView";
import { matchCommand, matchOption } from "./utils";

const hero = createCharacter("Ada", "warrior");
const goblin = (number: number, hp = 30) => ({ ...createEnemy("goblin"), number, hp });
const battle = (enemies: Enemy[], heroFirst: boolean): BattlePhase => ({ kind: "battle", enemies, heroFirst, effects: NO_EFFECTS });

describe("battleView", () => {
  it("a single enemy keeps the plain Attack option", () => {
    const view = battleView(LOCALES.en, hero, battle([createEnemy("orc")], false));
    expect(view.options.map((o) => o.label)).toEqual(["Attack", "Skills", "Use potion", "Flee"]);
    expect(view.options[0]?.effect).toEqual({ kind: "action", action: { type: "attack" } });
    expect(view.lines.at(-1)).toBe("Initiative: Orc acts first");
  });

  it("a group: Attack, then the enemy, with a way back", () => {
    const group = battle([goblin(1, 0), createEnemy("wolf"), goblin(2)], false);
    const root = battleView(LOCALES.en, hero, group);
    expect(root.options.map((o) => o.label)).toEqual(["Attack", "Skills", "Use potion", "Flee"]);
    expect(root.options[0]?.effect).toEqual({ kind: "battleMenu", menu: { kind: "attack" } });
    expect(root.lines.at(-1)).toBe("Initiative: the enemies act first");

    const view = battleView(LOCALES.en, hero, group, { kind: "attack" });
    expect(view.lines).toEqual(root.lines); // same text, so the panel isn't typed again
    expect(view.question).toBe("Attack which enemy?");
    expect(view.options.map((o) => o.label)).toEqual(["Wolf (level 1)  HP 70/70", "Goblin 2 (level 1)  HP 30/60", "Back"]);
    expect(matchOption(view.options, "2")).toMatchObject({ echo: "Attack Goblin 2", effect: { action: { type: "attack", target: 2 } } });
    expect(view.options.at(-1)?.effect).toEqual({ kind: "battleMenu", menu: { kind: "root" } });
  });

  it("whole commands work typed from any menu; numbers only pick what is listed", () => {
    const view = battleView(LOCALES.en, hero, battle([createEnemy("wolf"), goblin(2)], false));
    expect(matchCommand(view, "attack")?.effect).toEqual({ kind: "battleMenu", menu: { kind: "attack" } });
    expect(matchCommand(view, "attack goblin 2")?.effect).toEqual({ kind: "action", action: { type: "attack", target: 1 } });
    expect(matchCommand(view, "action surge")?.effect).toEqual({ kind: "battleMenu", menu: { kind: "skill", skill: "action_surge" } });
    expect(matchCommand(view, "action surge wolf")?.effect).toEqual({ kind: "action", action: { type: "skill", skill: "action_surge", target: 0 } });
    expect(matchCommand(view, "7")).toBeUndefined();
    expect(matchCommand(view, "dance")).toBeUndefined();
  });

  it("shows when the boss is gathering power", () => {
    const boss = (bossTurns: number) => battleView(LOCALES.en, hero, { ...battle([createEnemy("lich", 8)], true), effects: { ...NO_EFFECTS, bossTurns } });
    expect(boss(3).lines[1]).toMatch(/^Lich .*\(gathering power\)$/);
    expect(boss(2).lines[1]).not.toMatch(/gathering/);
  });

  it("joins group names in both languages", () => {
    const names = ["A", "B", "C"];
    expect(LOCALES.en.ui.lines.list(names)).toBe("A, B and C");
    expect(LOCALES.es.ui.lines.list(names)).toBe("A, B y C");
    expect(LOCALES.es.ui.lines.list(["A"])).toBe("A");
  });
});
