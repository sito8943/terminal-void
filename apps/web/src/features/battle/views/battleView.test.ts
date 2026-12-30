import { describe, expect, it } from "vitest";
import { FULL_BUDGET, NO_EFFECTS, type BattlePhase, type Enemy } from "@terminal-void/engine";
import { createCharacter, createEnemy } from "@/shared/lib/engine";
import { LOCALES } from "@/lang";
import { battleView } from "./battleView";
import { matchCommand, matchOption } from "@/shared/views/utils";

const labelsFor = (orders: Parameters<typeof battleView>[4]) =>
  battleView(LOCALES.en, hurt, battle([createEnemy("orc")]), undefined, orders).options.map((o) => o.label);

const hero = createCharacter("Ada", "warrior");
const hurt = { ...hero, hp: 3 };
const goblin = (number: number, hp = 10) => ({ ...createEnemy("goblin"), number, hp });
const battle = (enemies: Enemy[], over: Partial<BattlePhase> = {}): BattlePhase => ({
  kind: "battle", enemies, order: ["hero", ...enemies.keys()], budget: FULL_BUDGET, effects: NO_EFFECTS, ...over,
});
const labels = (c: typeof hero, b: BattlePhase) => battleView(LOCALES.en, c, b).options.map((o) => o.label);

describe("battleView", () => {
  it("says who is prone or paralyzed, in each language", () => {
    const effects = { ...NO_EFFECTS, heroConditions: ["paralyzed"] as const, conditions: { 0: ["prone"] as const } };
    const view = battleView(LOCALES.en, hero, battle([createEnemy("orc")], { effects }));
    expect(view.lines[0]).toBe("Ada  HP 12/12   Armor 17   (paralyzed)");
    expect(view.foes?.[0]?.notes).toEqual(["prone"]);
    expect(battleView(LOCALES.es, hero, battle([createEnemy("orc")], { effects })).foes?.[0]?.notes).toEqual(["derribado"]);
  });

  it("says what the hero keeps for the battle, and the armor and attacks of their form", () => {
    const effects = { ...NO_EFFECTS, tempHp: 4, inspired: { by: { ref: "skill" as const, id: "x" }, dice: { count: 1, sides: 6, bonus: 0 } }, form: "wolf" };
    const wolf = createEnemy("wolf");
    const line = battleView(LOCALES.en, hero, battle([createEnemy("orc")], { effects })).lines[0];
    expect(line).toBe(`Ada  HP 12/12   Armor ${wolf.ac}   (as Wolf, +4 temporary HP, inspired: 1d6)`);
    expect(battleView(LOCALES.es, hero, battle([createEnemy("orc")], { effects })).lines[0]).toContain("+4 PV temporales");
  });

  it("counts the strikes a skill gave as attacks", () => {
    const unarmed = { count: 2, damage: { count: 1, sides: 6, bonus: 0 } };
    const view = battleView(LOCALES.en, hero, battle([createEnemy("orc")], { budget: { ...FULL_BUDGET, actions: 0, unarmed } }));
    expect(view.options[0]?.label).toBe("Attack (2 left)");
  });

  it("a single enemy keeps the plain Attack option", () => {
    const view = battleView(LOCALES.en, hero, battle([createEnemy("orc")], { order: [0, "hero"] }));
    expect(view.options.map((o) => o.label)).toEqual(["Attack", "Skills", "Flee", "End turn"]);
    expect(view.options[0]?.effect).toEqual({ kind: "action", action: { type: "attack" } });
    expect(view.lines).toEqual(["Ada  HP 12/12   Armor 17", "Turns: Orc → Ada", "Left this turn: action, bonus action"]);
  });

  it("only lists what is left this turn", () => {
    const orc = [createEnemy("orc")];
    expect(labels(hurt, battle(orc))).toEqual(["Attack", "Skills", "Use Potion", "Flee", "End turn"]);
    expect(labels(hurt, battle(orc, { budget: { ...FULL_BUDGET, bonus: false } }))).toEqual(["Attack", "Flee", "End turn"]);
    expect(labels(hurt, battle(orc, { budget: { ...FULL_BUDGET, actions: 0 } }))).toEqual(["Skills", "Use Potion", "End turn"]);
    const veteran = { ...hero, level: 5, hp: 44 };
    expect(labels(veteran, battle(orc))[0]).toBe("Attack (2 left)");
    const midway = battle(orc, { budget: { ...FULL_BUDGET, actions: 0, attacks: 1 } });
    expect(labels(veteran, midway)).toEqual(["Attack", "Skills", "End turn"]);
    expect(battleView(LOCALES.es, veteran, midway).lines.at(-1)).toBe("Te queda este turno: 1 ataque, acción adicional");
  });

  it("a class the game doesn't list keeps the usual order; a partial list only moves those to the front", () => {
    const usual = ["Attack", "Skills", "Use Potion", "Flee", "End turn"];
    expect(labelsFor({ mage: ["spells", "attack"] })).toEqual(usual);
    expect(labelsFor(undefined)).toEqual(usual);
    // The hero has no spells or reactions: listing them adds nothing.
    expect(labelsFor({ warrior: ["spells", "potions", "reactions", "potions"] })).toEqual(["Use Potion", "Attack", "Skills", "Flee", "End turn"]);
    expect(labelsFor({ warrior: ["endTurn", "flee"] })).toEqual(["End turn", "Flee", "Attack", "Skills", "Use Potion"]);
  });

  it("enemies of the same kind in a row are named once in the turn order", () => {
    const four = [goblin(1), goblin(2), goblin(3), createEnemy("wolf"), goblin(4)];
    const turns = (order: BattlePhase["order"], group = four) => battleView(LOCALES.en, hero, battle(group, { order })).lines[1];
    expect(turns([1, 0, "hero", 2, 3, 4])).toBe("Turns: Goblin 2 → 1 → Ada → Goblin 3 → Wolf → Goblin 4");
    expect(turns([0, 1, 2, "hero"], [goblin(1), goblin(2, 0), goblin(3)])).toBe("Turns: Goblin 1 → 3 → Ada");
  });

  it("one option per kind of potion", () => {
    const inventory = ["potion", "greater_potion", "potion"].map((id) => ({ ...hero.inventory[0]!, id }));
    const view = battleView(LOCALES.en, { ...hurt, inventory }, battle([createEnemy("orc")]));
    expect(matchCommand(view, "use greater")?.effect).toEqual({ kind: "action", action: { type: "usePotion", id: "greater_potion" } });
    expect(view.options.filter((o) => o.label.startsWith("Use"))).toHaveLength(2);
  });

  it("a throwable is thrown at the only enemy, or at the one picked; it takes the action", () => {
    const holy = { ...hero, inventory: [{ id: "holy_water", type: "throwable" as const, damage: { count: 2, sides: 8, bonus: 0 }, damageType: "holy" }] };
    const one = battleView(LOCALES.en, holy, battle([createEnemy("orc")]));
    expect(matchCommand(one, "throw holy")?.effect).toEqual({ kind: "action", action: { type: "throwItem", id: "holy_water" } });
    const many = battleView(LOCALES.en, holy, battle([goblin(1), goblin(2)]));
    expect(matchCommand(many, "throw holy water")?.effect).toEqual({ kind: "battleMenu", menu: { kind: "throw", item: "holy_water" } });
    const aimed = battleView(LOCALES.en, holy, battle([goblin(1), goblin(2)]), { kind: "throw", item: "holy_water" });
    expect(aimed.options[1]?.effect).toEqual({ kind: "action", action: { type: "throwItem", id: "holy_water", target: 1 } });
    expect(matchCommand(many, "throw holy water goblin 2")?.effect).toEqual(aimed.options[1]?.effect);
    const spent = battle([createEnemy("orc")], { budget: { ...FULL_BUDGET, actions: 0 } });
    expect(battleView(LOCALES.en, holy, spent).options.some((o) => o.label.startsWith("Throw"))).toBe(false);
  });

  it("a group: Attack, then the enemy, with a way back", () => {
    const group = battle([goblin(1, 0), createEnemy("wolf"), goblin(2, 4)], { order: [0, 2, "hero", 1] });
    const root = battleView(LOCALES.en, hero, group);
    expect(root.options[0]?.effect).toEqual({ kind: "battleMenu", menu: { kind: "attack" } });
    expect(root.lines).toContain("Turns: Goblin 2 → Ada → Wolf"); // the fallen have no turn
    expect(root.foes?.map((f) => f.enemy.hp)).toEqual([0, 11, 4]); // but they keep their place

    const view = battleView(LOCALES.en, hero, group, { kind: "attack" });
    expect(view.lines).toEqual(root.lines); // same text, so the panel isn't typed again
    expect(view.question).toBe("Attack which enemy?");
    expect(view.options.map((o) => o.label)).toEqual(["Wolf  HP 11/11   Armor 12", "Goblin 2  HP 4/7   Armor 12", "Back"]);
    expect(matchOption(view.options, "2")).toMatchObject({ echo: "Attack Goblin 2", effect: { action: { type: "attack", target: 2 } } });
    expect(view.options.at(-1)?.effect).toEqual({ kind: "battleMenu", menu: { kind: "root" } });
  });

  it("whole commands work typed from any menu; numbers only pick what is listed", () => {
    const hunter = createCharacter("Ada", "hunter");
    const view = battleView(LOCALES.en, hunter, battle([createEnemy("wolf"), goblin(2)]));
    expect(matchCommand(view, "attack")?.effect).toEqual({ kind: "battleMenu", menu: { kind: "attack" } });
    expect(matchCommand(view, "attack goblin 2")?.effect).toEqual({ kind: "action", action: { type: "attack", target: 1 } });
    expect(matchCommand(view, "hunter's mark wolf")?.effect).toEqual({ kind: "action", action: { type: "skill", skill: "hunters_mark", target: 0 } });
    expect(matchCommand(view, "end")?.effect).toEqual({ kind: "action", action: { type: "endTurn" } });
    expect(matchCommand(view, "9")).toBeUndefined();
    expect(matchCommand(view, "dance")).toBeUndefined();
  });

  it("Spanish commands work without accents and without the \"a\"", () => {
    const rogue = { ...createCharacter("Ada", "rogue"), level: 3 };
    const view = battleView(LOCALES.es, rogue, battle([createEnemy("wolf"), goblin(2)]));
    const attack = { kind: "action", action: { type: "attack", target: 1 } };
    for (const text of ["atacar a goblin 2", "atacar goblin 2", "Atacar a Goblin"]) expect(matchCommand(view, text)?.effect).toEqual(attack);
    expect(matchCommand(view, "punteria")?.effect).toEqual({ kind: "action", action: { type: "skill", skill: "steady_aim" } });
  });

  it("joins group names in both languages", () => {
    const names = ["A", "B", "C"];
    expect(LOCALES.en.ui.lines.list(names)).toBe("A, B and C");
    expect(LOCALES.es.ui.lines.list(names)).toBe("A, B y C");
    expect(LOCALES.es.ui.lines.list(["A"])).toBe("A");
  });
});
