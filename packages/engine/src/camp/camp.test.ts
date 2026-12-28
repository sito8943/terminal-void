import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { ambushMax, canCampIn, createEnemy, d, inBattle, never, seq, step, TERMINAL_VOID, withHero } from "../test/helpers";
import type { Character, GameState } from "../types";

const inCamp = (hero: Partial<Character> = {}, turns = 0): GameState => ({
  ...withHero(hero),
  phase: { kind: "camp", turns },
});

describe("camp", () => {
  it("make camp → rest → break camp", () => {
    let state = step(withHero({ hp: 1 }), { type: "makeCamp" }, never).state;
    expect(state.phase).toEqual({ kind: "camp", turns: 0 });
    state = step(state, { type: "rest" }, seq(d(10), 0)).state;
    state = step(state, { type: "rest" }, seq(d(10), 0)).state;
    expect(state.phase).toEqual({ kind: "camp", turns: 2 });
    expect(state.character?.hp).toBe(7);
    const r = step(state, { type: "breakCamp" }, never);
    expect(r.state.phase).toEqual({ kind: "explore" });
    expect(r.messages[0]).toMatchObject({ key: "camp.broken", params: { turns: 2 } });
  });

  it("making camp sets the respawn room; breaking camp keeps it", () => {
    const made = step({ ...withHero(), room: "heap_wastes" }, { type: "makeCamp" }, never).state;
    expect(made.respawn).toBe("heap_wastes");
    expect(step(made, { type: "breakCamp" }, never).state.respawn).toBe("heap_wastes");
  });

  it("only rest, break camp and items while camping", () => {
    const s0 = inCamp();
    for (const action of [{ type: "move", to: "prompt_plaza" }, { type: "makeCamp" }, { type: "attack" }] as const) {
      const r = step(s0, action, never);
      expect(r.state).toBe(s0);
      expect(r.messages[0]?.key).toBe("error.inCamp");
    }
    expect(step(s0, { type: "buy", key: "potion" }, never).state).toBe(s0);
    expect(step(inCamp({ hp: 5 }), { type: "useItem", index: 0 }, never).state.character?.hp).toBe(12);
  });

  it("rest and break camp need a camp", () => {
    expect(step(withHero({ hp: 5 }), { type: "rest" }, never).messages[0]?.key).toBe("error.notCamping");
    expect(step(withHero(), { type: "breakCamp" }, never).messages[0]?.key).toBe("error.notCamping");
  });

  it("can't make camp in battle", () => {
    const s0 = inBattle("slime");
    expect(step(s0, { type: "makeCamp" }, never).state).toBe(s0);
  });
});

describe("ambush risk", () => {
  it("grows 1 per turn rested, from 1–3 up to 1–10", () => {
    expect([0, 1, 2, 7, 20].map(ambushMax)).toEqual([3, 4, 5, 10, 10]);
  });

  it("the same watch roll is safe early and an ambush later", () => {
    const calm = step(inCamp({ hp: 5 }, 0), { type: "rest" }, seq(d(4), 0));
    expect(calm.state.phase).toEqual({ kind: "camp", turns: 1 });
    expect(calm.messages[1]).toMatchObject({ key: "rest.watch", params: { roll: 4, ambushMax: 3 } });

    const ambush = step(inCamp({ hp: 5 }, 1), { type: "rest" }, seq(d(4), 0.7, d(1), d(12), d(12), d(3)));
    expect(ambush.state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "kobold" }] });
  });
});

describe("rest turn", () => {
  it("calm: heals half of the hit dice", () => {
    const { state, messages } = step(inCamp({ hp: 5 }), { type: "rest" }, seq(d(10), 0));
    expect(state.character?.hp).toBe(8);
    expect(messages.map((m) => m.key)).toEqual(["rest.start", "rest.watch", "rest.heal"]);
    expect(messages[0]).toMatchObject({ params: { turn: 1 } });
    expect(messages.at(-1)).toMatchObject({ params: { hp: 3, dice: "1d10+2", diceRoll: 3 } });
  });

  it("more dice at higher levels, capped at max HP", () => {
    // level 3 → 2d10+4 = 24; max HP at level 3 = 28, from 20 → +8
    const { state, messages } = step(inCamp({ level: 3, hp: 20 }), { type: "rest" }, seq(d(10), 0.99, 0.99));
    expect(state.character?.hp).toBe(28);
    expect(messages.at(-1)).toMatchObject({ params: { hp: 8, dice: "2d10+4", diceRoll: 24 } });
  });

  it("natural 20: perfect sleep, full HP", () => {
    const { state, messages } = step(inCamp({ hp: 2 }), { type: "rest" }, seq(d(20)));
    expect(state.character?.hp).toBe(12);
    expect(messages.at(-1)).toMatchObject({ key: "rest.perfect", params: { hp: 10 } });
  });

  it("ambushers come from the area's groups", () => {
    const camping = { ...inCamp({ hp: 5 }), room: "broken_bridge" as const };
    // The hunter spots the wolf (11 + 5 reaches 10 + its +3) and goes first.
    const { state } = step(camping, { type: "rest" }, seq(d(3), 0.99, d(11), d(20), d(1), d(1), d(1)));
    expect(state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "orc" }, { id: "wolf" }] });
  });

  it("ambush: battle, camp lost, no healing, the hero is surprised", () => {
    const { state, messages } = step(inCamp({ hp: 5 }), { type: "rest" }, seq(d(3), 0.7, d(1), d(18), d(4), d(3)));
    expect(state.phase).toMatchObject({ kind: "battle", enemies: [createEnemy("kobold")], order: ["hero", 0] });
    expect(state.character?.hp).toBe(5);
    expect(messages.map((m) => m.key)).toEqual([
      "rest.start",
      "rest.watch",
      "rest.ambush.1",
      "rest.ambush.appears",
      "check.spot.fail",
      "battle.initiative",
      "battle.initiative",
      "battle.order",
      "battle.turn",
    ]);
    expect(messages[5]?.params).toMatchObject({ roll: 4, other: 18, advantage: -1 });
  });

  it("spotting the ambush in time avoids the surprise", () => {
    const { state, messages } = step(inCamp({ hp: 5 }), { type: "rest" }, seq(d(3), 0.7, d(7), d(12), d(3)));
    expect(messages[4]?.key).toBe("check.spot.success");
    expect(messages[5]?.params).toMatchObject({ roll: 12, advantage: 0 });
    expect(state.character?.hp).toBe(5);
  });

  it("not needed at full HP (no roll, no turn spent)", () => {
    const s0 = inCamp();
    const r = step(s0, { type: "rest" }, never);
    expect(r.state).toBe(s0);
    expect(r.messages[0]?.key).toBe("rest.notNeeded");
  });
});

describe("rooms where camping is forbidden", () => {
  const room = Object.keys(TERMINAL_VOID.rooms)[0] ?? "";
  const game = { ...TERMINAL_VOID, rooms: { ...TERMINAL_VOID.rooms, [room]: { ...TERMINAL_VOID.rooms[room]!, canCamp: false } } };
  const engine = createEngine(game);
  const here = { ...withHero(), room };

  it("canCampIn is true unless the room says false", () => {
    expect(engine.canCampIn(room)).toBe(false);
    expect(canCampIn(room)).toBe(true);
    expect(engine.canCampIn("nowhere")).toBe(true);
  });

  it("makeCamp fails there with an error and leaves the state alone", () => {
    const r = engine.step(here, { type: "makeCamp" }, never);
    expect(r.state).toBe(here);
    expect(r.messages[0]).toMatchObject({ key: "error.noCampHere" });
  });

  it("makeCamp works in a room without the field", () => {
    expect(step(here, { type: "makeCamp" }, never).state.phase).toEqual({ kind: "camp", turns: 0 });
  });
});
