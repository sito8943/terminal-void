import { describe, expect, it } from "vitest";
import { createWeapon, titlesOf } from "../character";
import { CLASS_KEYS, LEGENDARY_WEAPONS, type ClassKey } from "../data";
import { diceAverage } from "../dice";
import { sellPrice, shopOffers } from "../shop";
import { step } from "../step";
import { d, heroOf, inBattle, keysOf, never, seq, withHero } from "../test/helpers";
import type { BattlePhase, Character, GameState } from "../types";
import { bossNear } from "../world";
import { FULL_BUDGET, NO_EFFECTS } from ".";

const ATTACK = { type: "attack" } as const;
const END = { type: "endTurn" } as const;

/** In the boss's room, against it, with this HP left. */
function facing(cls: ClassKey, hp = 82, over: Partial<Character> = {}, raised = false): GameState {
  const s = inBattle("wight", heroOf(cls, 8, over), { effects: { ...NO_EFFECTS, raised } });
  const phase = s.phase as BattlePhase;
  return { ...s, room: "panic_throne", phase: { ...phase, enemies: [{ ...phase.enemies[0]!, hp }] } };
}

describe("boss room", () => {
  const door = (over: Partial<Character> = {}): GameState => ({ ...withHero(over), room: "core_dump" });
  const ENTER = { type: "move", to: "panic_throne" } as const;

  it("always fights: no explore roll, no sneaking, no surprise", () => {
    const r = step(door(), ENTER, seq(d(15), d(9)));
    expect(keysOf(r).slice(0, 5)).toEqual(["move.room", "boss.intro.1", "boss.intro.2", "boss.appears", "battle.initiative"]);
    expect(r.messages[4]?.params).toMatchObject({ advantage: 0 });
    expect(r.state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "wight", hp: 82, boss: true }] });
  });

  it("is a normal room once the boss was defeated", () => {
    expect(keysOf(step(door({ defeatedEnemies: ["wight"] }), ENTER, seq(d(14))))).toContain("explore.nothing.1");
  });

  it("the room before it knows about the boss", () => {
    const c = heroOf("mage", 1);
    expect(bossNear("core_dump", c)).toBe("wight");
    expect(bossNear("zombie_pens", c)).toBeNull();
    expect(bossNear("core_dump", { ...c, defeatedEnemies: ["wight"] })).toBeNull();
  });

  it("fleeing goes back to the room before", () => {
    const r = step(facing("warrior"), { type: "flee" }, seq(d(11)));
    expect(r.state).toMatchObject({ room: "core_dump", phase: { kind: "explore" } });
    expect(keysOf(r).at(-1)).toBe("move.room");
  });
});

describe("boss fight", () => {
  it("attacks twice", () => {
    expect(keysOf(step(facing("warrior"), END, seq(d(2))))).toEqual(["battle.miss", "battle.miss", "battle.turn"]);
  });

  it("raises four skeletons once at half HP; they act from the next round", () => {
    const r = step(facing("warrior", 41), END, never);
    expect(keysOf(r)).toEqual(["boss.raises", "battle.turn"]);
    const phase = r.state.phase as BattlePhase;
    expect(phase.enemies.map((e) => [e.id, e.number])).toEqual([["wight", undefined], ["skeleton", 1], ["skeleton", 2], ["skeleton", 3], ["skeleton", 4]]);
    expect(phase.order).toEqual(["hero", 0, 1, 2, 3, 4]);
    expect(keysOf(step(r.state, END, seq(d(2))))).toEqual([...Array(6).fill("battle.miss"), "battle.turn"]);
  });

  it("never sleeps", () => {
    const mage = facing("mage");
    expect(step(mage, { type: "cast", spell: "sleep" }, never)).toMatchObject({ state: mage, messages: [{ key: "error.unshakable" }] });
  });
});

describe("boss reward", () => {
  const win = (cls: ClassKey, over: Partial<Character> = {}) => step(facing(cls, 1, over, true), ATTACK, seq(d(12)));

  it.each(CLASS_KEYS)("%s: a legendary weapon in the bag, better than any in the shop, and not for sale", (cls) => {
    const c = win(cls).state.character!;
    const prize = c.spareWeapons.at(-1)!;
    expect(prize).toMatchObject({ id: LEGENDARY_WEAPONS[cls], legendary: true });
    for (const o of shopOffers(heroOf(cls, 8))) {
      if (o.kind !== "weapon" || (cls === "mage" && !o.weapon.spellBonus)) continue;
      expect(diceAverage(prize.damage) + prize.bonus!, o.key).toBeGreaterThan(diceAverage(o.weapon.damage) + (o.weapon.bonus ?? 0));
      expect(prize.spellBonus ?? 0, o.key).toBeGreaterThanOrEqual(o.weapon.spellBonus ?? 0);
    }
    expect(sellPrice(prize)).toBeNull();
    expect(shopOffers(c).every((o) => o.kind === "item")).toBe(true);
  });

  it("the ending, the title, and the game goes on", () => {
    const r = win("warrior");
    expect(keysOf(r).slice(-6)).toEqual(["boss.loot", "boss.title", "boss.ending.1", "boss.ending.2", "boss.ending.3", "boss.after"]);
    expect(titlesOf(r.state.character!)).toEqual(["wight_slayer"]);
    expect(titlesOf(heroOf("warrior", 1))).toEqual([]);
    expect(r.state).toMatchObject({ room: "panic_throne", phase: { kind: "explore" }, character: { defeatedEnemies: ["wight"] } });
  });

  describe("when its skeletons are still standing", () => {
    const withDead = (hp: number) => {
      const s = facing("rogue", 1, { hp, gold: 0 }, true);
      const phase = s.phase as BattlePhase;
      const skeleton = (inBattle("skeleton").phase as BattlePhase).enemies[0]!;
      return step({ ...s, phase: { ...phase, enemies: [...phase.enemies, skeleton], order: ["hero", 0, 1] } }, { ...ATTACK, target: 0 }, seq(d(12)));
    };

    it("the weapon and the title come at once, the ending waits", () => {
      const r = withDead(50);
      expect(r.state).toMatchObject({ phase: { kind: "battle" }, character: { defeatedEnemies: ["wight"], spareWeapons: [{ id: "venom_dagger" }] } });
      expect(keysOf(r)).toEqual(expect.arrayContaining(["battle.rewards", "boss.loot", "boss.title"]));
      expect(keysOf(r)).not.toContain("boss.ending.1");
    });

    it("losing to them or fleeing still counts as beating the boss", () => {
      const on = withDead(1).state;
      const lost = step(on, END, seq(d(19), 0));
      expect(lost.state).toMatchObject({ phase: { kind: "explore" }, room: on.respawn, character: { defeatedEnemies: ["wight"] } });
      expect(keysOf(lost)).toContain("battle.defeat.2");
      expect(keysOf(lost).at(-1)).toBe("boss.after");
      const ready = { ...on, phase: { ...(on.phase as BattlePhase), budget: FULL_BUDGET } };
      const fled = step(ready, { type: "flee" }, seq(d(11)));
      expect(fled.state).toMatchObject({ room: "panic_throne", phase: { kind: "explore" } });
      expect(keysOf(fled).at(-1)).toBe("boss.after");
    });
  });

  it("never gives the weapon twice", () => {
    const r = win("warrior", { spareWeapons: [createWeapon("vorpal_sword")] });
    expect(r.state.character?.spareWeapons).toHaveLength(1);
    expect(keysOf(r)).not.toContain("boss.loot");
  });

  it("other fights have no ending", () => {
    expect(keysOf(step(inBattle("goblin_minion"), ATTACK, seq(d(12)))).filter((k) => k.startsWith("boss."))).toEqual([]);
  });
});
