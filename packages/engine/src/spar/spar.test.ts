import { describe, expect, it } from "vitest";
import { FULL_BUDGET, NO_EFFECTS } from "../battle";
import { createEngine } from "../engine";
import type { RoomSpar } from "../game-data";
import { nameOf } from "../messages";
import { serialize } from "../save";
import { d, keysOf, never, seq, TERMINAL_VOID, withHero } from "../test/helpers";
import type { BattlePhase, GameState } from "../types";
import { SPAR_DEFAULTS } from "./constants";

const ROOM = TERMINAL_VOID.startRoom;
const names = { any: { any: ["Robin"] } };

/** Terminal Void with sparring in its start room. */
const gameWith = (spar: RoomSpar | undefined, extra: object = {}) =>
  createEngine({ ...TERMINAL_VOID, names, rooms: { ...TERMINAL_VOID.rooms, [ROOM]: { ...TERMINAL_VOID.rooms[ROOM]!, ...(spar && { spar }) } }, ...extra } as typeof TERMINAL_VOID);

const battle = (s: GameState) => s.phase as BattlePhase;

/** Mid-sparring, on the hero's turn, against a made-up opponent. */
function sparring(engine: ReturnType<typeof gameWith>, over: Partial<BattlePhase> = {}, hero = {}): GameState {
  const state: GameState = { ...withHero(hero), room: ROOM };
  const enemy = engine.sparOpponent(state.character!, ROOM, seq(0));
  const rules = engine.sparRules(ROOM)!;
  return { ...state, phase: { kind: "battle", enemies: [enemy], order: ["hero", 0], budget: FULL_BUDGET, effects: NO_EFFECTS, spar: { onLoss: rules.onLoss, xpShare: rules.xpShare }, ...over } };
}

describe("sparRules", () => {
  it("fills in what the room leaves out", () => {
    expect(gameWith({}).sparRules(ROOM)).toEqual(SPAR_DEFAULTS);
    expect(gameWith({ onLoss: "respawn", levels: [1, 2], xpShare: 0.5 }).sparRules(ROOM)).toEqual({ onLoss: "respawn", levels: [1, 2], xpShare: 0.5 });
  });

  it("is undefined in a room without sparring, and in a game without classes", () => {
    expect(gameWith(undefined).sparRules(ROOM)).toBeUndefined();
    expect(gameWith({}, { classes: {} }).sparRules(ROOM)).toBeUndefined();
  });
});

describe("sparOpponent", () => {
  const hero = withHero({ level: 3 }).character!;

  it("is a hero made up with the rng: race, class, gender, name and level", () => {
    const foe = gameWith({}).sparOpponent(hero, ROOM, seq(0));
    expect(foe).toMatchObject({ id: "spar", xpReward: 0, goldReward: 0, hero: { name: "Robin", race: "human", class: "warrior", level: 3 } });
    expect(foe.hero?.gender).toBeDefined();
    expect(foe.maxHp).toBe(foe.hp);
    // A level 3 warrior: d10 + 2 levels of 6 + CON 14 (+2) each, and the warrior's AC and attack.
    expect(foe.hp).toBe(10 + 2 + 2 * (6 + 2));
    expect(foe.ac).toBe(17);
    expect(foe.attack.count).toBe(1);
  });

  it("is the same one for the same rng, another for another", () => {
    const engine = gameWith({});
    expect(engine.sparOpponent(hero, ROOM, seq(0.3, 0.6, 0.1))).toEqual(engine.sparOpponent(hero, ROOM, seq(0.3, 0.6, 0.1)));
    expect(engine.sparOpponent(hero, ROOM, seq(0)).hero?.class).not.toBe(engine.sparOpponent(hero, ROOM, seq(0.99)).hero?.class);
  });

  it("its level is the hero's plus a roll in the room's range, never below 1 nor above the last level", () => {
    const engine = gameWith({ levels: [-5, 2] });
    expect(engine.sparOpponent(hero, ROOM, seq(0)).hero?.level).toBe(1);
    expect(engine.sparOpponent(hero, ROOM, seq(0.99)).hero?.level).toBe(5);
    const top = withHero({ level: TERMINAL_VOID.rules.maxLevel }).character!;
    expect(engine.sparOpponent(top, ROOM, seq(0.99)).hero?.level).toBe(TERMINAL_VOID.rules.maxLevel);
  });

  it("has the class's skills and spells of its level, only the ones an enemy can use", () => {
    const engine = gameWith({ levels: [0, 0] });
    const warrior = (level: number) => engine.sparOpponent({ ...hero, level }, ROOM, seq(0));
    expect(warrior(1).skills).toEqual(["second_wind", "shove"]);
    expect(warrior(2).skills).toContain("action_surge");
    const mage = engine.sparOpponent(hero, ROOM, seq(0, 0, 0.75));
    expect(mage.hero?.class).toBe("mage");
    expect(mage.spells?.length).toBeGreaterThan(0);
    expect(mage.mp).toBeGreaterThan(0);
    expect(mage.maxMp).toBe(mage.mp);
    expect(mage.spells).not.toContain("shield");
  });

  it("has no name when the game has no names: its race and class stand in", () => {
    const foe = gameWith({}, { names: undefined }).sparOpponent(hero, ROOM, seq(0));
    expect(foe.hero?.name).toBeUndefined();
    expect(nameOf(foe)).toEqual({ ref: "fighter", id: "warrior", race: "human", gender: foe.hero?.gender });
  });

  it("is named in messages by its own name", () => {
    expect(nameOf(gameWith({}).sparOpponent(hero, ROOM, seq(0)))).toBe("Robin");  });

  it("takes the race's defenses", () => {
    const dwarf = gameWith({}).sparOpponent(hero, ROOM, seq(0, 0.3, 0));
    expect(dwarf.hero?.race).toBe("dwarf");
    expect(dwarf.resists).toEqual(["poison"]);
  });
});

describe("the spar action", () => {
  const engine = gameWith({});
  const start = { ...withHero(), room: ROOM };

  it("the hero goes in rested: full HP and MP", () => {
    const tired = { ...withHero({ hp: 1, mp: 0 }), room: ROOM };
    const hero = engine.step(tired, { type: "spar" }, seq(d(10))).state.character!;
    expect(hero.hp).toBe(engine.maxHp(hero.stats, hero.level));
    expect(hero.mp).toBe(engine.maxMp(hero.stats, hero.level));
  });

  it("starts a battle against one made-up opponent, with the usual first turns", () => {
    const r = engine.step(start, { type: "spar" }, seq(d(10)));
    expect(keysOf(r)[0]).toBe("spar.start");
    expect(r.messages[0]?.params).toEqual({ enemy: "Robin" });
    expect(battle(r.state).kind).toBe("battle");
    expect(battle(r.state).enemies).toHaveLength(1);
    expect(battle(r.state).enemies[0]?.id).toBe("spar");
    expect(battle(r.state).spar).toEqual({ onLoss: "keep", xpShare: 0.1 });
    expect(r.state.log.map((m) => m.key)).toContain("log.started");
  });

  it("is the same fight for the same rng", () => {
    expect(engine.step(start, { type: "spar" }, seq(0.4, 0.2))).toEqual(engine.step(start, { type: "spar" }, seq(0.4, 0.2)));
  });

  it("only in a room with sparring", () => {
    expect(keysOf(gameWith(undefined).step(start, { type: "spar" }, never))).toEqual(["error.noSparHere"]);
    expect(keysOf(engine.step({ ...start, room: "prompt_plaza" }, { type: "spar" }, never))).toEqual(["error.noSparHere"]);
  });

  it("not in a game without classes, nor while fighting, camping or choosing to fight", () => {
    expect(keysOf(gameWith({}, { classes: {} }).step(start, { type: "spar" }, never))).toEqual(["error.noSparHere"]);
    expect(keysOf(engine.step(sparring(engine), { type: "spar" }, never))).toEqual(["error.inBattle"]);
    expect(keysOf(engine.step({ ...start, phase: { kind: "camp", turns: 0 } }, { type: "spar" }, never))).toEqual(["error.inCamp"]);
    expect(keysOf(engine.step({ ...start, phase: { kind: "encounter", enemies: [] } }, { type: "spar" }, never))).toEqual(["error.inEncounter"]);
  });

  it("fleeing works as usual and leaves the hero in the room", () => {
    const r = engine.step(sparring(engine), { type: "flee" }, seq(d(20)));
    expect(r.state.phase).toEqual({ kind: "explore" });
    expect(r.state.room).toBe(ROOM);
  });
});

describe("how it ends", () => {
  const hit = seq(d(20));

  it("a win gives a share of the XP to the next level, no gold and no defeated enemy", () => {
    const engine = gameWith({ xpShare: 0.2 });
    const state = sparring(engine, {}, { gold: 7 });
    const weak = { ...state, phase: { ...battle(state), enemies: [{ ...battle(state).enemies[0]!, hp: 1 }] } };
    const r = engine.step(weak, { type: "attack" }, hit);
    expect(r.state.phase).toEqual({ kind: "explore" });
    // Level 1 needs 100 XP (300 × 1/3): a fifth is 20.
    expect(r.state.character).toMatchObject({ xp: 20, gold: 7, defeatedEnemies: [] });
    expect(r.state.character?.hp).toBe(engine.maxHp(r.state.character!.stats, r.state.character!.level));
    expect(keysOf(r)).toContain("spar.won");
    expect(keysOf(r)).not.toContain("battle.rewards");
    expect(r.messages.find((m) => m.key === "spar.won")?.params).toMatchObject({ xp: 20 });
    expect(r.state.log.map((m) => m.key)).toContain("log.sparWon");
  });

  it("a win can level the hero up", () => {
    const engine = gameWith({ xpShare: 1 });
    const state = sparring(engine);
    const weak = { ...state, phase: { ...battle(state), enemies: [{ ...battle(state).enemies[0]!, hp: 1 }] } };
    const r = engine.step(weak, { type: "attack" }, hit);
    expect(r.state.character?.level).toBe(2);
    expect(keysOf(r)).toContain("battle.levelUp");
  });

  it("a win at the last level gives no XP", () => {
    const engine = gameWith({});
    const state = sparring(engine, {}, { level: TERMINAL_VOID.rules.maxLevel });
    const weak = { ...state, phase: { ...battle(state), enemies: [{ ...battle(state).enemies[0]!, hp: 1 }] } };
    const r = engine.step(weak, { type: "attack" }, hit);
    expect(r.messages.find((m) => m.key === "spar.won")?.params).toMatchObject({ xp: 0 });
  });

  it("a loss that keeps everything: the hero stays in the room, rested, with gold and items, no respawn", () => {
    const engine = gameWith({ onLoss: "keep" });
    const state = { ...sparring(engine, {}, { hp: 1, gold: 40 }), respawn: "prompt_plaza" };
    const r = engine.step(state, { type: "endTurn" }, hit);
    expect(r.state.phase).toEqual({ kind: "explore" });
    expect(r.state.room).toBe(ROOM);
    expect(r.state.character?.gold).toBe(40);
    expect(r.state.character?.hp).toBe(engine.maxHp(state.character!.stats, state.character!.level));
    expect(r.state.character?.inventory).toHaveLength(2);
    expect(keysOf(r)).toContain("spar.lost");
    expect(keysOf(r)).not.toContain("battle.defeat.2");
    expect(r.state.log.map((m) => m.key)).toContain("log.sparLost");
  });

  it("a loss with respawn is the usual defeat", () => {
    const engine = gameWith({ onLoss: "respawn" });
    const state = { ...sparring(engine, {}, { hp: 1, gold: 40 }), respawn: "prompt_plaza" };
    const r = engine.step(state, { type: "endTurn" }, hit);
    expect(r.state.room).toBe("prompt_plaza");
    expect(r.state.character?.gold).toBe(20);
    expect(r.state.character?.hp).toBeGreaterThan(1);
    expect(keysOf(r)).toContain("battle.defeat.2");
  });

  it("a normal battle is not affected", () => {
    const engine = gameWith({});
    const state = withHero({ hp: 1, gold: 40 });
    const fight = { ...state, phase: { kind: "battle", enemies: [engine.createEnemy("orc")], order: ["hero", 0], budget: FULL_BUDGET, effects: NO_EFFECTS } } as GameState;
    const r = engine.step(fight, { type: "endTurn" }, hit);
    expect(keysOf(r)).toContain("battle.defeat.2");
  });
});

describe("saves", () => {
  it("a save from before sparring loads, and one made while sparring loads at explore", () => {
    const engine = gameWith({});
    const state = sparring(engine);
    const loaded = engine.deserialize(serialize(state));
    expect(loaded?.phase).toEqual({ kind: "explore" });
    expect(loaded?.room).toBe(ROOM);
    const old = JSON.parse(serialize(state));
    expect(engine.deserialize(JSON.stringify(old))).not.toBeNull();
  });
});

const quests = { practice: { objectives: [{ defeat: "goblin" }] } };
const dummy = (spar: RoomSpar, extra: object = {}) => gameWith(spar, { quests, ...extra });
const start = (engine: ReturnType<typeof gameWith>, rng = seq(0), over: Partial<GameState> = {}) => engine.step({ ...withHero(), room: ROOM, ...over }, { type: "spar" }, rng);
/** The opponent at 1 HP on the hero's turn, then an attack that hits. */
const win = (engine: ReturnType<typeof gameWith>, state: GameState) => {
  const phase = battle(state);
  const ready: GameState = { ...state, phase: { ...phase, order: ["hero", 0], enemies: phase.enemies.map((e) => ({ ...e, hp: 1 })) } };
  return engine.step(ready, { type: "attack" }, seq(d(20), 0.5));
};

describe("sparring against named enemies", () => {
  it("picks the opponent from the list with the rng, as a normal fight builds it", () => {
    const engine = dummy({ enemies: ["goblin", "wraith"] });
    const [first] = battle(start(engine, seq(0)).state).enemies;
    expect(first).toMatchObject({ id: "goblin", maxHp: TERMINAL_VOID.enemies.goblin!.hp });
    expect(first!.hero).toBeUndefined();
    const [other] = battle(start(engine, seq(0.99)).state).enemies;
    expect(other!.id).toBe("wraith");
    expect([other!.boss, other!.final]).toEqual([undefined, undefined]);
  });

  it("needs no classes to make an opponent from", () => expect(dummy({ enemies: ["goblin"] }, { classes: {} }).sparRules(ROOM)?.enemies).toEqual(["goblin"]));

  it("a win gives the XP share, no gold and no drops, and counts for a defeat quest", () => {
    const engine = dummy({ enemies: ["goblin"], xpShare: 0.5 });
    const { state } = start(engine, seq(0), { quests: { practice: { met: [false], kills: [0] } } });
    const before = state.character!;
    const result = win(engine, state);
    const after = result.state.character!;
    expect(keysOf(result)).toContain("spar.won");
    expect(keysOf(result)).toContain("quest.done");
    expect(keysOf(result)).not.toContain("battle.rewards");
    expect(after.xp).toBeGreaterThan(before.xp);
    expect([after.gold, after.inventory.length, after.defeatedEnemies]).toEqual([before.gold, before.inventory.length, before.defeatedEnemies]);
    expect(result.state.questsDone).toEqual(["practice"]);
  });

  it("a made-up hero never counts for a defeat quest", () => {
    const engine = dummy({}, { quests: { practice: { objectives: [{ defeat: "spar" }] } } });
    const { state } = start(engine, seq(0), { quests: { practice: { met: [false], kills: [0] } } });
    const result = win(engine, state);
    expect(keysOf(result)).toContain("spar.won");
    expect(result.state.quests?.practice?.met).toEqual([false]);
  });
});
