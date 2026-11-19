import { describe, expect, it } from "vitest";
import { createCharacter, createEnemy } from "./character";
import { createRng } from "./rng";
import { createGame, rollEvent, shopOffers, step, type Action } from "./step";
import { deepFreeze, seq } from "./test/helpers";
import type { Character, GameState } from "./types";

const withHero = (overrides: Partial<Character> = {}): GameState => ({
  ...createGame(),
  character: { ...createCharacter("Sito", "hunter"), ...overrides },
});

const inBattle = (enemyKey: "slime" | "orc", hero: Partial<Character> = {}): GameState => ({
  ...withHero(hero),
  phase: { kind: "battle", enemy: createEnemy(enemyKey, 1) },
});

const never = () => {
  throw new Error("rng should not be used");
};

describe("newGame", () => {
  it("creates the character", () => {
    const { state, messages } = step(createGame(), { type: "newGame", name: " Sito ", classKey: "rogue" }, never);
    expect(state.character?.name).toBe("Sito");
    expect(state.character?.stats.name).toBe("Rogue");
    expect(messages[0]?.text).toBe("Welcome, Sito the Rogue...");
  });

  it("rejects invalid names without changing state", () => {
    const s0 = createGame();
    const { state, messages } = step(s0, { type: "newGame", name: "x1", classKey: "rogue" }, never);
    expect(state).toBe(s0);
    expect(messages[0]?.tone).toBe("error");
  });
});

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
    expect(state.phase).toMatchObject({ kind: "battle", enemy: { name: "Orc", level: 2 } });
    expect(state.log).toEqual(["Battle started: Sito vs Orc (level 2)"]);
  });

  it("treasure adds 5–20 gold", () => {
    const { state, messages } = step(withHero({ gold: 10 }), { type: "explore" }, seq(0.9, 0));
    expect(state.character?.gold).toBe(15);
    expect(messages.at(-1)?.text).toBe("You found 5 gold! Total: 15");
  });

  it("nothing event leaves state untouched", () => {
    const s0 = withHero();
    expect(step(s0, { type: "explore" }, seq(0.7)).state).toBe(s0);
  });

  it("needs a character", () => {
    expect(step(createGame(), { type: "explore" }, never).messages[0]?.tone).toBe("error");
  });
});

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

describe("inventory", () => {
  it("uses a potion when hurt", () => {
    const { state, messages } = step(withHero({ hp: 70 }), { type: "useItem", index: 0 }, never);
    expect(state.character?.hp).toBe(80);
    expect(state.character?.inventory).toHaveLength(1);
    expect(messages[0]?.text).toBe("You used Potion and recovered 10 HP.");
  });

  it("does not waste a potion at full HP", () => {
    const s0 = withHero();
    expect(step(s0, { type: "useItem", index: 0 }, never).state).toBe(s0);
  });
});

describe("shop", () => {
  it("only offers weapons better than the equipped one", () => {
    const names = (c: Character) => shopOffers(c).map((o) => o.name);
    expect(names(createCharacter("Sito", "hunter"))).toEqual(["Potion", "Sword", "Axe", "War Hammer"]);
    expect(names(createCharacter("Sito", "warrior"))).toEqual(["Potion", "Axe", "War Hammer"]);
  });

  it("buying a weapon pays and equips it", () => {
    const { state } = step(withHero({ gold: 100 }), { type: "buy", kind: "weapon", key: "axe" }, never);
    expect(state.character?.gold).toBe(20);
    expect(state.character?.weapon).toEqual({ name: "Axe", damage: 7 });
  });

  it("buying a potion adds it to the bag", () => {
    const { state } = step(withHero({ gold: 15 }), { type: "buy", kind: "item", key: "potion" }, never);
    expect(state.character?.gold).toBe(0);
    expect(state.character?.inventory).toHaveLength(3);
  });

  it("fails without enough gold", () => {
    const s0 = withHero({ gold: 10 });
    const r = step(s0, { type: "buy", kind: "item", key: "potion" }, never);
    expect(r.state).toBe(s0);
    expect(r.messages[0]?.text).toBe("Not enough gold. You need 15 gold.");
  });

  it("refuses weapons that are not an upgrade", () => {
    const s0 = withHero({ gold: 999, weapon: { name: "Axe", damage: 7 } });
    expect(step(s0, { type: "buy", kind: "weapon", key: "sword" }, never).state).toBe(s0);
  });
});

describe("engine properties", () => {
  const play = (seed: number) => {
    const rng = createRng(seed);
    let state = step(createGame(), { type: "newGame", name: "Sito", classKey: "warrior" }, rng).state;
    const all: string[] = [];
    for (let i = 0; i < 200; i++) {
      const action: Action = state.phase.kind === "battle" ? { type: "attack" } : { type: "explore" };
      const r = step(deepFreeze(state), action, rng);
      state = r.state;
      all.push(...r.messages.map((m) => m.text));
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
