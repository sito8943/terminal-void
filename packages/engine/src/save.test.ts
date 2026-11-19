import { describe, expect, it } from "vitest";
import { createCharacter } from "./character";
import { deserialize, serialize } from "./save";
import { createGame } from "./step";

// game_data.json written by the Python midterm
const PYTHON_SAVE = JSON.stringify({
  name: "Sito", level: 3, hp: 73, mp: 38, xp: 64, gold: 105,
  cclass: {
    name: "Hunter", hp: 80, mp: 30, atk: 11, defense: 1,
    hp_multiplier: 1.2, mp_multiplier: 0.8, atk_multiplier: 1.2, defense_multiplier: 0.4,
  },
  weapon: { name: "Bow", damage: 4 },
  inventory: {
    items: [{ name: "Potion", description: "Restores 30 HP.", item_type: "potion", effect: { hp: 30 } }],
  },
  defeated_enemies: ["Boar", "Bandit"],
});

describe("save", () => {
  it("round-trips character and log", () => {
    const state = { ...createGame(), character: createCharacter("Sito", "rogue"), log: ["a", "b"] };
    expect(deserialize(serialize(state))).toEqual(state);
  });

  it("loads in explore phase even if saved mid-battle", () => {
    const state = { ...createGame(), character: createCharacter("Sito", "rogue") };
    expect(deserialize(serialize(state))?.phase).toEqual({ kind: "explore" });
  });

  it("refuses to save without a character", () => {
    expect(() => serialize(createGame())).toThrow();
  });

  it("imports a Python midterm save", () => {
    const state = deserialize(PYTHON_SAVE);
    expect(state?.character).toEqual({
      name: "Sito",
      stats: {
        name: "Hunter", hp: 80, mp: 30, atk: 11, defense: 1,
        hpMultiplier: 1.2, mpMultiplier: 0.8, atkMultiplier: 1.2, defenseMultiplier: 0.4,
      },
      weapon: { name: "Bow", damage: 4 },
      inventory: [{ name: "Potion", description: "Restores 30 HP.", type: "potion", effect: { hp: 30 } }],
      level: 3, hp: 73, mp: 38, xp: 64, gold: 105,
      defeatedEnemies: ["Bandit", "Boar"],
    });
  });

  it.each([["not json"], ["null"], ["{}"], [JSON.stringify({ version: 1, character: { name: "x" } })]])(
    "returns null for invalid save %j",
    (text) => {
      expect(deserialize(text)).toBeNull();
    },
  );
});
