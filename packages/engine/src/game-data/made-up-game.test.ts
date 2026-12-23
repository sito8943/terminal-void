// The engine with a game that shares no id with Terminal Void: nothing of one game is written into the rules.

import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { dice } from "../dice";
import * as publicApi from "../index";
import { d, keysOf, seq, TERMINAL_VOID } from "../test/helpers";
import type { GameData } from "./types";

const check = { expert: "knight", target: 10 };

const TINY: GameData = {
  weapons: { club: { id: "club", damage: dice(0, 0, 20) } },
  classes: {
    knight: { id: "knight", hitDie: 12, initiative: 20, armor: [[1, 18]] },
    witch: { id: "witch", hitDie: 6, initiative: 1, armor: [[1, 12]], caster: true },
  },
  starterWeapons: { knight: "club", witch: "club" },
  legendaryWeapons: {},
  spells: { spark: { id: "spark", class: "witch", level: 1, target: "enemy", cost: 0, roll: "attack", power: dice(1, 8) } },
  skills: {},
  items: { tonic: { id: "tonic", type: "potion", effect: { hp: dice(0, 0, 5) } } },
  enemies: {
    rat: { hp: 4, ac: 5, initiative: -5, attack: { bonus: 0, damage: dice(0, 0, 1), count: 1 }, saves: { dex: 0, con: 0, wis: 0 }, xpReward: 10, goldReward: 1 },
  },
  titles: {},
  shopItems: { tonic: 3 },
  shopWeapons: {},
  starterWeaponValues: {},
  areas: { cellar: { levels: [1, 3], groups: [{ enemies: ["rat"] }] } },
  scenarios: { damp: { area: "cellar" } },
  rooms: { gate: { scenario: "damp", exits: ["hall"] }, hall: { scenario: "damp", exits: ["gate"] } },
  checks: { sneak: check, spot: check, force: check, decipher: check },
  startRoom: "gate",
  potionItem: "tonic",
  starterPotions: 1,
  bossSummons: [],
  rules: TERMINAL_VOID.rules,
};

describe("a made-up game", () => {
  const engine = createEngine(TINY);

  it("goes from a new game to a won fight", () => {
    const started = engine.step(engine.createGame(), { type: "newGame", name: "Ada", classKey: "knight" }, seq(0));
    expect(started.state.room).toBe("gate");
    expect(started.state.character).toMatchObject({ stats: { id: "knight" }, weapon: { id: "club" }, inventory: [{ id: "tonic" }], hp: 14 });

    // d20 of 5: a battle, and the only group of the cellar.
    const entered = engine.step(started.state, { type: "move", to: "hall" }, seq(d(5), 0));
    expect(entered.state.phase).toMatchObject({ kind: "encounter", enemies: [{ id: "rat" }] });

    const fighting = engine.step(entered.state, { type: "fight" }, seq(d(15), d(2)));
    expect(fighting.state.phase.kind).toBe("battle");

    const won = engine.step(fighting.state, { type: "attack" }, seq(d(15)));
    expect(keysOf(won)).toContain("battle.victory");
    expect(won.state.phase).toEqual({ kind: "explore" });
    expect(won.state.character).toMatchObject({ xp: 10, gold: 1, defeatedEnemies: ["rat"] });
  });

  it("saves and loads with its own ids, and rejects another game's", () => {
    const { state } = engine.step(engine.createGame(), { type: "newGame", name: "Ada", classKey: "witch" }, seq(0));
    const text = publicApi.serialize(state);
    expect(engine.deserialize(text)).toEqual(state);
    expect(createEngine(TERMINAL_VOID).deserialize(text)).toBeNull();
  });

  it("says which table has no such id", () => {
    expect(() => engine.createEnemy("wolf")).toThrow('Unknown id "wolf" in the game\'s "enemies" table');
    expect(() => engine.createEnemy("toString")).toThrow("Unknown id");
    const refused = engine.step(engine.createGame(), { type: "newGame", name: "Ada", classKey: "warrior" }, seq(0));
    expect(keysOf(refused)).toEqual(["error.unknownClass"]);
  });
});

/** Public functions that need no content, or take the game in another way. */
const PLAIN = [
  "addDefeated", "appendLog", "armorClass", "bindGame", "breakCamp", "createEngine", "createRng", "critDice", "d20", "dice",
  "diceAverage", "entryOf", "flat", "formatDice", "halfLevel", "lookup", "makeCamp", "nameOf", "pick", "randInt", "rollDice",
  "rollDie", "serialize", "takeDamage", "useUp", "validateName",
];

it("createEngine binds every public function that needs the game", () => {
  const functions = Object.entries(publicApi).flatMap(([name, value]) => (typeof value === "function" ? [name] : []));
  expect(Object.keys(createEngine(TERMINAL_VOID)).sort()).toEqual(functions.filter((name) => !PLAIN.includes(name)).sort());
});
