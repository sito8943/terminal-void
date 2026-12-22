import { describe, expect, it } from "vitest";
import { createEnemy } from "../character";
import { step } from "../step";
import { d, inBattle, never, seq, withHero } from "../test/helpers";
import type { Character, GameState } from "../types";
import { ambushMax } from "./utils";

const inCamp = (hero: Partial<Character> = {}, turns = 0): GameState => ({
  ...withHero(hero),
  phase: { kind: "camp", turns },
});

describe("camp", () => {
  it("make camp → rest → break camp", () => {
    let state = step(withHero({ hp: 50 }), { type: "makeCamp" }, never).state;
    expect(state.phase).toEqual({ kind: "camp", turns: 0 });
    state = step(state, { type: "rest" }, seq(d(10), 0, 0, 0, 0)).state;
    state = step(state, { type: "rest" }, seq(d(10), 0, 0, 0, 0)).state;
    expect(state.phase).toEqual({ kind: "camp", turns: 2 });
    expect(state.character?.hp).toBe(58);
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
    expect(step(s0, { type: "buy", kind: "item", key: "potion" }, never).state).toBe(s0);
    expect(step(inCamp({ hp: 50 }), { type: "useItem", index: 0 }, never).state.character?.hp).toBe(80);
  });

  it("rest and break camp need a camp", () => {
    expect(step(withHero({ hp: 50 }), { type: "rest" }, never).messages[0]?.key).toBe("error.notCamping");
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
    const calm = step(inCamp({ hp: 50 }, 0), { type: "rest" }, seq(d(4), 0, 0, 0, 0));
    expect(calm.state.phase).toEqual({ kind: "camp", turns: 1 });
    expect(calm.messages[1]).toMatchObject({ key: "rest.watch", params: { roll: 4, ambushMax: 3 } });

    const ambush = step(inCamp({ hp: 50 }, 1), { type: "rest" }, seq(d(4), 0, 0, d(1), d(11), d(1), d(12), d(3)));
    expect(ambush.state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "slime" }] });
  });
});

describe("rest turn", () => {
  it("calm: heals (level+3)d8", () => {
    const { state, messages } = step(inCamp({ hp: 50 }), { type: "rest" }, seq(d(10), 0, 0, 0, 0));
    expect(state.character?.hp).toBe(54);
    expect(messages.map((m) => m.key)).toEqual(["rest.start", "rest.watch", "rest.heal"]);
    expect(messages[0]).toMatchObject({ params: { turn: 1 } });
    expect(messages.at(-1)).toMatchObject({ params: { hp: 4, dice: "4d8", diceRoll: 4 } });
  });

  it("more dice at higher levels, capped at max HP", () => {
    // level 3 → 6d8, all 8s = 48; max HP at level 3 = 104, from 90 → +14
    const { state, messages } = step(inCamp({ level: 3, hp: 90 }), { type: "rest" }, seq(d(10), ...Array(6).fill(0.99)));
    expect(state.character?.hp).toBe(104);
    expect(messages.at(-1)).toMatchObject({ params: { hp: 14, dice: "6d8", diceRoll: 48 } });
  });

  it("natural 20: perfect sleep, full HP", () => {
    const { state, messages } = step(inCamp({ hp: 10 }), { type: "rest" }, seq(d(20)));
    expect(state.character?.hp).toBe(80);
    expect(messages.at(-1)).toMatchObject({ key: "rest.perfect", params: { hp: 70 } });
  });

  it("ambushers come from the area's pool", () => {
    const camping = { ...inCamp({ hp: 50 }), room: "broken_bridge" as const };
    const { state } = step(camping, { type: "rest" }, seq(d(3), 0, 0.99, d(1), d(11), d(1), d(12), d(3)));
    expect(state.phase).toMatchObject({ kind: "battle", enemies: [{ id: "orc" }] });
  });

  it("ambush: battle, camp lost, no healing, the enemy strikes first", () => {
    const { state, messages } = step(inCamp({ hp: 50 }), { type: "rest" }, seq(d(3), 0, 0, d(1), d(11), d(1), d(12), d(3)));
    expect(state.phase).toMatchObject({ kind: "battle", enemies: [createEnemy("slime")], heroFirst: true });
    expect(state.character?.hp).toBe(45);
    expect(messages.map((m) => m.key)).toEqual([
      "rest.start",
      "rest.watch",
      "rest.ambush.1",
      "rest.ambush.appears",
      "check.spot.fail",
      "battle.hit",
      "battle.initiative",
      "battle.first",
    ]);
  });

  it("spotting the ambush in time avoids the free strike", () => {
    const { state, messages } = step(inCamp({ hp: 50 }), { type: "rest" }, seq(d(3), 0, 0, d(7), d(12), d(3)));
    expect(messages.map((m) => m.key).slice(3)).toEqual(["rest.ambush.appears", "check.spot.success", "battle.initiative", "battle.first"]);
    expect(state.character?.hp).toBe(50);
  });

  it("not needed at full HP (no roll, no turn spent)", () => {
    const s0 = inCamp();
    const r = step(s0, { type: "rest" }, never);
    expect(r.state).toBe(s0);
    expect(r.messages[0]?.key).toBe("rest.notNeeded");
  });
});
