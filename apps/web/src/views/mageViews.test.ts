import { describe, expect, it } from "vitest";
import { createCharacter, createEnemy, NO_EFFECTS, type BattlePhase, type Enemy } from "@terminal-void/engine";
import { LOCALES } from "../lang";
import { battleView } from "./battleView";
import { characterView } from "./characterView";
import { spellsView } from "./spellsView";
import { matchCommand } from "./utils";

const mage = createCharacter("Ada", "mage");
const battle = (enemies: Enemy[], heroFirst: boolean): BattlePhase => ({ kind: "battle", enemies, heroFirst, effects: NO_EFFECTS });

describe("mage screens", () => {
  it("Spells → Firebolt → enemy", () => {
    const group = battle([{ ...createEnemy("wolf"), hp: 0 }, createEnemy("orc"), createEnemy("goblin")], true);
    const root = battleView(LOCALES.en, mage, group);
    expect(root.lines[0]).toContain("MP: 40/40");
    expect(root.options.map((o) => o.label)).toEqual(["Attack", "Spells", "Use potion", "Flee"]);

    const spells = battleView(LOCALES.en, mage, group, { kind: "spells" });
    expect(spells.options.map((o) => o.label)).toEqual(["Firebolt (6 MP)", "Magic Missile (4 MP)", "Shield (6 MP)", "Back"]);
    expect(spells.options[0]).toMatchObject({ detail: "2d8+10 damage to one enemy; never misses. Fire: stops regeneration for a turn", effect: { menu: { kind: "spell", spell: "firebolt" } } });
    expect(spells.options[1]?.effect).toEqual({ kind: "action", action: { type: "cast", spell: "magic_missile" } });

    const targets = battleView(LOCALES.en, mage, group, { kind: "spell", spell: "firebolt" });
    expect(targets.options.map((o) => o.echo ?? o.label)).toEqual(["Firebolt Orc", "Firebolt Goblin", "Back"]);
    expect(matchCommand(root, "firebolt goblin")?.effect).toEqual({ kind: "action", action: { type: "cast", spell: "firebolt", target: 2 } });
  });

  it("skips the enemy step with one enemy or without enough MP", () => {
    const cast = { kind: "action", action: { type: "cast", spell: "firebolt" } };
    expect(battleView(LOCALES.en, mage, battle([createEnemy("orc")], true), { kind: "spells" }).options[0]?.effect).toEqual(cast);
    const group = battle([createEnemy("orc"), createEnemy("wolf")], true);
    expect(battleView(LOCALES.en, { ...mage, mp: 2 }, group, { kind: "spells" }).options[0]?.effect).toEqual(cast);
  });

  it("other classes see no MP and no spells", () => {
    const rogue = createCharacter("Ada", "rogue");
    const text = [battleView(LOCALES.en, rogue, battle([createEnemy("orc")], true)), characterView(LOCALES.en, rogue)]
      .flatMap((v) => [...v.lines, ...v.options.map((o) => o.label), ...(v.shortcuts ?? []).map((o) => o.label)])
      .join("\n");
    expect(text).not.toMatch(/MP|Spells|Firebolt/);
  });

  it("the character sheet names the spells; their own screen explains them", () => {
    const sheet = characterView(LOCALES.en, mage);
    expect(sheet.lines.at(-1)).toBe("Spells: Firebolt, Magic Missile, Shield");
    expect(sheet.options.map((o) => o.label)).toEqual(["Spells", "Back"]);
    expect(sheet.options[0]?.effect).toEqual({ kind: "go", screen: "spells" });
    const spells = spellsView(LOCALES.es, mage);
    expect(spells.lines[1]).toBe("Rayo de fuego (6 PM): 2d8+10 de daño a un enemigo; nunca falla. Fuego: impide regenerarse un turno");
    expect(spells.lines.slice(4)).toEqual(["Nivel 2: Curar", "Nivel 3: Dormir", "Nivel 4: Manos ardientes", "Nivel 5: Cadena de rayos", "Nivel 6: Toque vampírico", "Nivel 7: Bola de fuego", "Nivel 8: Desintegrar"]);
    expect(spells.options[0]?.effect).toEqual({ kind: "go", screen: "character" });
  });
});
