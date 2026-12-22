import { describe, expect, it } from "vitest";
import { createBoss, isCharged, NO_EFFECTS } from ".";
import { createCharacter } from "../character";
import type { ClassKey } from "../data";
import { flat } from "../dice";
import { maxHp } from "../stats";
import { step } from "../step";
import { d, never, seq, withHero } from "../test/helpers";
import type { BattleEffects, BattlePhase, Character, GameState } from "../types";
import { bossNear } from "../world";

const MISS = d(1);
const HIT = [d(11), d(1)];
const keys = (r: { messages: { key: string }[] }) => r.messages.map((m) => m.key);
const lich = createBoss("lich", 1);
const full = maxHp(lich.stats, lich.level);

/** In the boss's room, against it, with a flat weapon on the boss so damage is predictable. */
const facing = (cls: ClassKey, effects: Partial<BattleEffects> = {}, hp = full, over: Partial<Character> = {}): GameState => ({
  ...withHero({ ...createCharacter("Ada", cls), level: 8, hp: 150, mp: 50, ...over }),
  room: "panic_throne",
  phase: { kind: "battle", heroFirst: true, enemies: [{ ...lich, hp, weapon: { id: "test", damage: flat(5) } }], effects: { ...NO_EFFECTS, ...effects } },
});
const lost = (s: GameState, r: { state: GameState }) => s.character!.hp - r.state.character!.hp;

describe("boss room", () => {
  const door = (over: Partial<Character> = {}): GameState => ({ ...withHero(over), room: "core_dump" });
  const ENTER = { type: "move", to: "panic_throne" } as const;

  it("always fights: no explore roll and no choice to sneak", () => {
    const r = step(door(), ENTER, seq(d(15), d(9)));
    expect(keys(r)).toEqual(["move.room", "boss.intro.1", "boss.intro.2", "boss.appears", "battle.initiative", "battle.first"]);
    expect(r.state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "lich", level: 8, boss: true }] });
    expect(step(door({ level: 12 }), ENTER, seq(d(15), d(9))).state.phase).toMatchObject({ enemies: [{ level: 12 }] });
  });

  it("is a normal room once the boss was defeated", () => {
    const r = step(door({ defeatedEnemies: ["lich"] }), ENTER, seq(d(14)));
    expect(keys(r)).toContain("explore.nothing.1");
  });

  it("the room before it knows about the boss", () => {
    const c = createCharacter("Ada", "mage");
    expect(bossNear("core_dump", c)).toBe("lich");
    expect(bossNear("zombie_pens", c)).toBeNull();
    expect(bossNear("core_dump", { ...c, defeatedEnemies: ["lich"] })).toBeNull();
  });

  it("fleeing goes back to the room before", () => {
    const r = step(facing("warrior"), { type: "flee" }, seq(d(11)));
    expect(r.state).toMatchObject({ room: "core_dump", phase: { kind: "explore" } });
    expect(keys(r).at(-1)).toBe("move.room");
  });

  it("winning records it, and it doesn't come back", () => {
    const r = step(facing("warrior", { raised: true }, 1), { type: "attack" }, seq(...HIT, 0));
    expect(r.state.character?.defeatedEnemies).toContain("lich");
    expect(r.state.room).toBe("panic_throne");
  });
});

describe("boss fight", () => {
  it("attacks twice, gathers power, and then hits for double", () => {
    let s = facing("warrior", {}, full, { hp: 999 });
    const seen: string[][] = [];
    const damage: number[] = [];
    for (const rolls of [HIT, HIT, [], HIT, HIT]) {
      const r = step(s, { type: "attack" }, seq(MISS, ...rolls));
      seen.push(keys(r).slice(1));
      damage.push(lost(s, r));
      s = r.state;
    }
    expect(seen).toEqual([["battle.hit"], ["battle.hit"], ["boss.charges"], ["boss.powerWord", "battle.hit"], ["battle.hit"]]);
    expect(damage[2]).toBe(0);
    expect(damage[3]).toBe(damage[0]! * 2);
    expect(damage[4]).toBe(damage[0]);
  });

  it("isCharged only right after gathering power", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((bossTurns) => isCharged({ ...NO_EFFECTS, bossTurns }))).toEqual([false, false, false, true, false, false, true]);
  });

  it("Uncanny Dodge and Evasion answer the strong hit", () => {
    const s = facing("rogue", { bossTurns: 3 });
    const plain = lost(s, step(s, { type: "attack" }, seq(MISS, ...HIT)));
    const guarded = step(s, { type: "skill", skill: "uncanny_dodge" }, never).state;
    expect(lost(guarded, step(guarded, { type: "attack" }, seq(MISS, ...HIT)))).toBe(plain / 2);
    const evading = step(s, { type: "skill", skill: "evasion" }, never).state;
    const r = step(evading, { type: "attack" }, seq(MISS));
    expect(lost(evading, r)).toBe(0);
    expect(r.state.phase).toMatchObject({ effects: { bossTurns: 4 } });
  });

  it("raises two skeletons once at half HP; they act from the next round", () => {
    const r = step(facing("warrior", { bossTurns: 3 }, full / 2), { type: "attack" }, seq(MISS));
    expect(keys(r)).toEqual(["battle.miss", "boss.raises"]);
    const phase = r.state.phase as BattlePhase;
    expect(phase.enemies).toMatchObject([{ id: "lich" }, { id: "skeleton", number: 1, level: 1 }, { id: "skeleton", number: 2 }]);
    expect(isCharged(phase.effects)).toBe(true); // the power it gathered is kept
    const next = step(r.state, { type: "attack" }, seq(MISS));
    expect(keys(next)).toEqual(["battle.miss", "boss.powerWord", "battle.miss", "battle.miss", "battle.miss"]);
  });

  it("can't be put to sleep or dazed", () => {
    const mage = facing("mage");
    const sleep = step(mage, { type: "cast", spell: "sleep" }, never);
    expect(sleep.state).toBe(mage);
    expect(keys(sleep)).toEqual(["error.unshakable"]);
    const r = step(facing("rogue"), { type: "skill", skill: "cunning_strike" }, seq(...HIT, 0, MISS));
    expect(keys(r)).toEqual(["battle.skill.use", "battle.hit", "boss.unshaken", expect.stringMatching(/^battle\./)]);
  });
});
