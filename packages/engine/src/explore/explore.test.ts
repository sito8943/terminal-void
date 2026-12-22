import { describe, expect, it } from "vitest";
import { rollEvent } from ".";
import { createGame } from "../game";
import { step } from "../step";
import { d, never, seq, withHero } from "../test/helpers";
import type { RoomKey } from "../data";
import type { GameState } from "../types";

const GOBLIN = { ref: "enemy", id: "goblin" };
const SLIME = { ref: "enemy", id: "slime" };
/** Group size roll for a single enemy. */
const ONE = 0;
/** From the start room (edge_of_void) into the next room of the same scenario. */
const WALK = { type: "move", to: "prompt_plaza" } as const;

describe("explore", () => {
  it.each([
    [1, "surprise"],
    [2, "battle"],
    [13, "battle"],
    [14, "nothing"],
    [18, "nothing"],
    [19, "treasure"],
    [20, "treasure"],
  ])("d20 = %i → %s", (roll, kind) => {
    expect(rollEvent(seq(d(roll)))).toEqual({ kind, roll });
  });

  it("battle: spawns an enemy at the hero's level and rolls initiative", () => {
    // event 5 → battle, group of one, pick 0.99 → goblin (last of the Boot Sector pool), initiative hero 15 vs goblin 9
    const { state, messages } = step(withHero({ level: 2 }), WALK, seq(d(5), ONE, 0.99, d(15), d(9)));
    expect(state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "goblin", level: 2 }], heroFirst: true });
    expect(messages[0]).toEqual({ key: "move.room", params: { room: { ref: "room", id: "prompt_plaza" } }, tone: "story" });
    expect(messages[1]).toEqual({
      key: "explore.roll",
      params: { roll: 5, surpriseMax: 1, battleMax: 13, nothingMax: 18 },
      tone: "info",
    });
    expect(messages.slice(-2)).toEqual([
      { key: "battle.initiative", params: { hero: "Sito", heroRoll: 15, enemy: GOBLIN, enemyRoll: 9 }, tone: "info" },
      { key: "battle.first", params: { name: "Sito" }, tone: "info" },
    ]);
    expect(state.log.map((m) => m.key)).toEqual(["log.started", "battle.initiative"]);
  });

  it("initiative: enemy rolling higher acts first; ties go to the hero", () => {
    const lose = step(withHero(), WALK, seq(d(5), ONE, 0, d(3), d(4))).state;
    expect(lose.phase).toMatchObject({ heroFirst: false });
    const tie = step(withHero(), WALK, seq(d(5), ONE, 0, d(7), d(7))).state;
    expect(tie.phase).toMatchObject({ heroFirst: true });
  });

  it("surprise: the enemy strikes before initiative", () => {
    // event 1, group of one, slime, slime attack 11 + hero dodge 1 → hit, then initiative 12 vs 4
    const { state, messages } = step(withHero(), WALK, seq(d(1), ONE, 0, d(11), d(1), d(12), d(4)));
    expect(messages.map((m) => m.key)).toEqual([
      "move.room",
      "explore.roll",
      "explore.surprise.1",
      "explore.surprise.appears",
      "battle.hit",
      "battle.initiative",
      "battle.first",
    ]);
    expect(messages[4]?.params).toMatchObject({ attacker: SLIME, target: "Sito" });
    expect(state.character?.hp).toBe(75);
    expect(state.phase).toMatchObject({ kind: "battle", heroFirst: true });
  });

  it("surprise can knock the hero out before the fight starts", () => {
    const { state, messages } = step(withHero({ hp: 1 }), WALK, seq(d(1), ONE, 0, d(11), d(1)));
    expect(state.phase.kind).toBe("explore");
    expect(state.character?.hp).toBe(80);
    expect(messages.at(-1)?.key).toBe("battle.defeat.2");
  });

  it("treasure: 3d6+2 gold", () => {
    // event 19, dice 1+1+1 +2 = 5
    const { state, messages } = step(withHero({ gold: 10 }), WALK, seq(d(19), 0, 0, 0));
    expect(state.character?.gold).toBe(15);
    expect(messages.at(-1)).toMatchObject({ key: "explore.treasure.found", params: { gold: 5, total: 15 } });
  });

  it("treasure: max is 20 gold", () => {
    const { state } = step(withHero(), WALK, seq(d(20), 0.99, 0.99, 0.99));
    expect(state.character?.gold).toBe(20);
  });

  it("nothing: only the room changes", () => {
    const s0 = withHero();
    const r = step(s0, WALK, seq(d(14)));
    expect(r.state).toEqual({ ...s0, room: "prompt_plaza" });
    expect(r.messages.map((m) => m.key)).toEqual(["move.room", "explore.roll", "explore.nothing.1", "explore.nothing.2", "explore.nothing.3"]);
  });

  it("the battle starts in the new room", () => {
    expect(step(withHero(), WALK, seq(d(5), ONE, 0, d(15), d(9))).state.room).toBe("prompt_plaza");
  });

  it("enemies come from the pool of the area the hero walks into", () => {
    const fight = (room: RoomKey, to: RoomKey, pickRoll: number) =>
      step({ ...withHero(), room }, { type: "move", to }, seq(d(5), ONE, pickRoll, d(15), d(9))).state.phase;
    expect(fight("edge_of_void", "prompt_plaza", 0)).toMatchObject({ enemies: [{ id: "slime" }] });
    expect(fight("cache_shrine", "broken_bridge", 0)).toMatchObject({ enemies: [{ id: "goblin" }] });
    expect(fight("cache_shrine", "broken_bridge", 0.99)).toMatchObject({ enemies: [{ id: "orc" }] });
    expect(fight("broken_bridge", "cache_shrine", 0.99)).toMatchObject({ enemies: [{ id: "goblin" }] });
  });

  it("a group: size roll first, then one pick per enemy", () => {
    // broken_bridge (Deep Net, sizes 1·1·2·3): size 0.99 → 3; goblin, orc, goblin
    const s0 = { ...withHero(), room: "cache_shrine" as const };
    const rng = seq(d(5), 0.99, 0, 0.99, 0, d(15), d(9));
    const { state, messages } = step(s0, { type: "move", to: "broken_bridge" }, rng);
    expect(state.phase).toMatchObject({
      enemies: [{ id: "goblin", number: 1 }, { id: "orc" }, { id: "goblin", number: 2 }],
      heroFirst: true,
    });
    const enemies = [{ ...GOBLIN, number: 1 }, { ref: "enemy", id: "orc" }, { ...GOBLIN, number: 2 }];
    expect(messages).toContainEqual({ key: "explore.battle.group", params: { enemies }, tone: "bad" });
  });

  it("a group's ambush: only one enemy gets the free strike", () => {
    // size 0.99 → 2 slimes; one strike (attack 11, dodge 1), then initiative
    const { state, messages } = step(withHero(), WALK, seq(d(1), 0.99, 0, 0, d(11), d(1), d(3), d(12)));
    expect(messages.map((m) => m.key).slice(3)).toEqual(["explore.surprise.group", "battle.hit", "battle.initiative", "battle.first.group"]);
    expect(state.character?.hp).toBe(75);
    expect(state.phase).toMatchObject({ enemies: [{ id: "slime" }, { id: "slime" }], heroFirst: false });
  });

  it("needs a character", () => {
    expect(step(createGame(), WALK, never).messages[0]?.tone).toBe("error");
  });
});

describe("move", () => {
  const at = (room: RoomKey): GameState => ({ ...withHero(), room });
  const keys = (r: { messages: { key: string }[] }) => r.messages.map((m) => m.key);

  it("only through an exit of the current room", () => {
    const s0 = withHero();
    for (const to of ["bios_hall", "edge_of_void", "nowhere"]) {
      const r = step(s0, { type: "move", to: to as RoomKey }, never);
      expect(r.state).toBe(s0);
      expect(r.messages).toEqual([{ key: "error.noExit", params: {}, tone: "error" }]);
    }
  });

  it("a new scenario gets its heading", () => {
    const r = step(at("bios_hall"), { type: "move", to: "stack_ruins" }, seq(d(14)));
    expect(keys(r).slice(0, 2)).toEqual(["move.scenario", "move.room"]);
    expect(r.messages[0]?.params).toEqual({ scenario: { ref: "scenario", id: "memory_banks" } });
  });

  it("a new area gets its heading before the scenario", () => {
    const r = step(at("cache_shrine"), { type: "move", to: "broken_bridge" }, seq(d(14)));
    expect(keys(r).slice(0, 3)).toEqual(["move.area", "move.scenario", "move.room"]);
    expect(r.messages[0]?.params).toEqual({ area: { ref: "area", id: "deep_net" } });
    expect(r.state.room).toBe("broken_bridge");
  });

  it("not while camping or fighting", () => {
    const camping: GameState = { ...withHero(), phase: { kind: "camp", turns: 0 } };
    expect(step(camping, WALK, never).messages[0]?.key).toBe("error.inCamp");
  });
});
