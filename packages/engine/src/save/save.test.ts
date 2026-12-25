import { describe, expect, it } from "vitest";
import { CLASSES, createCharacter, createGame, createWeapon, deserialize, xpToNextLevel } from "../test/helpers";
import { serialize } from ".";
import { msg, ref } from "../messages";

const POTION_DICE = { count: 2, sides: 4, bonus: 2 };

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
    const state = { ...createGame(), character: createCharacter("Sito", "rogue"), log: [msg("battle.hit", { attacker: "Sito", target: ref("enemy", "slime"), damage: 6, plus: 3, roll: 11, other: 0, advantage: 0, bonus: 5, ac: 8, crit: 20, dice: "1d4", diceRoll: 3 })] };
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

  it("whoever beat the old boss, the Lich, beat the Wight and gets its weapon, once", () => {
    const text = serialize({ ...createGame(), character: { ...createCharacter("Sito", "rogue"), defeatedEnemies: ["lich"] } });
    const loaded = deserialize(text)!;
    expect(loaded.character?.defeatedEnemies).toEqual(["wight"]);
    expect(loaded.character?.spareWeapons).toEqual([createWeapon("venom_dagger")]);
    expect(deserialize(serialize(loaded))).toEqual(loaded);
  });

  it("a weapon in the log of an older save is an item now", () => {
    const text = serialize({ ...createGame(), character: createCharacter("Sito", "rogue"), log: [msg("inventory.equipped", { weapon: ref("item", "sword"), old: ref("item", "dagger") })] });
    expect(deserialize(text.replaceAll('"ref":"item"', '"ref":"weapon"'))).toEqual(deserialize(text));
  });

  it("round-trips the room", () => {
    const state = { ...createGame(), character: createCharacter("Sito", "rogue"), room: "monster_crypt" as const, respawn: "null_nave" as const };
    expect(deserialize(serialize(state))).toMatchObject({ room: "monster_crypt", respawn: "null_nave" });
  });

  it("follows a room that was renamed, also in the log", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "rogue"), room: "monster_crypt", respawn: "monster_crypt", visited: ["null_nave", "monster_crypt"] }));
    const log = [{ key: "move.room", params: { room: { ref: "room", id: "monster_crypt" } }, tone: "story" }];
    const old = JSON.stringify({ ...save, log }).replaceAll("monster_crypt", "daemon_crypt");
    expect(deserialize(old)).toMatchObject({ room: "monster_crypt", respawn: "monster_crypt", visited: ["null_nave", "monster_crypt"], log });
  });

  it("older saves and unknown rooms start at the start room", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "rogue"), room: "monster_crypt" }));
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
      race: "human",
      gender: "male",
      stats: CLASSES.hunter,
      weapon: createWeapon("bow"),
      spareWeapons: [],
      inventory: [{ id: "potion", type: "potion", effect: { hp: POTION_DICE } }],
      // same level, same share of the way to the next one (64 of 150), full HP
      level: 3, hp: 28, mp: 0, xp: 256, gold: 105,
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
    expect(state?.character?.weapon).toEqual(createWeapon("war_hammer"));
    expect(state?.character?.inventory).toEqual([{ id: "potion", type: "potion", effect: { hp: POTION_DICE } }]);
    expect(state?.character?.defeatedEnemies).toEqual(["orc"]);
    expect(state?.log).toEqual([]);
  });

  it("migrates v2 flat numbers; unknown content keeps its flat value", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "rogue") }));
    save.version = 2;
    save.character.weapon = { id: "rusty_spoon", damage: 2 };
    save.character.inventory = [{ id: "potion", type: "potion", effect: { hp: 30 } }];
    const c = deserialize(JSON.stringify(save))?.character;
    expect(c?.weapon).toEqual({ id: "rusty_spoon", type: "weapon", damage: { count: 0, sides: 0, bonus: 2 } });
    expect(c?.inventory[0]).toMatchObject({ effect: { hp: POTION_DICE } });
  });

  it("a hero saved before stats gets the class's and race's stats of now, and no more HP than they give", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "warrior", "elf") }));
    save.character.stats = { id: "warrior", hitDie: 10, initiative: 1, armor: [[1, 17]], saves: ["con"] };
    save.character.hp = 99;
    const loaded = deserialize(JSON.stringify(save))?.character;
    expect(loaded?.stats).toEqual(createCharacter("Sito", "warrior", "elf").stats);
    expect(loaded?.hp).toBe(createCharacter("Sito", "warrior", "elf").hp);
  });

  it("known weapons load with their current dice and bonuses", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "rogue") }));
    save.character.weapon = { id: "dagger", damage: { count: 1, sides: 4, bonus: 1 } };
    expect(deserialize(JSON.stringify(save))?.character?.weapon).toEqual(createCharacter("Sito", "rogue").weapon);
    save.character.weapon = { id: "dagger", damage: "lots" };
    expect(deserialize(JSON.stringify(save))).toBeNull();
  });

  it("before v5: keeps level, gold and weapons, rescales HP and XP, and drops the log", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: { ...createCharacter("Sito", "warrior"), level: 8, gold: 90 } }));
    const old = { ...save, version: 4, log: [{ key: "battle.dodge", params: {}, tone: "warn" }], character: { ...save.character, hp: 200, xp: 200, stats: { id: "warrior", hp: 100 } } };
    const state = deserialize(JSON.stringify(old));
    expect(state?.character).toMatchObject({ level: 8, gold: 90, hp: 68, xp: Math.floor(xpToNextLevel(8) / 2), stats: CLASSES.warrior });
    expect(state?.log).toEqual([]);
    expect(deserialize(JSON.stringify({ ...old, character: { ...old.character, level: 34 } }))?.character).toMatchObject({ level: 20, xp: 0 });
  });

  it("gives old log lines the params they didn't have", () => {
    const save = JSON.parse(serialize({ ...createGame(), character: createCharacter("Sito", "mage") }));
    const log = [
      { key: "battle.spell.shield", params: { hero: "Sito", ac: 5, cost: 2 }, tone: "good" },
      { key: "battle.skill.dodge", params: { hero: "Sito", attacker: ref("enemy", "orc") }, tone: "good" },
    ];
    expect(deserialize(JSON.stringify({ ...save, log }))?.log).toMatchObject([
      { params: { spell: ref("spell", "shield"), ac: 5 } },
      { params: { share: 0.5 } },
    ]);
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
