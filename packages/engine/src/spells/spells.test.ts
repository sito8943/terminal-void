import { describe, expect, it } from "vitest";
import { isCaster, spellDice, spellsOf } from ".";
import { createCharacter, createWeapon } from "../character";
import { deserialize, serialize } from "../save";
import { shopOffers } from "../shop";
import { step } from "../step";
import { d, inBattle, never, seq, withHero } from "../test/helpers";
import type { Character, GameState } from "../types";

const mage = (over: Partial<Character> = {}): Character => ({ ...createCharacter("Ada", "mage"), ...over });
const fight = (enemies: Parameters<typeof inBattle>[0], over: Partial<Character> = {}, heroFirst = true) =>
  inBattle(enemies, mage(over), heroFirst);
const camp = (over: Partial<Character>): GameState => ({ ...withHero(mage(over)), phase: { kind: "camp", turns: 0 } });

describe("spells", () => {
  it("only the mage knows them", () => {
    expect(spellsOf(mage())).toEqual(["firebolt", "chain_lightning", "mend"]);
    expect(isCaster(createCharacter("Ada", "rogue"))).toBe(false);
    const s0 = inBattle("orc");
    const r = step(s0, { type: "cast", spell: "firebolt" }, never);
    expect(r.state).toBe(s0);
    expect(r.messages[0]?.key).toBe("error.unknownSpell");
  });

  it("grow with level and weapon", () => {
    expect(spellDice(mage(), "firebolt")).toEqual({ count: 2, sides: 8, bonus: 10 });
    expect(spellDice(mage({ level: 3, weapon: createWeapon("ember_staff") }), "firebolt").bonus).toBe(10 + 2 * 2 + 3);
  });

  it("firebolt hits its target without attack or dodge rolls and costs MP", () => {
    // 2d8 = 1 + 1, then both enemies miss
    const r = step(fight(["orc", "wolf"]), { type: "cast", spell: "firebolt", target: 1 }, seq(0, 0, d(1), d(1)));
    expect(r.messages[0]).toMatchObject({ key: "battle.spell.hit", params: { target: { id: "wolf" }, damage: 12, dice: "2d8+10", diceRoll: 12 } });
    expect(r.state.character?.mp).toBe(34);
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 41 }, { hp: 20 }] });
  });

  it("chain lightning rolls for every enemy standing, not the fallen", () => {
    const s0 = fight(["slime", "slime", "slime"]);
    if (s0.phase.kind !== "battle") throw new Error("not in battle");
    const enemies = s0.phase.enemies.map((e, i) => ({ ...e, hp: i === 0 ? 0 : 30 }));
    const r = step({ ...s0, phase: { ...s0.phase, enemies } }, { type: "cast", spell: "chain_lightning" }, seq(0, 0, 0.99, 0.99, d(1), d(1)));
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 0 }, { hp: 30 - 9 }, { hp: 30 - 19 }] });
    expect(r.state.character?.mp).toBe(28);
  });

  it("killing the last enemy wins the battle", () => {
    const s0 = fight("slime");
    if (s0.phase.kind !== "battle") throw new Error("not in battle");
    const enemies = s0.phase.enemies.map((e) => ({ ...e, hp: 5 }));
    const r = step({ ...s0, phase: { ...s0.phase, enemies } }, { type: "cast", spell: "chain_lightning" }, seq(0));
    expect(r.state.phase.kind).toBe("explore");
    expect(r.messages.map((m) => m.key)).toEqual(["battle.spell.hit", "battle.victory", "battle.rewards"]);
  });

  it("mend heals up to the max HP", () => {
    const r = step(fight("slime", { hp: 60 }), { type: "cast", spell: "mend" }, seq(0, 0, 0, d(1)));
    expect(r.messages[0]).toMatchObject({ key: "battle.spell.heal", params: { hp: 10, diceRoll: 15 } });
    expect(r.state.character).toMatchObject({ hp: 70, mp: 32 });
  });

  it("no round is played without MP, at full HP or on a fallen target", () => {
    const refused = (s: GameState, action: Parameters<typeof step>[1], key: string) => {
      const r = step(s, action, never);
      expect(r.state).toBe(s);
      expect(r.messages[0]?.key).toBe(key);
    };
    refused(fight("slime", { mp: 5 }), { type: "cast", spell: "firebolt" }, "error.notEnoughMana");
    refused(fight("slime"), { type: "cast", spell: "mend" }, "inventory.hpFull");
    refused(fight("slime"), { type: "cast", spell: "firebolt", target: 7 }, "error.noTarget");
  });
});

describe("MP recovery", () => {
  it("a calm rest at full HP recovers only MP, (level+3)d6", () => {
    const r = step(camp({ mp: 10 }), { type: "rest" }, seq(d(10), 0, 0, 0, 0));
    expect(r.state.character).toMatchObject({ hp: 70, mp: 14 });
    expect(r.messages.map((m) => m.key)).toEqual(["rest.start", "rest.watch", "rest.mana"]);
  });

  it("perfect sleep fills MP; nothing to do when both are full", () => {
    expect(step(camp({ hp: 20, mp: 1 }), { type: "rest" }, seq(d(20))).state.character).toMatchObject({ hp: 70, mp: 40 });
    expect(step(camp({}), { type: "rest" }, never).messages[0]?.key).toBe("rest.notNeeded");
  });

  it("defeat refills MP", () => {
    const r = step(fight("orc", { hp: 1, mp: 0 }, false), { type: "attack" }, seq(d(11), d(1), 0));
    expect(r.state.character).toMatchObject({ hp: 70, mp: 40 });
  });

  it("spent MP survives a save", () => {
    expect(deserialize(serialize(withHero(mage({ mp: 7 }))))?.character?.mp).toBe(7);
  });
});

describe("mage shop", () => {
  it("still offers the class weapon of the same price as the equipped one", () => {
    const keys = shopOffers(mage({ weapon: createWeapon("war_hammer") })).map((o) => o.key);
    expect(keys).toEqual(["potion", "void_staff"]);
  });
});
