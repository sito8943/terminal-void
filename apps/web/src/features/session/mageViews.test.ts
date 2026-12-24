import { describe, expect, it } from "vitest";
import { FULL_BUDGET, NO_EFFECTS, type BattlePhase, type Enemy } from "@terminal-void/engine";
import { createCharacter, createEnemy } from "@/shared/lib/engine";
import { LOCALES } from "@/lang";
import { battleView } from "@/features/battle";
import { characterView } from "@/features/hero";
import { spellsView } from "@/features/hero";
import { matchCommand } from "@/shared/views/utils";

const mage = createCharacter("Ada", "mage");
const battle = (enemies: Enemy[], over: Partial<BattlePhase> = {}): BattlePhase => ({
  kind: "battle", enemies, order: ["hero", ...enemies.keys()], budget: FULL_BUDGET, effects: NO_EFFECTS, ...over,
});

describe("mage screens", () => {
  it("Spells → Fire Bolt → enemy; Shield isn't there because it works by itself", () => {
    const group = battle([{ ...createEnemy("wolf"), hp: 0 }, createEnemy("orc"), createEnemy("goblin")]);
    const root = battleView(LOCALES.en, mage, group);
    expect(root.lines[0]).toContain("MP:\u00a04/4");
    expect(root.options.map((o) => o.label)).toEqual(["Spells", "Attack", "Flee", "Turn reactions off", "End turn"]);
    expect(matchCommand(root, "1")?.effect).toEqual({ kind: "battleMenu", menu: { kind: "spells" } });
    expect(matchCommand(root, "attack goblin")?.effect).toEqual({ kind: "action", action: { type: "attack", target: 2 } });

    const spells = battleView(LOCALES.en, mage, group, { kind: "spells" });
    expect(spells.options.map((o) => o.label)).toEqual(["Fire Bolt", "Magic Missile (2 MP)", "Back"]);
    expect(spells.options[0]).toMatchObject({ detail: "attack: 1d10 damage. Fire: stops regeneration for a turn (fire)", effect: { menu: { kind: "spell", spell: "firebolt" } } });

    const targets = battleView(LOCALES.en, mage, group, { kind: "spell", spell: "firebolt" });
    expect(targets.options.map((o) => o.echo ?? o.label)).toEqual(["Fire Bolt Orc", "Fire Bolt Goblin", "Back"]);
    expect(matchCommand(root, "fire bolt goblin")?.effect).toEqual({ kind: "action", action: { type: "cast", spell: "firebolt", target: 2 } });
  });

  it("no spells once the action is spent, and reactions can be turned back on", () => {
    const view = battleView(LOCALES.en, mage, battle([createEnemy("orc")], { budget: { ...FULL_BUDGET, actions: 0 }, effects: { ...NO_EFFECTS, reactions: false } }));
    expect(view.options.map((o) => o.label)).toEqual(["Turn reactions on", "End turn"]);
    expect(view.lines[0]).toMatch(/\(reactions off\)$/);
  });

  it("skips the enemy step with one enemy or without enough MP", () => {
    const cast = { kind: "action", action: { type: "cast", spell: "magic_missile" } };
    expect(battleView(LOCALES.en, mage, battle([createEnemy("orc")]), { kind: "spells" }).options[1]?.effect).toEqual(cast);
    const group = battle([createEnemy("orc"), createEnemy("wolf")]);
    expect(battleView(LOCALES.en, { ...mage, mp: 1 }, group, { kind: "spells" }).options[1]?.effect).toEqual(cast);
  });

  it("Magic Missile asks once per dart, and only the last pick casts it", () => {
    const group = battle([{ ...createEnemy("wolf"), hp: 0 }, createEnemy("orc"), createEnemy("goblin")]);
    const at = (aimed?: number[], t = LOCALES.en) => battleView(t, mage, group, { kind: "spell", spell: "magic_missile", ...(aimed && { aimed }) });
    const names = (v: ReturnType<typeof at>) => v.options.map((o) => o.label.split("  ")[0]);

    expect(at().question).toBe("Magic Missile, 1 of 3: which enemy?");
    expect(names(at())).toEqual(["Orc", "Goblin", "Back"]);
    expect(at().options[1]?.effect).toEqual({ kind: "battleMenu", menu: { kind: "spell", spell: "magic_missile", aimed: [2] } });
    expect(at().options.at(-1)?.effect).toEqual({ kind: "battleMenu", menu: { kind: "spells" } });

    expect(names(at([2]))).toEqual(["The rest at Goblin", "Orc", "Goblin", "Back"]);
    expect(at([2]).options[0]).toMatchObject({ echo: "Magic Missile Goblin ×3", effect: { action: { type: "cast", spell: "magic_missile", target: [2, 2, 2] } } });

    expect(at([2, 2], LOCALES.es).question).toBe("Proyectil mágico, 3 de 3 (ya: Goblin ×2): ¿a qué enemigo?");
    expect(names(at([2, 2]))).toEqual(["Orc", "Goblin", "Back"]);
    expect(at([2, 2]).options[0]).toMatchObject({ echo: "Magic Missile Goblin ×2, Orc", effect: { action: { target: [2, 2, 1] } } });
    expect(at([2, 1]).options.at(-1)?.effect).toMatchObject({ menu: { aimed: [2] } });
  });

  it("typed with one enemy, every dart goes there", () => {
    const view = battleView(LOCALES.en, mage, battle([createEnemy("orc"), createEnemy("goblin")]));
    expect(matchCommand(view, "magic missile goblin")?.effect).toEqual({ kind: "action", action: { type: "cast", spell: "magic_missile", target: 1 } });
  });

  it("Sleep only lists enemies that can sleep", () => {
    const view = battleView(LOCALES.en, { ...mage, level: 2 }, battle([createEnemy("orc"), createEnemy("skeleton")]), { kind: "spell", spell: "sleep" });
    expect(view.options.map((o) => o.echo ?? o.label)).toEqual(["Sleep Orc", "Back"]);
  });

  it("other classes see no MP, no spells and no reaction switch", () => {
    const rogue = createCharacter("Ada", "rogue");
    const text = [battleView(LOCALES.en, rogue, battle([createEnemy("orc")])), characterView(LOCALES.en, rogue)]
      .flatMap((v) => [...v.lines, ...v.options.map((o) => o.label), ...(v.shortcuts ?? []).map((o) => o.label)])
      .join("\n");
    expect(text).not.toMatch(/MP|Spells|Fire Bolt|reactions/);
  });

  it("the character sheet names the spells; their own screen explains them", () => {
    const sheet = characterView(LOCALES.en, mage);
    expect(sheet.lines.at(-1)).toBe("Spells: Fire Bolt, Magic Missile, Shield");
    expect(sheet.options.map((o) => o.label)).toEqual(["Spells", "Back"]);
    const spells = spellsView(LOCALES.es, mage);
    expect(spells.lines[1]).toBe("Descarga de fuego (0 PM): ataque: 1d10 de daño. Fuego: impide regenerarse un turno (fuego)");
    expect(spells.lines.slice(4)).toEqual(["Nivel 2: Dormir", "Nivel 2: Manos ardientes", "Nivel 3: Rayo abrasador", "Nivel 5: Toque vampírico", "Nivel 5: Bola de fuego", "Nivel 5: Relámpago", "Nivel 7: Marchitar", "Nivel 9: Cono de frío"]);
    expect(spells.options[0]?.effect).toEqual({ kind: "go", screen: "character" });
  });
});
