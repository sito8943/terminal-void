import { describe, expect, it } from "vitest";
import { step } from "../step";
import { d, inBattle, never, seq, withHero } from "../test/helpers";

describe("rest", () => {
  it("calm night: heals (level+3)d8", () => {
    // watch 10, 4d8 all 1s → 4
    const { state, messages } = step(withHero({ hp: 50 }), { type: "rest" }, seq(d(10), 0, 0, 0, 0));
    expect(state.character?.hp).toBe(54);
    expect(messages.map((m) => m.key)).toEqual(["rest.start", "rest.watch", "rest.heal"]);
    expect(messages.at(-1)).toMatchObject({ params: { hp: 4, dice: "4d8", diceRoll: 4 } });
  });

  it("more dice at higher levels, capped at max HP", () => {
    // level 3 → 6d8, all 8s = 48; max HP at level 3 = 104, from 90 → +14
    const { state, messages } = step(withHero({ level: 3, hp: 90 }), { type: "rest" }, seq(d(10), ...Array(6).fill(0.99)));
    expect(state.character?.hp).toBe(104);
    expect(messages.at(-1)).toMatchObject({ params: { hp: 14, dice: "6d8", diceRoll: 48 } });
  });

  it("natural 20: perfect sleep, full HP", () => {
    const { state, messages } = step(withHero({ hp: 10 }), { type: "rest" }, seq(d(20)));
    expect(state.character?.hp).toBe(80);
    expect(messages.at(-1)).toMatchObject({ key: "rest.perfect", params: { hp: 70 } });
  });

  it("watch 1–4: ambushed, no healing, the enemy strikes first", () => {
    // watch 4, slime, slime hits (11, dodge 1), initiative 12 vs 3
    const { state, messages } = step(withHero({ hp: 50 }), { type: "rest" }, seq(d(4), 0, d(11), d(1), d(12), d(3)));
    expect(state.phase).toMatchObject({ kind: "battle", enemy: { id: "slime" }, heroFirst: true });
    expect(state.character?.hp).toBe(45);
    expect(messages.map((m) => m.key)).toEqual([
      "rest.start",
      "rest.watch",
      "rest.ambush.1",
      "rest.ambush.appears",
      "battle.hit",
      "battle.initiative",
      "battle.first",
    ]);
  });

  it("watch 5 is already a calm night", () => {
    const { state } = step(withHero({ hp: 50 }), { type: "rest" }, seq(d(5), 0, 0, 0, 0));
    expect(state.phase.kind).toBe("explore");
  });

  it("not needed at full HP (no roll)", () => {
    const s0 = withHero();
    const r = step(s0, { type: "rest" }, never);
    expect(r.state).toBe(s0);
    expect(r.messages[0]?.key).toBe("rest.notNeeded");
  });

  it("can't rest in battle", () => {
    const s0 = inBattle("slime", { hp: 10 });
    expect(step(s0, { type: "rest" }, never).state).toBe(s0);
  });
});
