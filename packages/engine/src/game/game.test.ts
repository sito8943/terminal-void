import { describe, expect, it } from "vitest";
import { createGame, never, step } from "../test/helpers";

describe("newGame", () => {
  it("creates the character", () => {
    const { state, messages } = step(createGame(), { type: "newGame", name: " Sito ", classKey: "rogue" }, never);
    expect(state.character?.name).toBe("Sito");
    expect(state.character?.stats.id).toBe("rogue");
    expect(messages[0]).toEqual({
      key: "game.welcome",
      params: { hero: "Sito", class: { ref: "class", id: "rogue", gender: "male" } },
      tone: "good",
    });
  });

  it("rejects invalid names without changing state", () => {
    const s0 = createGame();
    const { state, messages } = step(s0, { type: "newGame", name: "x1", classKey: "rogue" }, never);
    expect(state).toBe(s0);
    expect(messages[0]?.tone).toBe("error");
  });
});
