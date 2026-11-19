import { describe, expect, it } from "vitest";
import { step } from "../step";
import { inBattle, never, seq } from "../test/helpers";

describe("battle", () => {
  it("attack: hero hits, enemy hits back", () => {
    const { state, messages } = step(inBattle("slime"), { type: "attack" }, never);
    expect(messages.map((m) => m.text)).toEqual([
      "Sito hits Slime for 15 damage.",
      "Slime hits Sito for 5 damage.",
    ]);
    expect(state.character?.hp).toBe(75);
    expect(state.phase).toMatchObject({ kind: "battle", enemy: { hp: 25 } });
  });

  it("victory gives XP, gold, records the enemy and heals 10%", () => {
    let state = inBattle("slime");
    for (let i = 0; i < 3; i++) state = step(state, { type: "attack" }, never).state;
    const c = state.character!;
    expect(state.phase.kind).toBe("explore");
    expect(c.hp).toBe(70 + 8); // two enemy hits, then +10% of 80
    expect(c.xp).toBe(21);
    expect(c.gold).toBe(2);
    expect(c.defeatedEnemies).toEqual(["Slime"]);
    expect(state.log.at(-1)).toBe("Sito defeated Slime (+21 XP, +2 gold)");
  });

  it("victory can level up", () => {
    let state = inBattle("slime", { xp: 40 });
    let messages: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = step(state, { type: "attack" }, never);
      state = r.state;
      messages = r.messages.map((m) => m.text);
    }
    expect(state.character?.level).toBe(2);
    expect(messages).toContain("Level up! You are now level 2!");
  });

  it("defeat fully heals and returns to explore", () => {
    const { state, messages } = step(inBattle("orc", { hp: 1 }), { type: "attack" }, never);
    expect(state.phase.kind).toBe("explore");
    expect(state.character?.hp).toBe(80);
    expect(messages.at(-1)?.text).toBe("You wake up at the edge of the void, fully healed.");
    expect(state.log.at(-1)).toBe("Sito was defeated by Orc");
  });

  it("potion heals, is consumed, enemy still attacks", () => {
    const { state } = step(inBattle("slime", { hp: 40 }), { type: "usePotion" }, never);
    expect(state.character?.hp).toBe(40 + 30 - 5);
    expect(state.character?.inventory).toHaveLength(1);
  });

  it("no potions: no enemy turn", () => {
    const s0 = inBattle("slime", { inventory: [] });
    const { state, messages } = step(s0, { type: "usePotion" }, never);
    expect(state).toBe(s0);
    expect(messages[0]?.text).toBe("You have no potions!");
  });

  it("flee succeeds below 50%", () => {
    const { state } = step(inBattle("slime"), { type: "flee" }, seq(0.49));
    expect(state.phase.kind).toBe("explore");
    expect(state.log.at(-1)).toBe("Sito fled from Slime");
  });

  it("failed flee lets the enemy attack", () => {
    const { state, messages } = step(inBattle("slime"), { type: "flee" }, seq(0.5));
    expect(state.phase.kind).toBe("battle");
    expect(state.character?.hp).toBe(75);
    expect(messages[0]?.text).toBe("You failed to escape!");
    expect(state.log).toEqual(["Sito failed to flee from Slime", "Slime hits Sito for 5 damage."]);
  });

  it("blocks non-battle actions mid-battle", () => {
    const s0 = inBattle("slime");
    expect(step(s0, { type: "explore" }, never).state).toBe(s0);
  });
});
