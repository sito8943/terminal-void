import { describe, expect, it } from "vitest";
import { rollEvent } from ".";
import { createCharacter } from "../character";
import { createGame } from "../game";
import type { Rng } from "../rng";
import { step, type Action } from "../step";
import { d, never, seq, withHero } from "../test/helpers";
import type { RoomKey } from "../data";
import type { Character, GameState } from "../types";

const GOBLIN = { ref: "enemy", id: "goblin" };
const SLIME = { ref: "enemy", id: "slime" };
/** Group size roll for a single enemy. */
const ONE = 0;
/** Walks and fights whoever is there, with the same rng. */
const walkAndFight = (s: GameState, rng: Rng, walk: Action = WALK) => {
  const met = step(s, walk, rng);
  const fought = step(met.state, { type: "fight" }, rng);
  return { state: fought.state, messages: [...met.messages, ...fought.messages] };
};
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
    const { state, messages } = walkAndFight(withHero({ level: 2 }), seq(d(5), ONE, 0.99, d(15), d(9)));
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
    const lose = walkAndFight(withHero(), seq(d(5), ONE, 0, d(3), d(4))).state;
    expect(lose.phase).toMatchObject({ heroFirst: false });
    const tie = walkAndFight(withHero(), seq(d(5), ONE, 0, d(7), d(7))).state;
    expect(tie.phase).toMatchObject({ heroFirst: true });
  });

  it("surprise: the enemy strikes before initiative", () => {
    // event 1, group of one, slime, spot fails (1 + 6), slime attack 11 + hero dodge 1 → hit, then initiative 12 vs 4
    const { state, messages } = step(withHero(), WALK, seq(d(1), ONE, 0, d(1), d(11), d(1), d(12), d(4)));
    expect(messages.map((m) => m.key)).toEqual([
      "move.room",
      "explore.roll",
      "explore.surprise.1",
      "explore.surprise.appears",
      "check.spot.fail",
      "battle.hit",
      "battle.initiative",
      "battle.first",
    ]);
    expect(messages[5]?.params).toMatchObject({ attacker: SLIME, target: "Sito" });
    expect(state.character?.hp).toBe(75);
    expect(state.phase).toMatchObject({ kind: "battle", heroFirst: true });
  });

  it("surprise can knock the hero out before the fight starts", () => {
    const { state, messages } = step(withHero({ hp: 1 }), WALK, seq(d(1), ONE, 0, d(1), d(11), d(1)));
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
    expect(walkAndFight(withHero(), seq(d(5), ONE, 0, d(15), d(9))).state.room).toBe("prompt_plaza");
  });

  it("enemies come from the pool of the area the hero walks into", () => {
    const fight = (room: RoomKey, to: RoomKey, pickRoll: number) =>
      walkAndFight({ ...withHero(), room }, seq(d(5), ONE, pickRoll, d(15), d(9)), { type: "move", to }).state.phase;
    expect(fight("edge_of_void", "prompt_plaza", 0)).toMatchObject({ enemies: [{ id: "slime" }] });
    expect(fight("cache_shrine", "broken_bridge", 0)).toMatchObject({ enemies: [{ id: "goblin" }] });
    expect(fight("cache_shrine", "broken_bridge", 0.99)).toMatchObject({ enemies: [{ id: "orc" }] });
    expect(fight("broken_bridge", "cache_shrine", 0.99)).toMatchObject({ enemies: [{ id: "goblin" }] });
  });

  it("a group: size roll first, then one pick among the groups of that size", () => {
    // broken_bridge (Deep Net, sizes 1·1·2·3): size 0.99 → 3; level 5, second one of that size: goblin and two kobolds
    const s0 = { ...withHero({ level: 5 }), room: "cache_shrine" as const };
    const rng = seq(d(5), 0.99, 0.99, d(15), d(9));
    const { state, messages } = walkAndFight(s0, rng, { type: "move", to: "broken_bridge" });
    expect(state.phase).toMatchObject({
      enemies: [{ id: "goblin", level: 2 }, { id: "kobold", number: 1, level: 2 }, { id: "kobold", number: 2, level: 2 }],
      heroFirst: true,
    });
    const enemies = [GOBLIN, { ref: "enemy", id: "kobold", number: 1 }, { ref: "enemy", id: "kobold", number: 2 }];
    expect(messages).toContainEqual({ key: "explore.battle.group", params: { enemies }, tone: "bad" });
  });

  it("a group's ambush: only one enemy gets the free strike", () => {
    // size 0.99 → 2 slimes; spot fails; one strike (attack 11, dodge 1), then initiative
    const { state, messages } = step(withHero(), WALK, seq(d(1), 0.99, 0, d(1), d(11), d(1), d(3), d(12)));
    expect(messages.map((m) => m.key).slice(3)).toEqual(["explore.surprise.group", "check.spot.fail", "battle.hit", "battle.initiative", "battle.first.group"]);
    expect(state.character?.hp).toBe(75);
    expect(state.phase).toMatchObject({ enemies: [{ id: "slime" }, { id: "slime" }], heroFirst: false });
  });

  it("needs a character", () => {
    expect(step(createGame(), WALK, never).messages[0]?.tone).toBe("error");
  });
});

describe("encounter", () => {
  const met = (over: Partial<Character> = {}) => step(withHero(over), WALK, seq(d(5), ONE, 0)).state;
  const rogue = createCharacter("Ada", "rogue");

  it("enemies that haven't seen the hero wait for a decision", () => {
    const s0 = met();
    expect(s0.phase).toMatchObject({ kind: "encounter", enemies: [{ id: "slime" }] });
    for (const action of [WALK, { type: "attack" }, { type: "makeCamp" }] as const) {
      const r = step(s0, action, never);
      expect(r.state).toBe(s0);
      expect(r.messages[0]?.key).toBe("error.inEncounter");
    }
  });

  it("only there: no fighting or sneaking elsewhere", () => {
    for (const type of ["fight", "sneak"] as const) expect(step(withHero(), { type }, never).messages[0]?.key).toBe("error.notInBattle");
  });

  it("sneaking past: no battle, no rewards", () => {
    const s0 = met();
    // hunter: 12 + 1 reaches 13
    const r = step(s0, { type: "sneak" }, seq(d(12)));
    expect(r.state).toEqual({ ...s0, phase: { kind: "explore" } });
    expect(r.messages).toEqual([{ key: "check.sneak.success", params: { roll: 12, bonus: 1, target: 13 }, tone: "good" }]);
  });

  it("caught: one enemy strikes before initiative", () => {
    const r = step(met(), { type: "sneak" }, seq(d(11), d(11), d(1), d(12), d(4)));
    expect(r.messages.map((m) => m.key)).toEqual(["check.sneak.fail", "battle.hit", "battle.initiative", "battle.first"]);
    expect(r.state.phase.kind).toBe("battle");
    expect(r.state.character?.hp).toBe(75);
  });

  it("the rogue sneaks best", () => {
    expect(step(met(rogue), { type: "sneak" }, seq(d(7))).state.phase.kind).toBe("explore");
    expect(step(met(rogue), { type: "sneak" }, seq(d(6))).state.phase.kind).toBe("battle");
  });

  it("spotting an ambush avoids the free strike", () => {
    // hunter: 7 + 6 reaches 13; then only initiative
    const r = step(withHero(), WALK, seq(d(1), ONE, 0, d(7), d(12), d(4)));
    expect(r.messages.map((m) => m.key).slice(4)).toEqual(["check.spot.success", "battle.initiative", "battle.first"]);
    expect(r.state.character?.hp).toBe(80);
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
