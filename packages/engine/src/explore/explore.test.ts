import { describe, expect, it } from "vitest";
import { rollEvent } from ".";
import { createGame } from "../game";
import { step } from "../step";
import { never, seq, withHero } from "../test/helpers";

describe("explore", () => {
  it("rolls events with 65/25/10 chances", () => {
    expect(rollEvent(seq(0))).toBe("battle");
    expect(rollEvent(seq(0.64))).toBe("battle");
    expect(rollEvent(seq(0.65))).toBe("nothing");
    expect(rollEvent(seq(0.89))).toBe("nothing");
    expect(rollEvent(seq(0.9))).toBe("treasure");
  });

  it("battle event spawns an enemy at the hero's level", () => {
    const { state } = step(withHero({ level: 2 }), { type: "explore" }, seq(0, 0.99));
    expect(state.phase).toMatchObject({ kind: "battle", enemy: { id: "orc", level: 2 } });
    expect(state.log).toEqual([
      { key: "log.started", params: { hero: "Sito", enemy: { ref: "enemy", id: "orc" }, level: 2 }, tone: "info" },
    ]);
  });

  it("treasure adds 5–20 gold", () => {
    const { state, messages } = step(withHero({ gold: 10 }), { type: "explore" }, seq(0.9, 0));
    expect(state.character?.gold).toBe(15);
    expect(messages.at(-1)).toMatchObject({ key: "explore.treasure.found", params: { gold: 5, total: 15 } });
  });

  it("nothing event leaves state untouched", () => {
    const s0 = withHero();
    expect(step(s0, { type: "explore" }, seq(0.7)).state).toBe(s0);
  });

  it("needs a character", () => {
    expect(step(createGame(), { type: "explore" }, never).messages[0]?.tone).toBe("error");
  });
});
