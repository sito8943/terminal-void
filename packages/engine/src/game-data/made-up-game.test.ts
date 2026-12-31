// The engine with a game that shares no id with Terminal Void: nothing of one game is written into the rules.

import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { FULL_BUDGET, MAX_GROUP, NO_EFFECTS } from "../battle";
import { dice, flat } from "../dice";
import * as publicApi from "../index";
import { d, keysOf, never, seq, TERMINAL_VOID } from "../test/helpers";
import type { BattlePhase, Character, ClassStats, EnemyStats, GameState, RaceStats, Throwable } from "../types";
import type { GameData } from "./types";

const battle = ({ phase }: GameState): BattlePhase => {
  if (phase.kind !== "battle") throw new Error("not in battle");
  return phase;
};

const check = { expert: "knight", target: 10 };

/** The advantage of the first message with this key that rolled one. */
const advantageOf = (messages: readonly { key: string; params?: object }[], key: string): unknown => {
  const params = messages.find((one) => one.key === key)?.params;
  return params && "advantage" in params ? params.advantage : undefined;
};

const TINY: GameData = {
  classes: {
    knight: { id: "knight", hitDie: 12, initiative: 20, armor: [[1, 18]] },
    witch: { id: "witch", hitDie: 6, initiative: 1, armor: [[1, 12]] },
  },
  starterWeapons: { knight: "club", witch: "club" },
  spells: {
    spark: { id: "spark", classes: { witch: 1 }, cost: 0, effects: [{ do: "damage", dice: dice(1, 8), roll: "attack" }] },
    lullaby: { id: "lullaby", classes: { witch: 1 }, cost: 1, effects: [{ do: "condition", condition: "asleep", save: "wis" }] },
    ward: { id: "ward", classes: { witch: 1 }, cost: 2, reaction: true, effects: [{ do: "armor", when: "hurt", ac: 7 }] },
  },
  skills: {
    grit: { id: "grit", classes: { knight: 1 }, cost: "bonus", effects: [{ do: "heal", dice: flat(3), perLevel: 2 }] },
    flurry: { id: "flurry", classes: { knight: 1 }, cost: "passive", effects: [{ do: "moreAttacks", when: "always", perAction: 3 }] },
    gouge: { id: "gouge", classes: { knight: 1 }, cost: "passive", effects: [{ do: "damage", when: "hit", dice: flat(7), if: "wounded", oncePerTurn: true }] },
    brace: { id: "brace", classes: { knight: 1 }, cost: "reaction", effects: [{ do: "lessDamage", takes: 0.25 }] },
    swarm: { id: "swarm", cost: "action", uses: 1, below: 0.5, effects: [{ do: "summon", enemies: ["rat", "rat"] }] },
  },
  items: {
    club: { id: "club", type: "weapon", damage: dice(0, 0, 20) },
    tonic: { id: "tonic", type: "potion", effect: { hp: flat(5) } },
    ether: { id: "ether", type: "potion", effect: { mp: flat(3) } },
    elixir: { id: "elixir", type: "potion", effect: { hp: flat(5), mp: flat(3) } },
  },
  enemies: {
    rat: { hp: 4, ac: 5, initiative: -5, attack: { bonus: 0, damage: dice(0, 0, 1), count: 1 }, xpReward: 10, goldReward: 1 },
    tank: { hp: 200, ac: 5, initiative: -5, attack: { bonus: 20, damage: flat(8), count: 1 }, xpReward: 10, goldReward: 1 },
    brute: { hp: 200, ac: 5, initiative: -5, attack: { bonus: 0, damage: flat(8), count: 1 }, sleepless: true, xpReward: 10, goldReward: 1 },
    queen: { hp: 30, ac: 5, initiative: -5, attack: { bonus: 0, damage: flat(1), count: 1 }, skills: ["swarm"], xpReward: 10, goldReward: 1 },
  },
  titles: {},
  shopItems: { tonic: 3 },
  sellValues: {},
  areas: { cellar: { levels: [1, 3], groups: [{ enemies: ["rat"] }] } },
  scenarios: { damp: { area: "cellar" } },
  rooms: { gate: { scenario: "damp", exits: ["hall"] }, hall: { scenario: "damp", exits: ["gate"], feature: "well" } },
  features: {
    well: {
      check: "pray",
      hurt: { sides: 2 },
      rewards: [{ do: "loot", item: "ether", itemFrom: 11, gold: flat(9) }, { do: "mana", sides: 4, only: "casters" }, { do: "xp", share: 0.5, only: "others" }],
    },
  },
  checks: { sneak: check, spot: check, pray: { expert: "witch", target: 10 } },
  startRoom: "gate",
  potionItem: "tonic",
  starterPotions: 1,
  // No stats here: the old ability bonus by level stands in for the main stat, and conBonus for CON.
  rules: { ...TERMINAL_VOID.rules, abilityBonus: [[1, 3], [4, 4], [8, 5]], conBonus: 2 },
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

  it("loads saves of ids written its own way, and renames only its own replaced enemies", () => {
    const game: GameData = { ...TINY, classes: { oldWitch: { ...TINY.classes.witch!, id: "oldWitch" } }, renamedEnemies: { mouse: "rat" } };
    const own = createEngine({ ...game, starterWeapons: { oldWitch: "club" } });
    const hero = { ...own.createCharacter("Ada", "oldWitch"), defeatedEnemies: ["mouse", "lich"] };
    const loaded = own.deserialize(publicApi.serialize({ ...own.createGame(), character: hero }));
    expect(loaded?.character).toMatchObject({ stats: { id: "oldWitch" }, defeatedEnemies: ["lich", "rat"] });
  });

  describe("scenarios of enemies", () => {
    // The hall is in another scenario of the cellar: the rat comes only to the damp one, the tank everywhere.
    const rooms = { gate: { scenario: "damp", exits: ["hall"] }, hall: { scenario: "dry", exits: ["gate"] } };
    const withScenarios = (rat: readonly string[] | undefined, groups = [{ enemies: ["rat"] }, { enemies: ["tank"] }]): GameData => ({
      ...TINY,
      enemies: { ...TINY.enemies, rat: { ...TINY.enemies.rat!, scenarios: rat } },
      areas: { cellar: { levels: [1, 3], groups } },
      scenarios: { damp: { area: "cellar" }, dry: { area: "cellar" } },
      rooms,
    });

    it("brings a group only where all of its enemies may come", () => {
      const game = createEngine(withScenarios(["damp"], [{ enemies: ["rat"] }, { enemies: ["tank"] }, { enemies: ["rat", "tank"] }]));
      expect(game.groupsIn("gate", 1).map((g) => g.enemies.join())).toEqual(["rat", "tank", "rat,tank"]);
      expect(game.groupsIn("hall", 1).map((g) => g.enemies.join())).toEqual(["tank"]);
    });

    it("brings an enemy that lists no scenario, or an empty list, everywhere in its areas", () => {
      for (const rat of [undefined, []]) expect(createEngine(withScenarios(rat)).groupsIn("hall", 1).map((g) => g.enemies.join())).toEqual(["rat", "tank"]);
    });

    it("brings a group only to the scenarios and rooms it names, or everywhere in its area without any", () => {
      const groups = [{ enemies: ["tank"] }, { enemies: ["tank", "tank"], scenarios: ["dry"] }, { enemies: ["rat"], rooms: ["gate"] }, { enemies: ["rat", "tank"], scenarios: ["dry"], rooms: ["gate"] }, { enemies: ["rat", "rat"], scenarios: [], rooms: [] }];
      const game = createEngine(withScenarios(undefined, groups));
      expect(game.groupsIn("gate", 1).map((g) => g.enemies.join())).toEqual(["tank", "rat", "rat,tank", "rat,rat"]);
      expect(game.groupsIn("hall", 1).map((g) => g.enemies.join())).toEqual(["tank", "tank,tank", "rat,tank", "rat,rat"]);
      // Its enemies' own scenarios still count: the rat never comes to the dry one.
      expect(createEngine(withScenarios(["damp"], groups)).groupsIn("hall", 1).map((g) => g.enemies.join())).toEqual(["tank", "tank,tank"]);
    });

    it("keeps a room quiet where no group may come", () => {
      const game = createEngine(withScenarios(["damp"], [{ enemies: ["rat"] }]));
      const started = game.step(game.createGame(), { type: "newGame", name: "Ada", classKey: "knight" }, seq(0));
      const entered = game.step(started.state, { type: "move", to: "hall" }, seq(d(5), 0));
      expect(entered.state.phase).toEqual({ kind: "explore" });
      expect(keysOf(entered)).toContain("explore.nothing.1");
    });
  });

  it("says which table has no such id", () => {
    expect(() => engine.createEnemy("wolf")).toThrow('Unknown id "wolf" in the game\'s "enemies" table');
    expect(() => engine.createEnemy("toString")).toThrow("Unknown id");
    const refused = engine.step(engine.createGame(), { type: "newGame", name: "Ada", classKey: "warrior" }, seq(0));
    expect(keysOf(refused)).toEqual(["error.unknownClass"]);
  });
});

describe("a made-up game's own building blocks", () => {
  const engine = createEngine(TINY);
  const hero = (classKey: "knight" | "witch", over: Partial<Character> = {}): Character => ({ ...engine.createCharacter("Ada", classKey), ...over });
  const at = (character: Character): GameState => ({ ...engine.createGame(), character, room: "hall" });
  it("a skill and a spell several classes share, each from its own level", () => {
    const shared: GameData = {
      ...TINY,
      skills: { ...TINY.skills, grit: { id: "grit", classes: { knight: 1, witch: 3 }, cost: "bonus", effects: [{ do: "heal", dice: flat(3) }] } },
      spells: { ...TINY.spells, spark: { id: "spark", classes: { witch: 1, knight: 2 }, cost: 0, effects: [{ do: "damage", dice: dice(1, 8), roll: "attack" }] } },
    };
    const own = createEngine(shared);
    const ada = (classKey: "knight" | "witch", level: number) => ({ ...own.createCharacter("Ada", classKey), level });
    expect([own.skillsOf(ada("witch", 2)).includes("grit"), own.skillsOf(ada("witch", 3)).includes("grit"), own.skillsOf(ada("knight", 1)).includes("grit")]).toEqual([false, true, true]);
    expect([own.spellsOf(ada("knight", 1)), own.spellsOf(ada("knight", 2)), own.isCaster(ada("knight", 1))]).toEqual([[], ["spark"], true]);
    expect(own.maxMp(ada("knight", 1).stats, 1)).toBeGreaterThan(0);
  });

  const facing = (character: Character, enemy: string, over: Partial<BattlePhase> = {}): GameState => ({
    ...at(character),
    phase: { kind: "battle", enemies: [engine.createEnemy(enemy)], order: ["hero", 0], budget: FULL_BUDGET, effects: NO_EFFECTS, ...over },
  });

  it("a heal skill, refused at full HP", () => {
    const r = engine.step(facing(hero("knight", { hp: 1 }), "tank"), { type: "skill", skill: "grit" }, seq(0));
    expect(r.state.character?.hp).toBe(6);
    expect(keysOf(r)).toEqual(["battle.skill.heal"]);
    expect(keysOf(engine.step(facing(hero("knight"), "tank"), { type: "skill", skill: "grit" }, seq(0)))).toEqual(["inventory.hpFull"]);
  });

  it("a skill with two blocks runs only the ones that do something", () => {
    const skills = { breath: { id: "breath", classes: { knight: 1 }, target: "self", cost: "bonus", effects: [{ do: "heal", dice: flat(3) }, { do: "roll", gives: "advantage" }] } } as const;
    const own = createEngine({ ...TINY, skills });
    const use = { type: "skill", skill: "breath" } as const;
    expect(keysOf(own.step(facing(hero("knight"), "tank"), use, never))).toEqual(["battle.skill.aim"]);
    expect(keysOf(own.step(facing(hero("knight", { hp: 1 }), "tank"), use, seq(0)))).toEqual(["battle.skill.heal", "battle.skill.aim"]);
  });

  it("three attacks per action, extra damage once per turn on a wounded enemy, and a reaction that softens the hit", () => {
    const first = engine.step(facing(hero("knight"), "tank"), { type: "attack" }, seq(d(15)));
    expect(keysOf(first)).toEqual(["battle.hit"]);
    expect(battle(first.state).budget.attacks).toBe(2);

    const second = engine.step(first.state, { type: "attack" }, seq(d(15)));
    expect(second.messages[1]).toMatchObject({ key: "battle.skill.extra", params: { skill: { ref: "skill", id: "gouge" }, damage: 7 } });

    // The third spends the last attack, so the turn passes by itself.
    const third = engine.step(second.state, { type: "attack" }, seq(d(15)));
    expect(keysOf(third)).toEqual(["battle.hit", "battle.skill.dodge", "battle.hit", "battle.turn"]);
    expect(third.messages[1]).toMatchObject({ params: { share: 0.25 } });
    expect(third.state.character?.hp).toBe(14 - 2);
  });

  describe("extra damage of another type", () => {
    const nature = [{ damage: dice(1, 4), damageType: "nature" }];
    const typed: GameData = {
      ...TINY,
      damageTypes: { slashing: {}, nature: {} },
      items: { ...TINY.items, club: { id: "club", type: "weapon", damage: dice(0, 0, 20), damageType: "slashing", extraDamage: nature } },
      spells: { ...TINY.spells, storm: { id: "storm", classes: { witch: 1 }, cost: 0, effects: [{ do: "damage", dice: flat(10), save: "dex", extraDamage: nature }] } },
      enemies: { ...TINY.enemies, tank: { ...TINY.enemies.tank!, resists: ["nature"], attack: { ...TINY.enemies.tank!.attack, extraDamage: nature } } },
    };
    const own = createEngine(typed);
    const facingOwn = (character: Character): GameState => ({ ...at(character), phase: { kind: "battle", enemies: [own.createEnemy("tank")], order: ["hero", 0], budget: FULL_BUDGET, effects: NO_EFFECTS } });

    it("a weapon's comes with each hit, twice the dice on a critical, against the defenses of its own type", () => {
      const hit = own.step(facingOwn(own.createCharacter("Ada", "knight")), { type: "attack" }, seq(d(15)));
      expect(keysOf(hit)).toEqual(["battle.hit", "battle.extra"]);
      // 1d4 rolls 3; the tank resists nature: 1.
      expect(hit.messages[1]).toMatchObject({ params: { damageType: { ref: "damageType", id: "nature" }, diceRoll: 3, damage: 1, defense: "resists" } });
      expect(battle(hit.state).enemies[0]?.hp).toBe(200 - 23 - 1);
      const crit = own.step(facingOwn(own.createCharacter("Ada", "knight")), { type: "attack" }, seq(d(20)));
      expect(crit.messages[1]).toMatchObject({ params: { dice: "2d4", diceRoll: 8, damage: 4 } });
    });

    it("an enemy's attack brings its own, softened as its hit is", () => {
      const witch = own.step(facingOwn({ ...own.createCharacter("Ada", "witch"), hp: 50 }), { type: "endTurn" }, seq(d(15)));
      expect(keysOf(witch)).toEqual(["battle.hit", "battle.extra", "battle.turn"]);
      expect(witch.state.character?.hp).toBe(50 - 8 - 3);
      // The knight's brace takes a quarter of each: of the 3, nothing.
      const knight = own.step(facingOwn(own.createCharacter("Ada", "knight")), { type: "endTurn" }, seq(d(15)));
      expect(keysOf(knight)).toEqual(["battle.skill.dodge", "battle.hit", "battle.turn"]);
      expect(knight.state.character?.hp).toBe(14 - 2);
    });

    it("a spell's, halved with the rest on a save", () => {
      const r = own.step(facingOwn(own.createCharacter("Ada", "witch")), { type: "cast", spell: "storm" }, seq(d(15)));
      expect(keysOf(r).slice(0, 3)).toEqual(["battle.spell.cast", "battle.spell.half", "battle.extra"]);
      // Half of 3, then the tank resists nature: nothing.
      expect(r.messages[2]).toMatchObject({ params: { diceRoll: 3, damage: 0, defense: "resists" } });
    });
  });

  it("a sleep-like spell, and enemies immune to it", () => {
    const cast = { type: "cast", spell: "lullaby" } as const;
    const r = engine.step(facing(hero("witch"), "tank"), cast, seq(d(2)));
    expect(keysOf(r)).toEqual(["battle.spell.condition", "battle.condition.stays", "battle.turn"]);
    expect(battle(r.state).effects.conditions[0]).toEqual(["asleep"]);
    expect(keysOf(engine.step(facing(hero("witch"), "brute"), cast, seq(0)))).toEqual(["error.conditionImmune"]);
  });

  it("a spell that leaves any condition: its save ends it, and what never gets it is left alone", () => {
    const hold = { id: "hold", classes: { witch: 1 }, cost: 1, effects: [{ do: "condition", condition: "paralyzed", save: "wis" }] } as const;
    const own = createEngine({ ...TINY, spells: { ...TINY.spells, hold } });
    const cast = { type: "cast", spell: "hold" } as const;
    const r = own.step(facing(hero("witch"), "tank", { enemies: [own.createEnemy("tank")] }), cast, seq(d(2)));
    expect(keysOf(r)[0]).toBe("battle.spell.condition");
    expect(r.messages[0]?.params).toMatchObject({ condition: "paralyzed" });
    expect(battle(r.state).effects.conditions[0]).toEqual(["paralyzed"]);
    expect(battle(r.state).effects.enemySaves[0]?.paralyzed).toMatchObject({ save: "wis" });
    const held = facing(hero("witch"), "tank", { enemies: [{ ...own.createEnemy("tank"), conditionImmunities: ["paralyzed"] }] });
    expect(keysOf(own.step(held, cast, seq(0)))).toEqual(["error.conditionImmune"]);
  });

  it("an automatic shield with its own name and AC", () => {
    const r = engine.step(facing(hero("witch"), "brute"), { type: "endTurn" }, seq(d(15)));
    expect(r.messages[0]).toMatchObject({ key: "battle.spell.shield", params: { spell: { ref: "spell", id: "ward" }, ac: 7, cost: 2 } });
    expect(keysOf(r)).toEqual(["battle.spell.shield", "battle.miss", "battle.turn"]);
    expect(r.state.character).toMatchObject({ hp: 8, mp: 2 });
    expect(battle(r.state).effects.shield).toBe(0);
  });

  it("potions of MP, or of HP and MP, usable while something they restore isn't full", () => {
    const witch = hero("witch", { mp: 1, inventory: [engine.createPotion("ether"), engine.createPotion("elixir")] });
    const drunk = engine.step(at(witch), { type: "useItem", index: 0 }, seq(0));
    expect(drunk.messages[0]).toMatchObject({ key: "inventory.used.mp", params: { mp: 3 } });
    expect(drunk.state.character).toMatchObject({ mp: 4, inventory: [{ id: "elixir" }] });
    expect(keysOf(engine.step(drunk.state, { type: "useItem", index: 0 }, never))).toEqual(["inventory.hpMpFull"]);

    const both = engine.step(at({ ...witch, hp: 1 }), { type: "useItem", index: 1 }, seq(0));
    expect(both.messages[0]).toMatchObject({ key: "inventory.used.both", params: { hp: 5, mp: 3 } });
    const fighting = engine.step(facing(witch, "tank"), { type: "usePotion", id: "ether" }, seq(0));
    expect(keysOf(fighting)).toEqual(["battle.potion.mp"]);
    const full = engine.step(facing(hero("knight", { inventory: [engine.createPotion("ether")] }), "tank"), { type: "usePotion" }, never);
    expect(keysOf(full)).toEqual(["inventory.mpFull"]);
  });

  it("its own room feature, with its own check", () => {
    const opened = engine.step(at(hero("knight")), { type: "tryFeature" }, seq(d(15), d(11)));
    expect(keysOf(opened)).toEqual(["feature.success", "feature.item", "feature.xp"]);
    expect(opened.state.character?.inventory.at(-1)?.id).toBe("ether");
    expect(opened.state.searched).toEqual(["hall"]);

    const failed = engine.step(at(hero("knight")), { type: "tryFeature" }, seq(d(1)));
    expect(failed.messages[0]).toMatchObject({ key: "feature.hurt", params: { feature: { ref: "feature", id: "well" }, damage: 1, target: 10 } });
    expect(failed.state.searched).toEqual(["hall"]);
  });

  it("a bonus action goes with the attack, as often as it says", () => {
    const own = createEngine({ ...TINY, skills: { ...TINY.skills, swarm: { id: "swarm", cost: "bonus", uses: 2, effects: [{ do: "summon", enemies: ["rat"] }] } } });
    const start = own.step(facing(hero("knight", { hp: 100 }), "queen"), { type: "endTurn" }, seq(d(2)));
    expect(keysOf(start)).toEqual(["boss.raises", "battle.miss", "battle.turn"]);
    const again = own.step(start.state, { type: "endTurn" }, seq(d(2)));
    expect(keysOf(again)).toContain("boss.raises");
    expect(keysOf(own.step(again.state, { type: "endTurn" }, seq(d(2))))).not.toContain("boss.raises");
  });

  it("an enemy that summons others, once", () => {
    const hurt = facing(hero("knight", { hp: 100 }), "queen");
    const phase = battle(hurt);
    const state: GameState = { ...hurt, phase: { ...phase, enemies: phase.enemies.map((e) => ({ ...e, hp: 15 })) } };
    const r = engine.step(state, { type: "endTurn" }, seq(d(2)));
    expect(keysOf(r)).toEqual(["boss.raises", "battle.turn"]);
    expect(battle(r.state).enemies.map((e) => e.id)).toEqual(["queen", "rat", "rat"]);
    expect(keysOf(engine.step(r.state, { type: "endTurn" }, seq(d(2))))).not.toContain("boss.raises");
  });

  it("those called come only while fewer than five stand", () => {
    const hurt = facing(hero("knight", { hp: 100 }), "queen");
    const phase = battle(hurt);
    const queen = { ...(phase.enemies[0] as (typeof phase.enemies)[number]), hp: 15 };
    const rat = engine.createEnemy("rat");
    const withRats = (standing: number, fallen = 0): GameState => ({
      ...hurt,
      phase: { ...phase, enemies: [queen, ...Array.from({ length: standing }, () => rat), ...Array.from({ length: fallen }, () => ({ ...rat, hp: 0 }))] },
    });
    // Room for one of the two rats.
    const one = engine.step(withRats(3), { type: "endTurn" }, seq(d(2)));
    expect(battle(one.state).enemies.filter((e) => e.hp > 0)).toHaveLength(MAX_GROUP);
    // Full: it waits, and does something else.
    expect(keysOf(engine.step(withRats(4), { type: "endTurn" }, seq(...Array.from({ length: 20 }, () => d(2)))))).not.toContain("boss.raises");
    // The fallen don't count.
    const back = engine.step(withRats(1, 3), { type: "endTurn" }, seq(d(2)));
    expect(battle(back.state).enemies.filter((e) => e.hp > 0)).toHaveLength(4);
  });

  const tank = TINY.enemies.tank as EnemyStats;
  // The knight's reaction would soften the hits.
  const calm = { ...NO_EFFECTS, reactions: false };

  it("an enemy uses a class's skill like a hero: one more action, once a battle", () => {
    const rally = { id: "rally", classes: { knight: 1 }, cost: "free", uses: 1, effects: [{ do: "moreActions", count: 1 }] } as const;
    const own = createEngine({ ...TINY, skills: { ...TINY.skills, rally }, enemies: { ...TINY.enemies, brute: { ...tank, skills: ["rally"] } } });
    const first = own.step(facing(hero("knight", { hp: 100 }), "tank", { enemies: [own.createEnemy("brute")], effects: calm }), { type: "endTurn" }, seq(d(10)));
    expect(keysOf(first)).toEqual(["battle.skill.surge", "battle.hit", "battle.hit", "battle.turn"]);
    expect(first.state.character?.hp).toBe(100 - 16);
    expect(keysOf(own.step(first.state, { type: "endTurn" }, seq(d(10))))).toEqual(["battle.hit", "battle.turn"]);
  });

  it("Pack Tactics: advantage while another enemy stands and can act; asleep, paralyzed or dead ones don't count, prone ones do", () => {
    const pack = { id: "pack", cost: "passive", effects: [{ do: "roll", when: "always", gives: "advantage", if: "pack" }] } as const;
    const own = createEngine({ ...TINY, skills: { ...TINY.skills, pack }, enemies: { ...TINY.enemies, wolf: { ...tank, attack: { ...tank.attack, count: 1 }, skills: ["pack"] } } });
    const advantageWith = (ally: Partial<BattlePhase["enemies"][number]>, effects: Partial<BattlePhase["effects"]> = {}) => {
      const enemies = [own.createEnemy("wolf"), { ...own.createEnemy("tank"), ...ally }];
      const { messages } = own.step(facing(hero("knight", { hp: 100 }), "tank", { enemies, effects: { ...calm, ...effects } }), { type: "endTurn" }, seq(d(10), d(10)));
      const params = messages.find(({ key }) => key === "battle.hit" || key === "battle.miss")?.params;
      return params && "advantage" in params ? params.advantage : undefined;
    };
    expect(advantageWith({})).toBe(1);
    expect(advantageWith({ hp: 0 })).toBe(0);
    expect(advantageWith({}, { conditions: { 1: ["asleep"] } })).toBe(0);
    expect(advantageWith({}, { conditions: { 1: ["paralyzed"] } })).toBe(0);
    expect(advantageWith({}, { conditions: { 1: ["prone"] } })).toBe(1);
  });

  it("Nimble Escape: it hides after attacking; the hero attacks it with disadvantage and its next attack has advantage", () => {
    const slip = { id: "slip", cost: "bonus", effects: [{ do: "hide", check: "sneak" }] } as const;
    const goblin = { ...tank, attack: { ...tank.attack, count: 1, damage: flat(1) }, checks: { sneak: 30 }, skills: ["slip"] };
    const own = createEngine({ ...TINY, skills: { ...TINY.skills, slip }, enemies: { ...TINY.enemies, goblin } });
    const first = own.step(facing(hero("knight", { hp: 100 }), "tank", { enemies: [own.createEnemy("goblin")], effects: calm }), { type: "endTurn" }, seq(d(10), d(5)));
    expect(keysOf(first).slice(0, 2)).toEqual(["battle.hit", "battle.skill.hide"]);
    expect(advantageOf(first.messages, "battle.hit")).toBe(0);
    // The hero looks for it first (a 1: not found), then attacks it with disadvantage
    const hit = own.step(first.state, { type: "attack" }, seq(d(1), d(15), d(15)));
    expect(keysOf(hit)).not.toContain("battle.foundEnemy");
    expect(advantageOf(hit.messages, "battle.miss") ?? advantageOf(hit.messages, "battle.hit")).toBe(-1);
    const second = own.step(first.state, { type: "endTurn" }, seq(d(10), d(10), d(5)));
    expect(advantageOf(second.messages, "battle.hit")).toBe(1);
    // A hiding check that fails leaves it in sight.
    const seen = createEngine({ ...TINY, skills: { ...TINY.skills, slip }, enemies: { ...TINY.enemies, goblin: { ...goblin, checks: { sneak: -30 } } } });
    const failed = seen.step(facing(hero("knight", { hp: 100 }), "tank", { enemies: [seen.createEnemy("goblin")], effects: calm }), { type: "endTurn" }, seq(d(10), d(5)));
    expect(keysOf(failed).slice(0, 2)).toEqual(["battle.hit", "battle.skill.hideFail"]);
  });

  it("a fixed difficulty to hide, and the hero finds a hidden enemy with their spot", () => {
    const slip = { id: "slip", cost: "bonus", effects: [{ do: "hide", check: "sneak", target: 15 }] } as const;
    const sneaky = { ...tank, attack: { ...tank.attack, count: 1, damage: flat(1) }, checks: { sneak: 0 }, skills: ["slip"] };
    const own = createEngine({ ...TINY, skills: { ...TINY.skills, slip }, enemies: { ...TINY.enemies, sneaky } });
    const start = facing(hero("knight", { hp: 100 }), "tank", { enemies: [own.createEnemy("sneaky")], effects: calm });
    const missed = own.step(start, { type: "endTurn" }, seq(d(10), d(14)));
    expect(missed.messages[1]).toMatchObject({ key: "battle.skill.hideFail", params: { roll: 14, target: 15 } });
    const hid = own.step(start, { type: "endTurn" }, seq(d(10), d(15)));
    expect(hid.messages[1]).toMatchObject({ key: "battle.skill.hide", params: { target: 15 } });
    // A 20 on the hero's spot reaches its 15: found, the attack is a plain one
    const found = own.step(hid.state, { type: "attack" }, seq(d(20), d(15)));
    expect(found.messages[0]).toMatchObject({ key: "battle.foundEnemy", params: { enemy: { id: "sneaky" }, roll: 20, target: 15 } });
    expect(advantageOf(found.messages, "battle.miss") ?? advantageOf(found.messages, "battle.hit")).toBe(0);
  });

  it("an enemy casts its spell while it has the MP, then attacks", () => {
    const bolt = { id: "bolt", classes: { witch: 1 }, cost: 1, effects: [{ do: "damage", dice: flat(4) }] } as const;
    const brute = { ...tank, attack: { ...tank.attack, damage: flat(1) }, mp: 1, spells: ["bolt"] };
    const own = createEngine({ ...TINY, spells: { ...TINY.spells, bolt }, enemies: { ...TINY.enemies, brute } });
    const first = own.step(facing(hero("knight", { hp: 100 }), "tank", { enemies: [own.createEnemy("brute")], effects: calm }), { type: "endTurn" }, seq(d(10)));
    expect(keysOf(first)).toEqual(["battle.spell.hit", "battle.turn"]);
    expect(first.state.character?.hp).toBe(96);
    const second = own.step(first.state, { type: "endTurn" }, seq(d(10)));
    expect(keysOf(second)).toEqual(["battle.hit", "battle.turn"]);
  });

  it("the hero saves against an enemy's spell, better with the saves of the class", () => {
    const blast = { id: "blast", classes: { witch: 1 }, cost: 0, effects: [{ do: "damage", to: "enemies", dice: flat(10), save: "dex" }] } as const;
    // DC 8 + 4 = 12; a 7 on the d20 saves with proficiency (3 + 2) and fails without it (3).
    const brute = { ...tank, attack: { ...tank.attack, bonus: 4 }, spells: ["blast"] };
    const own = createEngine({ ...TINY, spells: { ...TINY.spells, blast }, enemies: { ...TINY.enemies, brute } });
    const against = (saves: readonly ("dex" | "con" | "wis")[]) => {
      const knight = hero("knight", { hp: 100, stats: { ...(TINY.classes.knight as ClassStats), saves } });
      return own.step(facing(knight, "tank", { enemies: [own.createEnemy("brute")], effects: calm }), { type: "endTurn" }, seq(d(7)));
    };
    const good = against(["dex"]);
    expect(keysOf(good)).toEqual(["battle.spell.cast", "battle.spell.half", "battle.turn"]);
    expect(good.state.character?.hp).toBe(95);
    const plain = against([]);
    expect(keysOf(plain)).toEqual(["battle.spell.cast", "battle.spell.burst", "battle.turn"]);
    expect(plain.state.character?.hp).toBe(90);
  });

  it("a race saves better against spells: with advantage (Magic Resistance), and with a bonus", () => {
    const blast = { id: "blast", classes: { witch: 1 }, cost: 0, effects: [{ do: "damage", to: "enemies", dice: flat(10), save: "dex" }] } as const;
    // DC 12; the knight saves with +3 and no proficiency.
    const brute = { ...tank, attack: { ...tank.attack, bonus: 4 }, spells: ["blast"] };
    const against = (race: Partial<RaceStats>, rolls: number[]) => {
      const own = createEngine({ ...TINY, spells: { ...TINY.spells, blast }, enemies: { ...TINY.enemies, brute }, defaultRace: "elf", races: { elf: { id: "elf", ...race } } });
      const knight = { ...hero("knight", { hp: 100, stats: { ...(TINY.classes.knight as ClassStats), saves: [] } }), race: "elf" };
      return own.step(facing(knight, "tank", { enemies: [own.createEnemy("brute")], effects: calm }), { type: "endTurn" }, seq(...rolls));
    };
    // A 7 and a 9: alone the 7 fails; with advantage the 9 counts and saves.
    expect(keysOf(against({}, [d(7), d(9)]))).toContain("battle.spell.burst");
    const resisted = against({ magicResistance: true }, [d(7), d(9)]);
    expect(keysOf(resisted)).toContain("battle.spell.half");
    expect(resisted.messages[1]?.params).toMatchObject({ roll: 9, other: 7, advantage: 1, bonus: 3, dc: 12 });
    // +2 to saves against spells: the 7 saves.
    expect(against({ spellSaves: 2 }, [d(7)]).messages[1]?.params).toMatchObject({ roll: 7, bonus: 5 });
  });

  it("a sleeping hero loses the turn, and a hit wakes them", () => {
    const brute = { ...tank, attack: { ...tank.attack, damage: flat(1) }, mp: 5, spells: ["lullaby"] };
    const own = createEngine({ ...TINY, enemies: { ...TINY.enemies, brute } });
    // Every d20 is a 2: the hero never saves, the brute always hits.
    const r = own.step(facing(hero("knight", { hp: 100 }), "tank", { enemies: [own.createEnemy("brute")], effects: calm }), { type: "endTurn" }, seq(d(2)));
    expect(keysOf(r)).toEqual(["battle.spell.condition", "battle.condition.stays", "battle.hit", "battle.condition.end", "battle.turn"]);
    expect(battle(r.state).effects.heroConditions).toEqual([]);
  });

  it("an enemy heals when hurt, and its passives work on its attacks", () => {
    const skills = {
      ...TINY.skills,
      mend: { id: "mend", cost: "bonus", effects: [{ do: "heal", dice: flat(5), perLevel: 1 }] },
      claws: { id: "claws", cost: "passive", effects: [{ do: "moreAttacks", when: "always", perAction: 2 }] },
      maul: { id: "maul", cost: "passive", effects: [{ do: "damage", when: "hit", dice: flat(3), if: "wounded", oncePerTurn: true }] },
    } as const;
    const brute = { ...tank, xpReward: 450, attack: { ...tank.attack, damage: flat(1) }, skills: ["mend", "claws", "maul"] };
    const own = createEngine({ ...TINY, skills, enemies: { ...TINY.enemies, brute } });
    const knight = hero("knight");
    const hurt = facing(knight, "tank", { enemies: [{ ...own.createEnemy("brute"), hp: 100 }], effects: calm });
    const r = own.step(hurt, { type: "endTurn" }, seq(d(10)));
    expect(keysOf(r)).toEqual(["battle.skill.heal", "battle.hit", "battle.hit", "battle.skill.extra", "battle.turn"]);
    expect(battle(r.state).enemies[0]?.hp).toBe(107);
    // 1 and 1, then 3 once: the hero was wounded by the first hit.
    expect(r.state.character?.hp).toBe(knight.hp - 5);
  });

  it("skills and spells that cost HP: paid by heroes and enemies, refused with that much HP or less", () => {
    const skills = { ...TINY.skills, frenzy: { id: "frenzy", classes: { knight: 1 }, cost: "bonus", hp: 4, effects: [{ do: "roll", gives: "advantage" }] } } as const;
    const spells = { ...TINY.spells, bloodbolt: { id: "bloodbolt", classes: { witch: 1 }, cost: 0, hp: 3, effects: [{ do: "damage", dice: flat(5) }] } } as const;
    const own = createEngine({ ...TINY, skills, spells, enemies: { ...TINY.enemies, brute: { ...tank, attack: { ...tank.attack, damage: flat(1) }, spells: ["bloodbolt"] } } });
    const frenzy = { type: "skill", skill: "frenzy" } as const;
    const used = own.step(facing(hero("knight", { hp: 10 }), "tank", { effects: calm }), frenzy, never);
    expect(keysOf(used)).toEqual(["battle.paysHp", "battle.skill.aim"]);
    expect(used.state.character?.hp).toBe(6);
    expect(keysOf(own.step(facing(hero("knight", { hp: 4 }), "tank"), frenzy, never))).toEqual(["error.notEnoughHp"]);
    expect(keysOf(own.step(facing(hero("witch", { hp: 3 }), "tank"), { type: "cast", spell: "bloodbolt" }, never))).toEqual(["error.notEnoughHp"]);

    // The brute casts while it has more than 3 HP, then attacks.
    const brute = (hp: number) => facing(hero("knight", { hp: 100 }), "tank", { enemies: [{ ...own.createEnemy("brute"), hp }], effects: calm });
    const cast = own.step(brute(10), { type: "endTurn" }, seq(d(10)));
    expect(keysOf(cast).slice(0, 2)).toEqual(["battle.paysHp", "battle.spell.hit"]);
    expect(battle(cast.state).enemies[0]?.hp).toBe(7);
    expect(keysOf(own.step(brute(3), { type: "endTurn" }, seq(d(10))))[0]).toBe("battle.hit");
  });

  describe("mechanics", () => {
    const spells = { ...TINY.spells, horde: { id: "horde", cost: 9, effects: [{ do: "summon", enemies: ["rat"] }] } } as const;
    const skills = { ...TINY.skills, roar: { id: "roar", cost: "bonus", effects: [{ do: "moreActions", count: 1 }] } } as const;
    const boss = (mechanics: EnemyStats["mechanics"]) => createEngine({ ...TINY, spells, skills, enemies: { ...TINY.enemies, boss: { ...tank, attack: { ...tank.attack, damage: flat(1) }, mechanics } } });
    /** The hero ends the turn against the boss at `hp`; what the boss did, in order. */
    const endTurn = (own: ReturnType<typeof boss>, hp: number, over: Partial<BattlePhase> = {}) =>
      own.step(facing(hero("knight", { hp: 100 }), "tank", { enemies: [{ ...own.createEnemy("boss"), hp }], effects: calm, ...over }), { type: "endTurn" }, seq(d(10)));

    it("below half, once: casts a spell it has no MP for, and that takes its action", () => {
      const own = boss([{ when: { hpBelow: 0.5 }, cast: "horde", cost: "action" }]);
      expect(keysOf(endTurn(own, 200))).toEqual(["battle.hit", "battle.turn"]);
      const raised = endTurn(own, 100);
      expect(keysOf(raised)).toEqual(["boss.raises", "battle.turn"]);
      expect(battle(raised.state).enemies.map((e) => e.id)).toEqual(["boss", "rat"]);
      // Once: the next turn it only attacks (and the rat misses).
      expect(keysOf(raised.state.phase.kind === "battle" ? own.step(raised.state, { type: "endTurn" }, seq(d(10))) : raised)).toEqual(["battle.hit", "battle.miss", "battle.turn"]);
    });

    it("free by default: it fires and the enemy still attacks; a skill works the same way", () => {
      expect(keysOf(endTurn(boss([{ when: { hpBelow: 0.5 }, cast: "horde" }]), 100))).toEqual(["boss.raises", "battle.hit", "battle.turn"]);
      expect(keysOf(endTurn(boss([{ when: {}, use: "roar" }]), 200))).toEqual(["battle.skill.surge", "battle.hit", "battle.hit", "battle.turn"]);
    });

    it("from a round on, and when it is alone", () => {
      const late = boss([{ when: { fromRound: 2 }, use: "roar" }]);
      expect(keysOf(endTurn(late, 200))).toEqual(["battle.hit", "battle.turn"]);
      expect(keysOf(endTurn(late, 200, { effects: { ...calm, round: 2 } }))[0]).toBe("battle.skill.surge");
      const lonely = boss([{ when: { alone: true }, use: "roar" }]);
      const rat = { ...lonely.createEnemy("rat"), hp: 0 };
      expect(keysOf(endTurn(lonely, 200, { enemies: [{ ...lonely.createEnemy("boss"), hp: 200 }, rat], order: ["hero", 0, 1] }))[0]).toBe("battle.skill.surge");
      expect(keysOf(endTurn(lonely, 200, { enemies: [{ ...lonely.createEnemy("boss"), hp: 200 }, { ...rat, hp: 4 }], order: ["hero", 0, 1] }))[0]).toBe("battle.hit");
    });

    it("with pays, it uses the spell or skill for real: MP, an action, and only when it can", () => {
      const own = boss([{ when: { hpBelow: 0.5 }, cast: "horde", pays: true }]);
      const rich = endTurn(own, 100, { enemies: [{ ...own.createEnemy("boss"), hp: 100, mp: 9 }] });
      expect(keysOf(rich)).toEqual(["boss.raises", "battle.turn"]);
      expect(battle(rich.state).enemies[0]?.mp).toBe(0);
      // Not enough MP: it doesn't fire, and keeps its use for later.
      const poor = endTurn(own, 100, { enemies: [{ ...own.createEnemy("boss"), hp: 100, mp: 8 }] });
      expect(keysOf(poor)).toEqual(["battle.hit", "battle.turn"]);
      expect(battle(poor.state).effects.enemyUsed[0]?.["mechanic:0"]).toBeUndefined();
      // A skill pays its bonus action and counts its own uses.
      const roar = boss([{ when: {}, use: "roar", pays: true, uses: 2 }]);
      const r = endTurn(roar, 200);
      expect(keysOf(r)).toEqual(["battle.skill.surge", "battle.hit", "battle.hit", "battle.turn"]);
      expect(battle(r.state).effects.enemyUsed[0]).toMatchObject({ roar: 1, "mechanic:0": 1 });
    });

    it("when it has enough MP", () => {
      const own = boss([{ when: { mpAtLeast: 5 }, use: "roar" }]);
      expect(keysOf(endTurn(own, 200, { enemies: [{ ...own.createEnemy("boss"), mp: 5 }] }))[0]).toBe("battle.skill.surge");
      expect(keysOf(endTurn(own, 200, { enemies: [{ ...own.createEnemy("boss"), mp: 4 }] }))[0]).toBe("battle.hit");
    });

    it("the round goes up once everyone in the order has acted", () => {
      const own = boss([]);
      expect(battle(endTurn(own, 200).state).effects.round).toBe(2);
    });
  });

  describe("damage types", () => {
    const spells = { ...TINY.spells, zap: { id: "zap", classes: { witch: 1 }, cost: 0, effects: [{ do: "damage", dice: flat(10), damageType: "shock" }] } } as const;
    const golem = { weak: ["shock"], healing: 0.5, sleepless: true };
    const withTypes = (enemy: Partial<EnemyStats>, rules = TINY.rules) =>
      createEngine({ ...TINY, rules, spells, damageTypes: { shock: {} }, enemyTypes: { golem }, enemies: { ...TINY.enemies, target: { ...tank, ...enemy } } });
    /** The witch zaps the target at 100 HP: what the hit line says, and the HP it has left. */
    const zap = (enemy: Partial<EnemyStats>, rules = TINY.rules) => {
      const own = withTypes(enemy, rules);
      const r = own.step(facing(hero("witch", { hp: 100 }), "tank", { enemies: [{ ...own.createEnemy("target"), hp: 100 }], effects: calm }), { type: "cast", spell: "zap" }, seq(d(2)));
      return { said: r.messages[0], hp: battle(r.state).enemies[0]?.hp, keys: keysOf(r) };
    };

    it("weak, resists, immune and absorbs, from the enemy or from its type", () => {
      expect(zap({}).hp).toBe(90);
      // Said on the hit itself, with the damage it really took; the dice keep what was rolled
      expect(zap({})).toMatchObject({ hp: 90, said: { key: "battle.spell.hit", params: { damage: 10 } } });
      expect(zap({ weak: ["shock"] })).toMatchObject({ hp: 80, said: { key: "battle.spell.hit", params: { defense: "weak", damageType: { ref: "damageType", id: "shock" }, damage: 20, diceRoll: 10 } } });
      expect(zap({ resists: ["shock"] })).toMatchObject({ hp: 95, said: { params: { defense: "resists", damage: 5 } } });
      expect(zap({ immune: ["shock"] })).toMatchObject({ hp: 100, said: { params: { defense: "immune", damage: 0 } } });
      expect(zap({ absorbs: ["shock"], immune: ["shock"] })).toMatchObject({ hp: 110, said: { params: { defense: "absorbs", damage: 0, healed: 10 } } });
      expect(zap({ type: "golem" })).toMatchObject({ hp: 80, said: { params: { defense: "weak" } } });
      expect(zap({ resists: ["shock"] }).keys).not.toContain("battle.resists");
      // Weak by its type, resisting by itself: they cancel out.
      expect(zap({ type: "golem", resists: ["shock"] }).hp).toBe(90);
      expect(zap({ weak: ["fire"] }).hp).toBe(90);
    });

    it("the multipliers are the game's", () => {
      const rules = { ...TINY.rules, damage: { weak: 3, resists: 0.25 } };
      expect(zap({ weak: ["shock"] }, rules).hp).toBe(70);
      expect(zap({ resists: ["shock"] }, rules).hp).toBe(98);
    });

    it("a type in stoppedBy stops the next regeneration", () => {
      expect(zap({ regenerates: 5, stoppedBy: ["shock"] })).toMatchObject({ hp: 90, keys: expect.arrayContaining(["battle.burned"]) });
      expect(zap({ regenerates: 5, stoppedBy: ["fire"] })).toMatchObject({ hp: 95, keys: expect.arrayContaining(["battle.regenerates"]) });
    });

    it("a throwable takes the action, always lands and has its damage type", () => {
      const own = createEngine({ ...TINY, items: { ...TINY.items, vial: { id: "vial", type: "throwable", damage: flat(6), damageType: "shock" } }, damageTypes: { shock: {} }, enemyTypes: { golem }, enemies: { ...TINY.enemies, target: { ...tank, type: "golem" } } });
      const vial = own.createItem("vial") as Throwable;
      const knight = hero("knight", { hp: 100, inventory: [vial] });
      const r = own.step(facing(knight, "tank", { enemies: [{ ...own.createEnemy("target"), hp: 100 }], effects: calm }), { type: "throwItem", id: "vial" }, seq(d(2)));
      expect(r.messages[0]).toMatchObject({ key: "battle.throw", params: { defense: "weak", damage: 12 } });
      expect(battle(r.state).enemies[0]?.hp).toBe(88);
      expect(r.state.character?.inventory).toEqual([]);
      expect(keysOf(own.step(at(knight), { type: "useItem", index: 0 }, never))).toEqual(["inventory.onlyInBattle"]);
      expect(keysOf(own.step(facing(hero("knight"), "tank"), { type: "throwItem", id: "vial" }, never))).toEqual(["error.noSuchItem"]);
    });

    it("the type's healing and traits count for its enemies", () => {
      const skills = { ...TINY.skills, mend: { id: "mend", cost: "bonus", effects: [{ do: "heal", dice: flat(10) }] } } as const;
      const own = createEngine({ ...TINY, skills, enemyTypes: { golem }, enemies: { ...TINY.enemies, target: { ...tank, type: "golem", attack: { ...tank.attack, damage: flat(1) }, skills: ["mend"] } } });
      const r = own.step(facing(hero("knight", { hp: 100 }), "tank", { enemies: [{ ...own.createEnemy("target"), hp: 100 }], effects: calm }), { type: "endTurn" }, seq(d(10)));
      expect(battle(r.state).enemies[0]?.hp).toBe(105);
      const sleepy = facing(hero("witch"), "tank", { enemies: [own.createEnemy("target")] });
      expect(keysOf(own.step(sleepy, { type: "cast", spell: "lullaby" }, seq(0)))).toEqual(["error.conditionImmune"]);
    });

    describe("the hero's race", () => {
      const leech = { ...spells.zap, id: "leech", effects: [...spells.zap.effects, { do: "heal", when: "hit", share: 0.5 }] } as const;
      const withRace = (race: Partial<RaceStats>, enemy: Partial<EnemyStats> = {}) =>
        createEngine({
          ...TINY, damageTypes: { shock: {} }, spells: { ...spells, leech }, defaultRace: "stone",
          races: { stone: { id: "stone", hpPerLevel: 90, ...race } },
          enemies: { ...TINY.enemies, target: { ...tank, attack: { ...tank.attack, damage: flat(8), damageType: "shock" }, ...enemy } },
        });
      /** The hero, at 50 HP, takes the turn of an enemy at 100 HP. */
      const hit = (race: Partial<RaceStats>, enemy: Partial<EnemyStats> = {}, effects = calm) => {
        const own = withRace(race, enemy);
        const state = facing({ ...own.createCharacter("Ada", "witch"), hp: 50 }, "tank", { enemies: [{ ...own.createEnemy("target"), hp: 100 }], effects });
        const r = own.step(state, { type: "endTurn" }, seq(d(15)));
        return { hp: r.state.character?.hp, enemy: battle(r.state).enemies[0]?.hp, said: r.messages[0], keys: keysOf(r), effects: battle(r.state).effects };
      };

      it("weak, resists, immune and absorbs count for an enemy's attack", () => {
        expect(hit({})).toMatchObject({ hp: 42, keys: ["battle.hit", "battle.turn"] });
        expect(hit({ weak: ["shock"] })).toMatchObject({ hp: 34, said: { key: "battle.hit", params: { target: "Ada", defense: "weak", damageType: { ref: "damageType", id: "shock" }, damage: 16 } } });
        expect(hit({ resists: ["shock"] })).toMatchObject({ hp: 46, said: { params: { defense: "resists", damage: 4 } } });
        expect(hit({ immune: ["shock"] })).toMatchObject({ hp: 50, said: { params: { defense: "immune", damage: 0 } } });
        expect(hit({ absorbs: ["shock"] })).toMatchObject({ hp: 58, said: { params: { defense: "absorbs", damage: 0, healed: 8 } } });
        expect(hit({ weak: ["shock"], resists: ["shock"] }).hp).toBe(42);
        // Other types, and hits with none, do their plain damage.
        expect(hit({ resists: ["fire"] }).hp).toBe(42);
        expect(hit({ resists: ["shock"] }, { attack: { ...tank.attack, damage: flat(8) } }).hp).toBe(42);
      });

      it("the extra damage of an enemy's skill has the type of its attack", () => {
        const skills = ["rend"];
        const own = withRace({ resists: ["shock"] }, { skills });
        const game = createEngine({
          ...TINY, damageTypes: { shock: {} }, defaultRace: "stone", races: { stone: { id: "stone", hpPerLevel: 90, resists: ["shock"] } },
          skills: { ...TINY.skills, rend: { id: "rend", cost: "passive", effects: [{ do: "damage", when: "hit", dice: flat(6), if: "wounded" }] } },
        });
        const state = facing({ ...own.createCharacter("Ada", "witch"), hp: 50 }, "tank", { enemies: [own.createEnemy("target")], effects: calm });
        const r = game.step(state, { type: "endTurn" }, seq(d(15)));
        expect(keysOf(r)).toEqual(["battle.hit", "battle.skill.extra", "battle.turn"]);
        expect(r.messages.map((m) => ("defense" in m.params ? m.params.defense : undefined))).toEqual(["resists", "resists", undefined]);
        expect(r.state.character?.hp).toBe(50 - 4 - 3);
      });

      it("an enemy's spell has its type, and its drain heals only from what the hero lost", () => {
        const caster = { spells: ["leech"], mp: 0 };
        expect(hit({}, caster)).toMatchObject({ hp: 40, enemy: 105 });
        expect(hit({ resists: ["shock"] }, caster)).toMatchObject({ hp: 45, enemy: 102 });
        expect(hit({ immune: ["shock"] }, caster)).toMatchObject({ hp: 50, enemy: 100 });
        expect(hit({ absorbs: ["shock"] }, caster)).toMatchObject({ hp: 60, enemy: 100 });
      });

      it("a hit that does nothing doesn't wake a sleeping hero", () => {
        const asleep = { ...calm, heroConditions: ["asleep"], heroSaves: { asleep: { save: "wis", dc: 30, turns: 0 } } };
        expect(hit({}, {}, asleep).keys.slice(0, 2)).toEqual(["battle.hit", "battle.condition.end"]);
        // Still asleep after the hit: the next line is the hero's lost turn.
        expect(hit({ immune: ["shock"] }, {}, asleep).keys.slice(0, 2)).toEqual(["battle.hit", "battle.condition.stays"]);
      });

      it("absorbing never goes over the max HP", () => {
        const own = withRace({ absorbs: ["shock"] });
        const full = own.createCharacter("Ada", "witch");
        const r = own.step(facing(full, "tank", { enemies: [own.createEnemy("target")], effects: calm }), { type: "endTurn" }, seq(d(15)));
        expect(r.state.character?.hp).toBe(full.hp);
      });

      it("healing: a share of any healing, 1 if missing", () => {
        const healed = [{}, { healing: 0.5 }, { healing: 2 }].map((race) => {
          const own = withRace(race);
          return own.heal({ ...own.createCharacter("Ada", "witch"), hp: 50 }, 5).hp;
        });
        expect(healed).toEqual([55, 52, 60]);
      });

      it("a subrace: its race's row under its own; numbers replace, stats go by stat, lists add up", () => {
        const own = createEngine({
          ...TINY, defaultRace: "wood", damageTypes: { shock: {}, fire: {} },
          races: {
            elf: { id: "elf", initiative: 1, hpPerLevel: 1, stats: { dex: 2 }, resists: ["shock"], conditionImmunities: ["paralyzed"] },
            wood: { id: "wood", of: "elf", initiative: 3, stats: { wis: 1 }, resists: ["fire"], magicResistance: true },
            human: { id: "human" },
          },
        });
        expect(own.raceOf("wood")).toMatchObject({ id: "wood", initiative: 3, hpPerLevel: 1, stats: { dex: 2, wis: 1 }, resists: ["shock", "fire"], conditionImmunities: ["paralyzed"], magicResistance: true });
        expect(own.raceOf("human")).toEqual({ id: "human" });
        expect(own.subracesOf("elf")).toEqual(["wood"]);
        // On the race screen the subrace stands in its race's place.
        expect(own.raceChoicesOf()).toEqual(["wood", "human"]);
        // The race itself can't be picked: one of its subraces is.
        expect(keysOf(own.step(own.createGame(), { type: "newGame", name: "Ada", classKey: "witch", raceKey: "elf" }, seq()))).toEqual(["error.pickSubrace"]);
        expect(own.step(own.createGame(), { type: "newGame", name: "Ada", classKey: "witch", raceKey: "wood" }, seq()).state.character?.race).toBe("wood");
      });

      it("playable: an unplayable race is not on the race screen; its subraces say for themselves", () => {
        const own = createEngine({
          ...TINY, defaultRace: "human",
          races: {
            elf: { id: "elf", playable: false },
            wood: { id: "wood", of: "elf" },
            drow: { id: "drow", of: "elf", playable: false },
            orc: { id: "orc", playable: false },
            dwarf: { id: "dwarf" },
            gray: { id: "gray", of: "dwarf", playable: false },
            human: { id: "human" },
          },
        });
        const start = (raceKey: string) => own.step(own.createGame(), { type: "newGame", name: "Ada", classKey: "witch", raceKey }, seq());
        // Elf has a playable subrace; a dwarf has none, so heroes are dwarves as they are.
        expect(own.heroRacesOf()).toEqual(["elf", "dwarf", "human"]);
        expect(own.playableSubracesOf("elf")).toEqual(["wood"]);
        // The race screen: the elf gives its place to its playable subrace.
        expect(own.raceChoicesOf()).toEqual(["wood", "dwarf", "human"]);
        expect(own.raceOf("wood")).not.toHaveProperty("playable", false);
        expect(keysOf(start("orc"))).toEqual(["error.notPlayable"]);
        expect(keysOf(start("drow"))).toEqual(["error.notPlayable"]);
        expect(keysOf(start("elf"))).toEqual(["error.pickSubrace"]);
        expect(start("wood").state.character?.race).toBe("wood");
        expect(start("dwarf").state.character?.race).toBe("dwarf");
      });

      it("MP regen: a share of any MP got back, 1 if missing, 0 none", () => {
        const restored = [{}, { mpRegen: 0.5 }, { mpRegen: 0 }].map((race) => {
          const own = withRace(race);
          return own.restoreMp({ ...own.createCharacter("Ada", "witch"), mp: 0 }, 3).mp;
        });
        expect(restored).toEqual([3, 1, 0]);
      });
    });
  });
});

/** Public functions that need no content, or take the game in another way. */
const PLAIN = ["canReceive", "receive", 
  "statModifier", "addDefeated", "aimsOf", "attacksLeft", "enemyCan", "harmOf", "momentsOf", "diceMost", "appendLog", "bindGame", "breakCamp", "createEngine", "createRng", "critDice", "d20", "dice",
  "diceAverage", "entryOf", "flat", "formatDice", "halfLevel", "learnLevel", "lookup", "makeCamp", "nameOf", "pick", "randInt", "rollDice",
  "rollDie", "serialize", "takeDamage", "typesIn", "useUp", "validateName", "activeQuests", "doneQuests",
];

it("createEngine binds every public function that needs the game", () => {
  const functions = Object.entries(publicApi).flatMap(([name, value]) => (typeof value === "function" ? [name] : []));
  expect(Object.keys(createEngine(TERMINAL_VOID)).toSorted()).toEqual(functions.filter((name) => !PLAIN.includes(name)).toSorted());
});
