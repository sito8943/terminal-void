import { describe, expect, it } from "vitest";
import { diceAverage } from "../dice";
import { type ClassKey, bossNear, createWeapon, d, heroOf, inBattle, keysOf, never, sellPrice, seq, shopOffers, step, titlesOf, withHero } from "../test/helpers";
import type { BattlePhase, Character, GameState } from "../types";
import { TERMINAL_VOID } from "../test/terminalVoid";
import { FULL_BUDGET, NO_EFFECTS } from ".";

const door = (over: Partial<Character> = {}): GameState => ({ ...withHero(over), room: "core_dump" });

const win = (cls: ClassKey, over: Partial<Character> = {}) => step(facing(cls, 1, over, true), ATTACK, seq(d(12)));

/** The boss falls to the rogue's attack while one of the dead it called still stands. */
const withDead = (hp: number, boss: "wight" | "wraith" = "wight") => {
  const s = boss === "wight" ? facing("rogue", 1, { hp, gold: 0 }, true) : facingWraith("rogue", 1, { hp, gold: 0 });
  const phase = s.phase as BattlePhase;
  const dead = (inBattle(boss === "wight" ? "skeleton" : "specter").phase as BattlePhase).enemies[0]!;
  return step({ ...s, phase: { ...phase, enemies: [...phase.enemies, dead], order: ["hero", 0, 1] } }, { ...ATTACK, target: 0 }, seq(d(12)));
};

const ATTACK = { type: "attack" } as const;
const END = { type: "endTurn" } as const;

/** In the boss's room, against it, with this HP left. */
function facing(cls: ClassKey, hp = 45, over: Partial<Character> = {}, raised = false): GameState {
  const s = inBattle("wight", heroOf(cls, 8, over), { effects: { ...NO_EFFECTS, enemyUsed: raised ? { 0: { "mechanic:0": 1 } } : {} } });
  const phase = s.phase as BattlePhase;
  return { ...s, room: "panic_throne", phase: { ...phase, enemies: [{ ...phase.enemies[0]!, hp }] } };
}

/** In the last boss's room, against the Wraith, with this HP left (it already called its specters). */
function facingWraith(cls: ClassKey, hp = 67, over: Partial<Character> = {}): GameState {
  const s = inBattle("wraith", heroOf(cls, 12, over), { effects: { ...NO_EFFECTS, enemyUsed: { 0: { "mechanic:0": 1 } } } });
  const phase = s.phase as BattlePhase;
  return { ...s, room: "swap_throne", phase: { ...phase, enemies: [{ ...phase.enemies[0]!, hp }] } };
}

describe("boss room", () => {
  it("the Wight is a gate: the barrows are only reached through its room", () => {
    const rooms = TERMINAL_VOID.rooms;
    const seen = new Set(["edge_of_void"]);
    const todo = ["edge_of_void"];
    for (let room = todo.pop(); room; room = todo.pop()) {
      for (const to of rooms[room]!.exits.filter((exit) => exit !== "panic_throne" && !seen.has(exit))) {
        seen.add(to);
        todo.push(to);
      }
    }
    expect(seen.has("core_dump")).toBe(true);
    expect([...seen].some((room) => rooms[room]!.scenario === "cold_pages")).toBe(false);
    // Fleeing goes back the way the hero came, never into the barrows.
    expect(rooms.panic_throne!.exits).toEqual(["core_dump", "paged_gate"]);
  });

  const ENTER = { type: "move", to: "panic_throne" } as const;

  it("always fights: no explore roll, no sneaking, no surprise; only the last boss has its story", () => {
    const r = step(door(), ENTER, seq(d(15), d(9)));
    expect(keysOf(r).slice(0, 3)).toEqual(["move.room", "boss.appears", "battle.initiative"]);
    expect(r.messages[2]?.params).toMatchObject({ advantage: 0 });
    expect(r.state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "wight", hp: 45, boss: true }] });
    const last = step({ ...withHero(), room: "sealed_door" }, { type: "move", to: "swap_throne" }, seq(d(15), d(9)));
    expect(keysOf(last).slice(0, 4)).toEqual(["move.room", "boss.intro.1", "boss.intro.2", "boss.appears"]);
    expect(last.state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "wraith", hp: 67, boss: true, final: true }] });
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
    const r = step(facing("warrior", 22), END, never);
    expect(keysOf(r)).toEqual(["boss.raises", "battle.turn"]);
    const phase = r.state.phase as BattlePhase;
    expect(phase.enemies.map((e) => [e.id, e.number])).toEqual([["wight", undefined], ["skeleton", 1], ["skeleton", 2], ["skeleton", 3], ["skeleton", 4]]);
    expect(phase.order).toEqual(["hero", 0, 1, 2, 3, 4]);
    expect(keysOf(step(r.state, END, seq(d(2))))).toEqual([...Array(6).fill("battle.miss"), "battle.turn"]);
  });

  it("the Wraith can't be knocked prone: shoving it is refused", () => {
    const s = facingWraith("warrior");
    expect(step(s, { type: "skill", skill: "shove", target: 0 }, never)).toMatchObject({ state: s, messages: [{ key: "error.conditionImmune" }] });
  });

  it("never sleeps", () => {
    const mage = facing("mage");
    expect(step(mage, { type: "cast", spell: "sleep" }, never)).toMatchObject({ state: mage, messages: [{ key: "error.conditionImmune" }] });
  });
});

describe("boss reward", () => {
  it.each([["warrior", "vorpal_sword"], ["hunter", "oathbow"], ["rogue", "venom_dagger"], ["mage", "magi_staff"]] as const)("%s: only the %s in the bag, better than any in the shop, and not for sale", (cls, id) => {
    const c = win(cls).state.character!;
    expect(c.spareWeapons).toEqual([createWeapon(id)]);
    const prize = c.spareWeapons[0]!;
    for (const { item } of shopOffers(heroOf(cls, 8))) {
      if (item.type !== "weapon" || (cls === "mage" && !item.spellBonus)) continue;
      expect(diceAverage(prize.damage) + prize.bonus!, item.id).toBeGreaterThan(diceAverage(item.damage) + (item.bonus ?? 0));
      expect(prize.spellBonus ?? 0, item.id).toBeGreaterThanOrEqual(item.spellBonus ?? 0);
    }
    expect(sellPrice(prize)).toBeNull();
    // Only weapons of another damage type, for foes that shrug the prize off (holy against the undead)
    expect(shopOffers(c).every(({ item }) => item.type !== "weapon" || item.damageType !== prize.damageType)).toBe(true);
  });

  it("the Wight: its weapon and its title, but the story goes on", () => {
    const r = win("warrior");
    expect(keysOf(r).at(-1)).toBe("boss.loot");
    expect(keysOf(r).filter((k) => k.startsWith("boss.ending") || k === "boss.title")).toEqual([]);
    expect(titlesOf(r.state.character!)).toEqual(["wight_slayer"]);
    expect(titlesOf(heroOf("warrior", 1))).toEqual([]);
    expect(r.state).toMatchObject({ room: "panic_throne", phase: { kind: "explore" }, character: { defeatedEnemies: ["wight"] } });
  });

  it("the Wraith, the last boss: the ending, the title, and the game goes on", () => {
    const r = step(facingWraith("warrior", 1), ATTACK, seq(d(15)));
    expect(keysOf(r).slice(-5)).toEqual(["boss.title", "boss.ending.1", "boss.ending.2", "boss.ending.3", "boss.after"]);
    expect(titlesOf(r.state.character!)).toEqual(["wraith_slayer"]);
    expect(r.state).toMatchObject({ room: "swap_throne", phase: { kind: "explore" } });
  });

  it("the Wraith calls two specters at half HP", () => {
    const s = inBattle("wraith", heroOf("warrior", 12));
    const phase = s.phase as BattlePhase;
    const r = step({ ...s, phase: { ...phase, enemies: [{ ...phase.enemies[0]!, hp: 33 }] } }, END, never);
    expect(keysOf(r)[0]).toBe("boss.raises");
    expect((r.state.phase as BattlePhase).enemies.map((e) => e.id)).toEqual(["wraith", "specter", "specter"]);
  });

  describe("when the dead it called are still standing", () => {
    it("the Wight's weapon comes at once", () => {
      const r = withDead(50);
      expect(r.state).toMatchObject({ phase: { kind: "battle" }, character: { defeatedEnemies: ["wight"], spareWeapons: [{ id: "venom_dagger" }] } });
      expect(keysOf(r)).toEqual(expect.arrayContaining(["battle.rewards", "boss.loot"]));
    });

    it("the Wraith's title comes at once, the ending waits", () => {
      const r = withDead(50, "wraith");
      expect(r.state).toMatchObject({ phase: { kind: "battle" }, character: { defeatedEnemies: ["wraith"] } });
      expect(keysOf(r)).toContain("boss.title");
      expect(keysOf(r)).not.toContain("boss.ending.1");
    });

    it("losing to them or fleeing still counts as beating the boss", () => {
      const on = withDead(1, "wraith").state;
      const lost = step(on, END, seq(d(19), 0));
      expect(lost.state).toMatchObject({ phase: { kind: "explore" }, room: on.respawn, character: { defeatedEnemies: ["wraith"] } });
      expect(keysOf(lost)).toContain("battle.defeat.2");
      expect(keysOf(lost).at(-1)).toBe("boss.after");
      const ready = { ...on, phase: { ...(on.phase as BattlePhase), budget: FULL_BUDGET } };
      const fled = step(ready, { type: "flee" }, seq(d(11)));
      expect(fled.state).toMatchObject({ room: "swap_throne", phase: { kind: "explore" } });
      expect(keysOf(fled).at(-1)).toBe("boss.after");
    });
  });

  it("never gives the weapon twice", () => {
    const r = win("warrior", { spareWeapons: [createWeapon("vorpal_sword")] });
    expect(r.state.character?.spareWeapons).toHaveLength(1);
    expect(keysOf(r)).not.toContain("boss.loot");
  });

  it("other fights have no ending", () => {
    expect(keysOf(step(inBattle("goblin"), ATTACK, seq(d(12)))).filter((k) => k.startsWith("boss."))).toEqual([]);
  });
});
