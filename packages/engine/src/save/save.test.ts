import { describe, expect, it } from "vitest";
import { createCharacter, createWeapon } from "../character";
import { deserialize, serialize } from ".";
import { createGame } from "../game";
import { CLASSES } from "../data";
import { msg, ref } from "../messages";

const POTION_DICE = { count: 4, sides: 6, bonus: 16 };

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
  defeated_enemies: ["Boar", "Slime", "Bandit"],
});

describe("save", () => {
  it("round-trips character and log", () => {
    const state = { ...createGame(), character: createCharacter("Sito", "rogue"), log: [msg("battle.hit", { attacker: "Sito", target: ref("enemy", "slime"), damage: 3, roll: 11, fumble: 1, crit: 20, dodgeRoll: 1, defense: 0, dodgeTarget: 20, dice: "1d4+1", diceRoll: 3 })] };
    expect(deserialize(serialize(state))).toEqual(state);
  });

  it("round-trips the weapons in the bag; older saves have none, broken and repeated ones are dropped", () => {
    const character = { ...createCharacter("Sito", "rogue"), spareWeapons: [createWeapon("sword"), createWeapon("axe")] };
    const text = serialize({ ...createGame(), character });
    expect(deserialize(text)?.character).toEqual(character);
    const load = (spareWeapons: unknown) => {
      const save = JSON.parse(text);
      return deserialize(JSON.stringify({ ...save, character: { ...save.character, spareWeapons } }))?.character?.spareWeapons.map((w) => w.id);
    };
    expect(load(undefined)).toEqual([]);
    expect(load("axe")).toEqual([]);
    const [sword] = character.spareWeapons;
    expect(load([sword, sword, 7, { id: "axe" }, createWeapon("dagger")])).toEqual(["sword"]);
  });

  it("heroes who beat the Lich before it had a reward get the weapon when loading, once", () => {
    const text = serialize({ ...createGame(), character: { ...createCharacter("Sito", "rogue"), defeatedEnemies: ["lich"] } });
    const loaded = deserialize(text)!;
    expect(loaded.character?.spareWeapons).toEqual([createWeapon("venom_dagger")]);
    expect(deserialize(serialize(loaded))).toEqual(loaded);
  });

  it("round-trips the room", () => {
    const state = { ...createGame(), character: createCharacter("Sito", "rogue"), room: "daemon_crypt" as const, respawn: "null_nave" as const };
    expect(deserialize(serialize(state))).toMatchObject({ room: "daemon_crypt", respawn: "null_nave" });
  });

  it("older saves and unknown rooms start at the start room", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "rogue"), room: "daemon_crypt" }));
    expect(deserialize(JSON.stringify({ ...save, version: 3, room: undefined, respawn: undefined }))).toMatchObject({ room: "edge_of_void", respawn: "edge_of_void" });
    expect(deserialize(JSON.stringify({ ...save, room: "moon_base", respawn: "moon_base" }))).toMatchObject({ room: "edge_of_void", respawn: "edge_of_void" });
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
        id: "hunter", hp: 80, mp: 30, atk: 11, defense: 1,
        hpMultiplier: 1.2, mpMultiplier: 0.8, atkMultiplier: 1.2, defenseMultiplier: 0.4,
      },
      // flat Python numbers become the current dice
      weapon: { id: "bow", damage: { count: 1, sides: 8, bonus: 2 }, crit: 17 },
      spareWeapons: [],
      inventory: [{ id: "potion", type: "potion", effect: { hp: { count: 4, sides: 6, bonus: 16 } } }],
      level: 3, hp: 73, mp: 38, xp: 64, gold: 105,
      // known prefab enemies become ids; unknown (D&D API) names stay as they were
      defeatedEnemies: ["Bandit", "Boar", "slime"],
    });
  });

  it("migrates a v1 save (names → ids, string log dropped)", () => {
    const v1 = JSON.stringify({
      version: 1,
      character: {
        name: "Sito",
        stats: { ...CLASSES.warrior, id: undefined, name: "Warrior" },
        weapon: { name: "War Hammer", damage: 10 },
        inventory: [{ name: "Potion", description: "Restores 30 HP.", type: "potion", effect: { hp: 30 } }],
        level: 1, hp: 100, mp: 20, xp: 0, gold: 0,
        defeatedEnemies: ["Orc"],
      },
      log: ["Sito defeated Orc (+41 XP, +15 gold)"],
    });
    const state = deserialize(v1);
    expect(state?.character?.stats.id).toBe("warrior");
    expect(state?.character?.weapon).toEqual({ id: "war_hammer", damage: { count: 2, sides: 8, bonus: 1 } });
    expect(state?.character?.inventory).toEqual([{ id: "potion", type: "potion", effect: { hp: { count: 4, sides: 6, bonus: 16 } } }]);
    expect(state?.character?.defeatedEnemies).toEqual(["orc"]);
    expect(state?.log).toEqual([]);
  });

  it("migrates v2 flat numbers; unknown content keeps its flat value", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "rogue") }));
    save.version = 2;
    save.character.weapon = { id: "rusty_spoon", damage: 2 };
    save.character.inventory = [{ id: "potion", type: "potion", effect: { hp: 30 } }];
    const c = deserialize(JSON.stringify(save))?.character;
    expect(c?.weapon).toEqual({ id: "rusty_spoon", damage: { count: 0, sides: 0, bonus: 2 } });
    expect(c?.inventory[0]?.effect.hp).toEqual(POTION_DICE);
  });

  it("known weapons load with their current dice and bonuses", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "rogue") }));
    save.character.weapon = { id: "dagger", damage: { count: 1, sides: 4, bonus: 1 } };
    expect(deserialize(JSON.stringify(save))?.character?.weapon).toEqual(createCharacter("Sito", "rogue").weapon);
    save.character.weapon = { id: "dagger", damage: "lots" };
    expect(deserialize(JSON.stringify(save))).toBeNull();
  });

  it("drops malformed log entries", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "rogue") }));
    save.log = [{ key: "battle.noPotions", params: {}, tone: "warn" }, "old string", { key: 1 }];
    expect(deserialize(JSON.stringify(save))?.log).toEqual([{ key: "battle.noPotions", params: {}, tone: "warn" }]);
  });

  it.each([["not json"], ["null"], ["{}"], [JSON.stringify({ version: 1, character: { name: "x" } })]])(
    "returns null for invalid save %j",
    (text) => {
      expect(deserialize(text)).toBeNull();
    },
  );
});
