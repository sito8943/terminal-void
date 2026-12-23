import { describe, expect, it } from "vitest";
import { step, type Action } from ".";
import { ROOMS, START_ROOM } from "../data";
import { createGame } from "../game";
import { createRng } from "../rng";
import { deepFreeze } from "../test/helpers";

describe("engine properties", () => {
  const play = (seed: number) => {
    const rng = createRng(seed);
    let state = step(createGame(), { type: "newGame", name: "Sito", classKey: "warrior" }, rng).state;
    const all: string[] = [];
    for (let i = 0; i < 200; i++) {
      const exits = ROOMS[state.room].exits;
      const action: Action =
        state.phase.kind === "battle"
          ? { type: state.phase.budget.actions > 0 ? "attack" : "endTurn" }
          : state.phase.kind === "encounter"
            ? { type: i % 2 ? "fight" : "sneak" }
            : { type: "move", to: exits[i % exits.length] ?? START_ROOM };
      const r = step(deepFreeze(state), action, rng);
      state = r.state;
      all.push(...r.messages.map((m) => JSON.stringify(m)));
    }
    return { state, all };
  };

  it("never mutates the input state", () => {
    expect(() => play(1)).not.toThrow();
  });

  it("same seed → same game (replayable)", () => {
    expect(play(42)).toEqual(play(42));
    expect(play(42).all).not.toEqual(play(43).all);
  });
});
