import { describe, expect, it } from "vitest";
import { createCharacter, createEnemy, NO_EFFECTS, type BattlePhase, type Enemy } from "@terminal-void/engine";
import { LOCALES } from "../lang";
import { battleView } from "./battleView";
import { characterView } from "./characterView";
import { matchOption } from "./utils";

const mage = createCharacter("Ada", "mage");
const battle = (enemies: Enemy[], heroFirst: boolean): BattlePhase => ({ kind: "battle", enemies, heroFirst, effects: NO_EFFECTS });

describe("mage screens", () => {
  it("battle lists spells with their cost, one Firebolt per enemy standing", () => {
    const group = [{ ...createEnemy("wolf"), hp: 0 }, createEnemy("orc"), createEnemy("goblin")];
    const view = battleView(LOCALES.en, mage, battle(group, true));
    expect(view.lines[0]).toContain("MP: 40/40");
    expect(view.options.map((o) => o.label)).toEqual([
      "Attack Orc", "Attack Goblin", "Firebolt Orc (6 MP)", "Firebolt Goblin (6 MP)", "Chain Lightning (12 MP)", "Mend (8 MP)", "Use potion", "Flee",
    ]);
    expect(matchOption(view.options, "firebolt goblin")?.effect).toEqual({ kind: "action", action: { type: "cast", spell: "firebolt", target: 2 } });
  });

  it("other classes see no MP and no spells", () => {
    const rogue = createCharacter("Ada", "rogue");
    const text = [battleView(LOCALES.en, rogue, battle([createEnemy("orc")], true)), characterView(LOCALES.en, rogue)]
      .flatMap((v) => [...v.lines, ...v.options.map((o) => o.label)])
      .join("\n");
    expect(text).not.toMatch(/MP|Spells|Firebolt/);
  });

  it("the character sheet lists spells in both languages", () => {
    expect(characterView(LOCALES.en, mage).lines.at(-1)).toMatch(/^Spells: Firebolt 2d8\+10 \(6 MP\)/);
    expect(characterView(LOCALES.es, mage).lines.at(-1)).toMatch(/^Hechizos: Rayo de fuego 2d8\+10 \(6 PM\)/);
  });
});
