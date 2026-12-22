import { describe, expect, it } from "vitest";
import { classSpells, isCaster, spellDice, spellsOf } from ".";
import { createCharacter, createWeapon } from "../character";
import { deserialize, serialize } from "../save";
import { shopOffers } from "../shop";
import { step } from "../step";
import { d, inBattle, never, seq, withHero } from "../test/helpers";
import type { BattleEffects, BattlePhase, Character, GameState } from "../types";

const mage = (over: Partial<Character> = {}): Character => ({ ...createCharacter("Ada", "mage"), ...over });
const fight = (enemies: Parameters<typeof inBattle>[0], over: Partial<Character> = {}, heroFirst = true) =>
  inBattle(enemies, mage(over), heroFirst);
const camp = (over: Partial<Character>): GameState => ({ ...withHero(mage(over)), phase: { kind: "camp", turns: 0 } });

describe("spells", () => {
  it("only the mage knows them", () => {
    expect(spellsOf(mage())).toEqual(["firebolt", "magic_missile", "shield"]);
    expect(spellsOf(mage({ level: 4 }))).toEqual(["firebolt", "magic_missile", "shield", "mend", "sleep", "burning_hands"]);
    expect(spellsOf(mage({ level: 5 })).at(-1)).toBe("chain_lightning");
    expect(spellsOf(mage({ level: 8 }))).toEqual(classSpells(mage()));
    expect(isCaster(createCharacter("Ada", "rogue"))).toBe(false);
    const s0 = inBattle("orc");
    const r = step(s0, { type: "cast", spell: "firebolt" }, never);
    expect(r.state).toBe(s0);
    expect(r.messages[0]?.key).toBe("error.unknownSpell");
  });

  it("grow with level and weapon", () => {
    expect(spellDice(mage(), "firebolt")).toEqual({ count: 2, sides: 8, bonus: 10 });
    expect(spellDice(mage({ level: 3, weapon: createWeapon("ember_staff") }), "firebolt")?.bonus).toBe(10 + 3 * 2 + 3);
    // Magic Missile shares the growth between its 3 darts: (2 × 2 + 3) / 3 = 2
    expect(spellDice(mage({ level: 3, weapon: createWeapon("ember_staff") }), "magic_missile")?.bonus).toBe(2 + 2);
    expect(spellDice(mage(), "shield")).toBeNull();
  });

  it("firebolt hits its target without attack or dodge rolls and costs MP", () => {
    // 2d8 = 1 + 1, then both enemies miss
    const r = step(fight(["orc", "wolf"]), { type: "cast", spell: "firebolt", target: 1 }, seq(0, 0, d(1), d(1)));
    expect(r.messages[0]).toMatchObject({ key: "battle.spell.hit", params: { target: { id: "wolf" }, damage: 12, dice: "2d8+10", diceRoll: 12 } });
    expect(r.state.character?.mp).toBe(34);
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 41 }, { hp: 20 }] });
  });

  it("chain lightning rolls for every enemy standing, not the fallen", () => {
    const s0 = fight(["slime", "slime", "slime"], { level: 5 });
    if (s0.phase.kind !== "battle") throw new Error("not in battle");
    const enemies = s0.phase.enemies.map((e, i) => ({ ...e, hp: i === 0 ? 0 : 30 }));
    const r = step({ ...s0, phase: { ...s0.phase, enemies } }, { type: "cast", spell: "chain_lightning" }, seq(0, 0, 0.99, 0.99, d(1), d(1)));
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 0 }, { hp: 30 - 10 }, { hp: 30 - 20 }] });
    expect(r.state.character?.mp).toBe(40 - 14);
  });

  it("killing the last enemy wins the battle", () => {
    const s0 = fight("slime", { level: 5 });
    if (s0.phase.kind !== "battle") throw new Error("not in battle");
    const enemies = s0.phase.enemies.map((e) => ({ ...e, hp: 5 }));
    const r = step({ ...s0, phase: { ...s0.phase, enemies } }, { type: "cast", spell: "chain_lightning" }, seq(0));
    expect(r.state.phase.kind).toBe("explore");
    expect(r.messages.map((m) => m.key)).toEqual(["battle.spell.hit", "battle.victory", "battle.rewards"]);
  });

  it("mend heals up to the max HP", () => {
    const r = step(fight("slime", { level: 2, hp: 70 }), { type: "cast", spell: "mend" }, seq(0, 0, 0, d(1)));
    expect(r.messages[0]).toMatchObject({ key: "battle.spell.heal", params: { hp: 10, diceRoll: 18 } });
    expect(r.state.character).toMatchObject({ hp: 80, mp: 32 });
  });

  it("no round is played without MP, at full HP or on a fallen target", () => {
    const refused = (s: GameState, action: Parameters<typeof step>[1], key: string) => {
      const r = step(s, action, never);
      expect(r.state).toBe(s);
      expect(r.messages[0]?.key).toBe(key);
    };
    refused(fight("slime", { mp: 5 }), { type: "cast", spell: "firebolt" }, "error.notEnoughMana");
    refused(fight("slime", { level: 2, hp: 80 }), { type: "cast", spell: "mend" }, "inventory.hpFull");
    refused(fight("slime"), { type: "cast", spell: "firebolt", target: 7 }, "error.noTarget");
  });
});

describe("spells learned later", () => {
  const withEffects = (s: GameState, effects: Partial<BattleEffects>): GameState => {
    const phase = s.phase as BattlePhase;
    return { ...s, phase: { ...phase, effects: { ...phase.effects, ...effects } } };
  };
  const keys = (r: ReturnType<typeof step>) => r.messages.map((m) => m.key);

  it("levelling up announces the new spell", () => {
    const s0 = fight("slime", { xp: 49 });
    const phase = s0.phase as BattlePhase;
    const enemies = phase.enemies.map((e) => ({ ...e, hp: 1 }));
    const r = step({ ...s0, phase: { ...phase, enemies } }, { type: "cast", spell: "firebolt" }, seq(0));
    expect(r.messages.slice(-2)).toMatchObject([{ key: "battle.levelUp" }, { key: "battle.spell.learned", params: { spell: { id: "mend" } } }]);
  });

  it("Magic Missile throws 3 darts at random enemies, leaving sleepers alone", () => {
    // each dart: pick, then 1d4
    const r = step(withEffects(fight(["orc", "wolf"]), { asleep: { 0: 1 } }), { type: "cast", spell: "magic_missile" }, seq(0, 0, 0, 0, 0, 0, d(1)));
    expect(keys(r)).toEqual(["battle.spell.hit", "battle.spell.hit", "battle.spell.hit", "battle.asleep", "battle.miss"]);
    expect(r.state.phase).toMatchObject({ enemies: [{ hp: 41 }, { hp: 32 - 9 }] });
    expect(r.state.character?.mp).toBe(36);
  });

  it("Burning Hands hits the first two enemies standing", () => {
    const r = step(fight(["wolf", "wolf", "wolf"], { level: 4 }), { type: "cast", spell: "burning_hands" }, seq(0));
    expect(r.messages.filter((m) => m.key === "battle.spell.hit")).toHaveLength(2);
  });

  it("Shield is free, gives +5 DEF for one round and doesn't stack", () => {
    const up = step(fight("orc"), { type: "cast", spell: "shield" }, never);
    expect(up.state.phase).toMatchObject({ effects: { shielded: true } });
    expect(keys(step(up.state, { type: "cast", spell: "shield" }, never))).toEqual(["error.alreadyShielded"]);
    // hero misses; orc rolls 11, dodge 15 + 0 + 5 = 20
    const round = step(up.state, { type: "attack" }, seq(d(1), d(11), d(15)));
    expect(round.messages[1]).toMatchObject({ key: "battle.dodge", params: { defense: 5 } });
    expect(round.state.phase).toMatchObject({ effects: { shielded: false } });
  });

  it("Sleep skips two enemy turns", () => {
    let r = step(fight("orc", { level: 3 }), { type: "cast", spell: "sleep" }, seq(d(6)));
    expect(keys(r)).toEqual(["battle.spell.sleep", "battle.asleep"]);
    expect(keys(step(r.state, { type: "cast", spell: "sleep" }, never))).toEqual(["error.alreadyAsleep"]);
    r = step(r.state, { type: "attack" }, seq(d(1)));
    expect(keys(r)).toEqual(["battle.miss", "battle.asleep"]);
    r = step(r.state, { type: "attack" }, seq(d(1)));
    expect(keys(r)).toEqual(["battle.miss", "battle.miss"]);
  });

  it("Sleep can be resisted, and damage wakes the enemy", () => {
    expect(keys(step(fight("orc", { level: 3 }), { type: "cast", spell: "sleep" }, seq(d(5), d(1))))).toEqual(["battle.spell.resist", "battle.miss"]);
    const r = step(withEffects(fight("orc"), { asleep: { 0: 2 } }), { type: "cast", spell: "firebolt" }, seq(0, 0, d(1)));
    expect(keys(r)).toEqual(["battle.spell.hit", "battle.wakes", "battle.miss"]);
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

describe("high-level spells", () => {
  const keysOf = (r: { messages: { key: string }[] }) => r.messages.map((m) => m.key);

  it("Vampiric Touch heals half of the damage dealt", () => {
    // level 6: 2d8 (1 + 1) + 6 + 15 = 23 damage → 12 HP
    const r = step(fight("orc", { level: 6, hp: 50 }), { type: "cast", spell: "vampiric_touch" }, seq(0, 0, d(1)));
    expect(keysOf(r)).toEqual(["battle.spell.hit", "battle.spell.drain", "battle.miss"]);
    expect(r.messages[1]).toMatchObject({ params: { hero: "Ada", hp: 12 } });
    expect(r.state.character?.hp).toBe(62);
  });

  it("Vampiric Touch only counts the HP the enemy had, and says nothing at full HP", () => {
    const s0 = fight("orc", { level: 6, hp: 50 });
    const phase = s0.phase as BattlePhase;
    const weak = { ...s0, phase: { ...phase, enemies: phase.enemies.map((e) => ({ ...e, hp: 10 })) } };
    expect(step(weak, { type: "cast", spell: "vampiric_touch" }, seq(0)).messages[1]).toMatchObject({ key: "battle.spell.drain", params: { hp: 5 } });
    expect(keysOf(step(fight("orc", { level: 6, hp: 120 }), { type: "cast", spell: "vampiric_touch" }, seq(0, 0, d(1))))).not.toContain("battle.spell.drain");
  });

  it("Fireball burns every enemy", () => {
    const r = step(fight(["troll", "troll", "orc"], { level: 7 }), { type: "cast", spell: "fireball" }, seq(0));
    expect(keysOf(r).filter((k) => k === "battle.spell.hit")).toHaveLength(3);
    expect(keysOf(r).filter((k) => k === "battle.burned")).toHaveLength(2);
    expect(keysOf(r)).not.toContain("battle.regenerates");
  });
});
