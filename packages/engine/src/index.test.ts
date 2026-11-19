import { describe, expect, it } from "vitest";
import { createGame, step } from "./index";

describe("engine", () => {
  it("advances turn without mutating state", () => {
    const s0 = createGame();
    const { state } = step(s0, { type: "noop" }, () => 0.5);
    expect(state.turn).toBe(1);
    expect(s0.turn).toBe(0);
  });
});
