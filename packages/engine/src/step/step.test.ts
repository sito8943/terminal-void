import { describe, expect, it } from "vitest";
import { type Action } from ".";
import { createRng } from "../rng";
import { lookup } from "../game-data";
import { START_ROOM, TERMINAL_VOID, createGame, deepFreeze, step } from "../test/helpers";

describe("engine properties", () => {
  const play = (seed: number) => {
    const rng = createRng(seed);
    let state = step(createGame(), { type: "newGame", name: "Sito", classKey: "warrior" }, rng).state;
    const all: string[] = [];
    for (let i = 0; i < 200; i++) {
      const { exits } = lookup(TERMINAL_VOID, "rooms", state.room);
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
