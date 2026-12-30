import { describe, expect, it } from "vitest";
import type { Rng } from "../rng";
import { createEngine } from "../engine";
import { type Action } from "../step";
import { type RoomKey, TERMINAL_VOID, createCharacter, createEnemy, createGame, d, never, rollEvent, seq, step, withHero } from "../test/helpers";
import type { Character, GameState } from "../types";

const metIn = (room: RoomKey, to: RoomKey, level: number, pick: number) => {
  const { state } = step({ ...withHero({ level }), room }, { type: "move", to }, seq(d(5), pick));
  expect(state.room).toBe(to);
  return state.phase.kind === "encounter" ? state.phase.enemies.map((e) => e.id) : [];
};

const walked = (over: Partial<Character> = {}) => step(withHero(over), WALK, seq(d(5), 0.7)).state;

const at = (room: RoomKey): GameState => ({ ...withHero(), room });

const keys = (r: { messages: { key: string }[] }) => r.messages.map((m) => m.key);

const KOBOLD = { ref: "enemy", id: "kobold" };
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

  it("battle: spawns a group and everyone rolls initiative; enemies that hadn't seen the hero are surprised", () => {
    const { state, messages } = walkAndFight(withHero(), seq(d(5), 0.7, d(15), d(9), d(18)));
    expect(state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "kobold" }], order: ["hero", 0] });
    expect(messages[0]).toEqual({ key: "move.room", params: { room: { ref: "room", id: "prompt_plaza" } }, tone: "story" });
    expect(messages[1]).toEqual({ key: "explore.roll", params: { roll: 5, surpriseMax: 1, battleMax: 13, nothingMax: 18 }, tone: "info" });
    expect(messages.slice(-4)).toEqual([
      { key: "battle.initiative", params: { name: "Sito", bonus: 3, roll: 15, other: 0, advantage: 0 }, tone: "info" },
      { key: "battle.initiative", params: { name: KOBOLD, bonus: 2, roll: 9, other: 18, advantage: -1 }, tone: "info" },
      { key: "battle.order", params: { names: ["Sito", KOBOLD] }, tone: "info" },
      { key: "battle.turn", params: { hero: "Sito" }, tone: "info" },
    ]);
  });

  it("whoever rolls more than the hero acts before the menu opens; ties go to the hero", () => {
    const fast = walkAndFight(withHero(), seq(d(5), 0.7, d(3), d(12), d(12), d(2)));
    expect(fast.state.phase).toMatchObject({ order: [0, "hero"] });
    expect(fast.messages.slice(-2).map((m) => m.key)).toEqual(["battle.miss", "battle.turn"]);
    const tie = walkAndFight(withHero(), seq(d(5), 0.7, d(7), d(12), d(8))).state;
    expect(tie.phase).toMatchObject({ order: ["hero", 0] });
  });

  it("an ambush the hero doesn't spot: initiative with disadvantage", () => {
    const { state, messages } = step(withHero(), WALK, seq(d(1), 0, d(1), d(19), d(12), d(4)));
    expect(messages.slice(1, 5).map((m) => m.key)).toEqual(["explore.roll", "explore.surprise.1", "explore.surprise.appears", "check.spot.fail"]);
    expect(messages[5]?.params).toMatchObject({ name: "Sito", roll: 12, other: 19, advantage: -1 });
    expect(state.phase).toMatchObject({ kind: "battle", order: ["hero", 0] });
  });

  it("the hero can fall before their first turn", () => {
    // spot fails, hero 1 and 1, slime 20, attack 19 hits
    const { state, messages } = step(withHero({ hp: 1 }), WALK, seq(d(1), 0, d(1), d(1), d(1), d(20), d(19), 0));
    expect(state.phase.kind).toBe("explore");
    expect(state.character?.hp).toBe(12);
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
    expect(r.state).toEqual({ ...s0, room: "prompt_plaza", visited: ["edge_of_void", "prompt_plaza"] });
    expect(r.messages.map((m) => m.key)).toEqual(["move.room", "explore.roll", "explore.nothing.1", "explore.nothing.2", "explore.nothing.3"]);
  });

  it("enemies come from the area the hero walks into, by level", () => {
    expect(metIn("edge_of_void", "prompt_plaza", 1, 0.99)).toEqual(["kobold"]);
    expect(metIn("edge_of_void", "prompt_plaza", 1, 0)).toEqual(["goblin"]);
    expect(metIn("edge_of_void", "prompt_plaza", 3, 0.99)).toEqual(["worg"]);
    expect(metIn("cache_shrine", "broken_bridge", 3, 0)).toEqual(["wolf"]);
    expect(metIn("cache_shrine", "broken_bridge", 6, 0)).toEqual(["wolf", "wolf"]);
    expect(metIn("root_altar", "syscall_gate", 8, 0.7)).toEqual(["troll"]);
  });

  it("needs a character", () => {
    expect(step(createGame(), WALK, never).messages[0]?.tone).toBe("error");
  });
});

describe("encounter", () => {
  const rogue = createCharacter("Ada", "rogue");

  it("enemies that haven't seen the hero wait for a decision", () => {
    const s0 = walked();
    expect(s0.phase).toMatchObject({ kind: "encounter", enemies: [{ id: "kobold" }] });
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
    const s0 = walked();
    // The hunter's DEX (+3): 5 + 3 reaches 10 + the slime's WIS (−2).
    const r = step(s0, { type: "sneak" }, seq(d(5)));
    expect(r.state).toEqual({ ...s0, phase: { kind: "explore" } });
    expect(r.messages).toEqual([{ key: "check.sneak.success", params: { roll: 5, bonus: 3, target: 8 }, tone: "good" }]);
  });

  it("caught: the hero is surprised", () => {
    const r = step(walked(), { type: "sneak" }, seq(d(4), d(19), d(12), d(4)));
    expect(r.messages[0]?.key).toBe("check.sneak.fail");
    expect(r.messages[1]?.params).toMatchObject({ roll: 12, other: 19, advantage: -1 });
    expect(r.state.phase.kind).toBe("battle");
  });

  it("the rogue sneaks best", () => {
    // Rogue: +7 against the slime's 8, so even a 1 gets past; the hunter (+3) needs a 5.
    expect(step(walked(rogue), { type: "sneak" }, seq(d(1))).state.phase.kind).toBe("explore");
    expect(step(walked(), { type: "sneak" }, seq(d(4), d(20), d(20), d(1))).state.phase.kind).toBe("battle");
  });

  it("spotting an ambush avoids the surprise", () => {
    const r = step(withHero(), WALK, seq(d(1), 0.7, d(7), d(12), d(4)));
    expect(r.messages[4]?.key).toBe("check.spot.success");
    expect(r.messages[5]?.params).toMatchObject({ roll: 12, advantage: 0 });
  });
});

describe("a game without sneak and spot", () => {
  const { sneak: _sneak, spot: _spot, ...checks } = TERMINAL_VOID.checks;
  const bare = createEngine({ ...TERMINAL_VOID, checks });

  it("an ambush is never a surprise: no roll, a plain battle", () => {
    const r = bare.step(withHero(), WALK, seq(d(1), 0.7, d(7), d(12), d(4)));
    expect(r.state.phase.kind).toBe("battle");
    expect(keys(r).some((key) => key.startsWith("check."))).toBe(false);
  });

  it("there is no sneaking past an encounter: the action fails and the encounter stays", () => {
    const state: GameState = { ...withHero(), phase: { kind: "encounter", enemies: [createEnemy("goblin")] } };
    const r = bare.step(state, { type: "sneak" }, never);
    expect(r.state).toBe(state);
    expect(keys(r)).toEqual(["error.noSneak"]);
    expect(bare.step(state, { type: "fight" }, seq(d(10), d(10), d(10), d(10))).state.phase.kind).toBe("battle");
  });
});

describe("move", () => {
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

const quiet = (...rooms: string[]) =>
  createEngine({ ...TERMINAL_VOID, rooms: { ...TERMINAL_VOID.rooms, ...Object.fromEntries(rooms.map((id) => [id, { ...TERMINAL_VOID.rooms[id]!, quiet: true }])) } });

describe("quiet rooms", () => {
  it("arriving prints only the arrival lines: no roll, no rng, no battle", () => {
    const r = quiet("prompt_plaza").step(withHero(), WALK, never);
    expect(keys(r)).toEqual(["move.room"]);
    expect(r.state.room).toBe("prompt_plaza");
    expect(r.state.phase.kind).toBe("explore");
  });

  it("a boss that waits there still fights", () => {
    const r = quiet("panic_throne").step({ ...withHero({ level: 5 }), room: "core_dump" as RoomKey }, { type: "move", to: "panic_throne" as RoomKey }, seq(d(10), d(10), d(10), d(10)));
    expect(keys(r)).toContain("boss.appears");
  });

  it("a room that is not quiet rolls as before", () => {
    expect(keys(step(withHero(), WALK, seq(d(14))))).toContain("explore.roll");
  });
});
