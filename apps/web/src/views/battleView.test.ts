import { describe, expect, it } from "vitest";
import { createCharacter, createEnemy, NO_EFFECTS, type BattlePhase, type Enemy } from "@terminal-void/engine";
import { LOCALES } from "../lang";
import { battleView } from "./battleView";
import { matchOption } from "./utils";

const hero = createCharacter("Ada", "warrior");
const goblin = (number: number, hp = 30) => ({ ...createEnemy("goblin"), number, hp });
const battle = (enemies: Enemy[], heroFirst: boolean): BattlePhase => ({ kind: "battle", enemies, heroFirst, effects: NO_EFFECTS });

describe("battleView", () => {
  it("a single enemy keeps the plain Attack option", () => {
    const view = battleView(LOCALES.en, hero, battle([createEnemy("orc")], false));
    expect(view.options.map((o) => o.label)).toEqual(["Attack", "Action Surge", "Use potion", "Flee"].map((l) => expect.stringMatching(new RegExp(l, "i"))));
    expect(view.lines.at(-1)).toBe("Initiative: Orc acts first");
  });

  it("a group gets one option per enemy standing, typed or tapped", () => {
    const view = battleView(LOCALES.en, hero, battle([goblin(1, 0), createEnemy("wolf"), goblin(2)], false));
    expect(view.options.slice(0, 2).map((o) => o.label)).toEqual(["Attack Wolf", "Attack Goblin 2"]);
    expect(matchOption(view.options, "attack goblin 2")?.effect).toEqual({ kind: "action", action: { type: "attack", target: 2 } });
    expect(view.lines.at(-1)).toBe("Initiative: the enemies act first");
  });

  it("joins group names in both languages", () => {
    const names = ["A", "B", "C"];
    expect(LOCALES.en.ui.lines.list(names)).toBe("A, B and C");
    expect(LOCALES.es.ui.lines.list(names)).toBe("A, B y C");
    expect(LOCALES.es.ui.lines.list(["A"])).toBe("A");
  });
});
