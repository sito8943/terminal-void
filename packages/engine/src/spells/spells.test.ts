import { describe, expect, it } from "vitest";
import { FULL_BUDGET, NO_EFFECTS } from "../battle";
import { type EnemyKey, SPELLS, SPELL_KEYS, type SpellKey, d, heroOf, inBattle, isCaster, keysOf, never, spellDice, spellsOf, step } from "../test/helpers";
import type { BattleEffects, BattlePhase, Character, GameState, Spell } from "../types";

const END = { type: "endTurn" } as const;
const cast = (spell: SpellKey, target?: number | number[]) => ({ type: "cast", spell, ...(target !== undefined && { target }) }) as const;
const battle = (s: GameState) => s.phase as BattlePhase;
const fighting = (level: number, enemies: EnemyKey | EnemyKey[] = "ogre", over: Partial<Character> = {}, effects: Partial<BattleEffects> = {}) =>
  inBattle(enemies, heroOf("mage", level, over), { effects: { ...NO_EFFECTS, ...effects } });
/** A flat 1 on every die after the rolls given. */
const low = (...rolls: number[]) => { const left = [...rolls]; return () => left.shift() ?? 0; };

describe("known spells", () => {
  it("by level, only for the mage", () => {
    expect(spellsOf(heroOf("mage", 1))).toEqual(["firebolt", "magic_missile", "shield"]);
    expect(spellsOf(heroOf("mage", 9))).toEqual(SPELL_KEYS.filter((k) => SPELLS[k].classes?.mage !== undefined));
    expect(isCaster(heroOf("rogue", 9))).toBe(false);
  });

  it("Firebolt is free and grows at levels 5, 11 and 17", () => {
    expect([1, 5, 11, 17].map((level) => spellDice(heroOf("mage", level), "firebolt")?.count)).toEqual([1, 2, 3, 4]);
    expect(SPELLS.firebolt.cost).toBe(0);
  });
});

describe("casting", () => {
  it("takes the action and the MP; can't cast twice", () => {
    const s0 = fighting(3, "ogre", { hp: 5 });
    const r = step(s0, cast("scorching_ray"), low());
    expect(r.state.character?.mp).toBe(11);
    expect(battle(r.state).budget).toEqual({ ...FULL_BUDGET, actions: 0, costly: "cast" });
    expect(keysOf(step(r.state, cast("firebolt"), never))).toEqual(["error.noAction"]);
  });

  it.each<[SpellKey, Parameters<typeof fighting>, string]>([
    ["fireball", [1], "error.unknownSpell"],
    ["magic_missile", [1, "ogre", { mp: 1 }], "error.notEnoughMana"],
    ["shield", [1], "error.reaction"],
    ["sleep", [2, "skeleton"], "error.conditionImmune"],
    ["sleep", [2, "ogre", {}, { conditions: { 0: ["asleep"] } }], "error.alreadyHas"],
  ])("%s refused: %#", (spell, args, key) => {
    const s0 = fighting(...args);
    expect(step(s0, cast(spell), never)).toMatchObject({ state: s0, messages: [{ key }] });
  });
});

describe("damage", () => {
  it("attack spells roll against AC and can crit", () => {
    // level 1: +5 against AC 11
    expect(step(fighting(1), cast("firebolt"), low(d(5))).messages[0]?.key).toBe("battle.spell.miss");
    expect(step(fighting(1), cast("firebolt"), low(d(6))).messages[0]).toMatchObject({ key: "battle.spell.strike", params: { dice: "1d10", damage: 1 } });
    expect(step(fighting(1), cast("firebolt"), low(d(20))).messages[0]).toMatchObject({ params: { dice: "2d10", damage: 2 } });
  });

  it("Magic Missile never misses; darts left over go to the next enemy", () => {
    const s0 = fighting(1, ["orc", "orc"]);
    battle(s0).enemies[1]!.hp = 2;
    const r = step(s0, cast("magic_missile", 1), low());
    expect(battle(r.state).enemies.map((e) => e.hp)).toEqual([11, 0]);
  });

  it.each<[string, number[], number[]]>([
    ["one dart each", [0, 1, 2], [13, 13, 13]],
    ["two and one", [2, 0, 2], [13, 15, 11]],
    ["a short list repeats the last one", [0, 1], [13, 11, 15]],
    ["an empty list is the first one standing", [], [9, 15, 15]],
  ])("Magic Missile split: %s", (_, targets, hp) => {
    const r = step(fighting(1, ["orc", "orc", "orc"]), cast("magic_missile", targets), low());
    expect(battle(r.state).enemies.map((e) => e.hp)).toEqual(hp);
    expect(r.state.character?.mp).toBe(2);
  });

  it("a dart whose target has just fallen goes to the next enemy", () => {
    const s0 = fighting(1, ["orc", "orc", "orc"]);
    battle(s0).enemies[1]!.hp = 2;
    const r = step(s0, cast("magic_missile", [1, 1, 2]), low());
    expect(battle(r.state).enemies.map((e) => e.hp)).toEqual([13, 0, 13]);
  });

  it("Scorching Ray rolls each ray against its own target", () => {
    // level 3: +5 against AC 11 (ogre) and AC 14 (kobold); 9 only hits the ogre
    const r = step(fighting(3, ["ogre", "kobold"]), cast("scorching_ray", [1, 0, 1]), low(d(8), d(9), 0, 0, d(10)));
    expect(keysOf(r).slice(0, 3)).toEqual(["battle.spell.miss", "battle.spell.strike", "battle.spell.strike"]);
    expect(battle(r.state).enemies.map((e) => e.hp)).toEqual([66, 5]);
  });

  it("refused, and nothing spent, if any target has fallen or doesn't exist", () => {
    const s0 = fighting(1, ["orc", "orc"]);
    battle(s0).enemies[1]!.hp = 0;
    for (const targets of [[0, 1, 0], [0, 0, 7]]) {
      expect(step(s0, cast("magic_missile", targets), never)).toMatchObject({ state: s0, messages: [{ key: "error.noTarget" }] });
    }
  });

  it("area spells: one damage roll, and each enemy saves for half", () => {
    // DC 15 at level 5; ogres have -1: 16 saves, 15 doesn't
    const r = step(fighting(5, ["ogre", "ogre"]), cast("fireball"), low(...Array(8).fill(0.99), d(16), d(15)));
    expect(keysOf(r).slice(0, 3)).toEqual(["battle.spell.cast", "battle.spell.half", "battle.spell.burst"]);
    expect(battle(r.state).enemies.map((e) => e.hp)).toEqual([68 - 24, 68 - 48]);
  });

  it("Burning Hands reaches two enemies at most", () => {
    const r = step(fighting(2, ["ogre", "ogre", "ogre"]), cast("burning_hands"), low());
    expect(battle(r.state).enemies.map((e) => e.hp)).toEqual([65, 65, 68]);
  });

  it("Vampiric Touch heals half of the damage", () => {
    const r = step(fighting(5, "ogre", { hp: 10 }), cast("vampiric_touch"), low(d(15), 0.99, 0.99, 0.99));
    expect(r.state.character?.hp).toBe(19);
  });

  it("fire marks the troll, other damage doesn't", () => {
    for (const k of SPELL_KEYS) {
      const damage = (SPELLS[k] as Spell).effects.find((effect) => effect.do === "damage");
      if (!damage) continue;
      const r = step(fighting(9, "troll", { hp: 5 }), cast(k), low(d(15)));
      expect(battle(r.state).effects.burned[0] ?? false, k).toBe("damageType" in damage && damage.damageType === "fire");
    }
  });
});

describe("Sleep", () => {
  it("the enemy saves with its wisdom; asleep it loses its turn and tries again after it", () => {
    // level 2: DC 13, ogre -2
    expect(keysOf(step(fighting(2), cast("sleep"), low(d(15))))).toContain("battle.spell.resist");
    const r = step(fighting(2, "ogre", { hp: 5 }), cast("sleep"), low(d(14)));
    expect(battle(r.state).effects.conditions).toEqual({ 0: ["asleep"] });
    expect(battle(r.state).effects.enemySaves[0]).toEqual({ asleep: { save: "wis", dc: 13, turns: 0 } });
    const still = step(r.state, END, low(d(14)));
    expect(keysOf(still)).toEqual(["battle.condition.stays", "battle.turn"]);
    // Woken by its save, it still loses that turn.
    expect(keysOf(step(still.state, END, low(d(15))))).toEqual(["battle.condition.end", "battle.turn"]);
  });

  it("attacks against it have advantage, and damage wakes it up", () => {
    const r = step(fighting(2, "ogre", { hp: 5 }, { conditions: { 0: ["asleep"] } }), { type: "attack" }, low(d(3), d(12)));
    expect(r.messages[0]).toMatchObject({ params: { advantage: 1, roll: 12 } });
    expect(r.messages.find(({ key }) => key === "battle.condition.end")).toMatchObject({ params: { condition: "asleep" } });
  });
});

describe("Shield", () => {
  // ogre +6 against AC 15: 9 to 13 hits, but not with +5
  it("goes up by itself when it turns a hit into a miss, and lasts the round", () => {
    const r = step(fighting(1, ["ogre", "ogre"]), END, low(d(13), d(13)));
    expect(keysOf(r)).toEqual(["battle.spell.shield", "battle.miss", "battle.miss", "battle.turn"]);
    expect(r.messages[1]).toMatchObject({ params: { ac: 20 } });
    expect(r.state.character?.mp).toBe(2);
    expect(battle(r.state)).toMatchObject({ effects: { shield: 0 }, budget: { reaction: true } });
  });

  it.each([
    ["it wouldn't help", d(14), {}, {}],
    ["a critical hit", d(20), {}, {}],
    ["no MP", d(13), { mp: 1 }, {}],
    ["reactions off", d(13), {}, { reactions: false }],
  ])("not when: %s", (_, roll, over, effects) => {
    const r = step(fighting(3, "ogre", over, effects), END, low(roll));
    expect(keysOf(r)).not.toContain("battle.spell.shield");
    expect(r.state.character!.hp).toBeLessThan(20);
  });
});
