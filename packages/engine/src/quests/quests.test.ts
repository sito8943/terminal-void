import { describe, expect, it } from "vitest";
import { createEngine } from "../engine";
import { flat } from "../dice";
import type { GameData } from "../game-data";
import { serialize } from "../save";
import { deepFreeze, inBattle, keysOf, never, seq, TERMINAL_VOID, withHero } from "../test/helpers";
import type { Action } from "../step/types";
import type { GameState } from "../types";
import { activeQuests, doneQuests } from "./quests";

const npcs = {
  chief: { room: "prompt_plaza", quests: ["patrol", "cleanup", "report"] },
  scout: { room: "splash_screen" },
};
const quests = {
  patrol: { objectives: [{ talk: "scout" }, { go: "prompt_plaza" }], deliver: true, rewards: [{ do: "xp", share: 0.5 }] },
  cleanup: { objectives: [{ go: "prompt_plaza" }, { defeat: "goblin", count: 2 }], inOrder: true, rewards: [{ do: "xp", share: 0.5 }] },
  report: { objectives: [{ go: "splash_screen" }], after: ["patrol", "cleanup"] },
};
const data = { ...TERMINAL_VOID, npcs, quests: quests as GameData["quests"] };
const game = createEngine(data);

const at = (room: string, over: Partial<GameState> = {}): GameState => ({ ...withHero(), room, ...over });
/** A game from here, one action after another. */
const run = (state: GameState, ...actions: Action[]) => actions.reduce((now, action) => game.step(deepFreeze(now.state), action, seq(0.5)), { state, messages: [] as ReturnType<typeof game.step>["messages"] });
const talk = (npc: string): Action => ({ type: "talk", npc });
const accept: Action = { type: "acceptQuest" };
const decline: Action = { type: "declineQuest" };
const progress = (met: boolean[], kills = met.map(() => 0)) => ({ met, kills });

describe("offers", () => {
  it("offers the first available quest, and accepting takes it", () => {
    const offered = run(at("prompt_plaza"), talk("chief"));
    expect(keysOf(offered)).toEqual(["quest.offer"]);
    expect(offered.state.offer).toEqual({ npc: "chief", quest: "patrol" });
    const taken = run(offered.state, accept);
    // Its second objective is the room they are in.
    expect(keysOf(taken)).toEqual(["quest.start", "quest.objective", "quest.next"]);
    expect(activeQuests(taken.state)).toEqual(["patrol"]);
    expect(taken.state.offer).toBeUndefined();
  });

  it("puts a declined one last, until accepted", () => {
    const no = run(at("prompt_plaza"), talk("chief"), decline);
    expect(keysOf(no)).toEqual(["quest.declined"]);
    expect(no.state.declined).toEqual(["patrol"]);
    const next = run(no.state, talk("chief"));
    expect(next.state.offer?.quest).toBe("cleanup");
    const again = run(next.state, decline, talk("chief"));
    expect(again.state.offer?.quest).toBe("patrol");
    expect(run(again.state, accept).state.declined).toEqual(["cleanup"]);
  });

  it("one that can't be turned down starts as soon as it is told, with what is already true", () => {
    const sworn = createEngine({ ...data, quests: { ...data.quests, patrol: { ...quests.patrol, declinable: false } } as GameData["quests"] });
    const told = sworn.step(deepFreeze(at("prompt_plaza", { declined: ["patrol", "cleanup"] })), talk("chief"), seq(0.5));
    // Its second objective is the room they are in.
    expect(told.messages.map((m) => m.key)).toEqual(["quest.offer", "quest.start", "quest.objective", "quest.next"]);
    expect(activeQuests(told.state)).toEqual(["patrol"]);
    expect(told.state.offer).toBeUndefined();
    expect(told.state.declined).toEqual(["cleanup"]);
    for (const answer of [accept, decline]) expect(sworn.step(told.state, answer, seq(0.5)).messages.map((m) => m.key)).toEqual(["error.noOffer"]);
    // An offer saved before it could not be turned down is not one to answer.
    const saved = at("prompt_plaza", { offer: { npc: "chief", quest: "patrol" } });
    expect(sworn.standingOffer(saved)).toBeUndefined();
  });

  it("any other action drops the offer", () => {
    const offered = run(at("prompt_plaza"), talk("chief"));
    const other = run(offered.state, { type: "rest" });
    expect(other.state.offer).toBeUndefined();
    expect(keysOf(run(other.state, accept))).toEqual(["error.noOffer"]);
    expect(keysOf(run(other.state, decline))).toEqual(["error.noOffer"]);
  });

  it("opens a quest only after the ones it comes after", () => {
    const done = at("prompt_plaza", { questsDone: ["patrol"] });
    expect(game.isQuestAvailable(done, "report")).toBe(false);
    expect(game.isQuestAvailable({ ...done, questsDone: ["patrol", "cleanup"] }, "report")).toBe(true);
    expect(run({ ...done, questsDone: ["patrol", "cleanup"] }, talk("chief")).state.offer?.quest).toBe("report");
  });

  it("reminds of an active one with nothing new to offer, then says the after line", () => {
    const busy = at("prompt_plaza", { quests: { cleanup: progress([true, false]) }, questsDone: ["patrol"] });
    expect(keysOf(run(busy, talk("chief")))).toEqual(["quest.reminder"]);
    const over = at("prompt_plaza", { questsDone: ["patrol", "cleanup", "report"] });
    expect(keysOf(run(over, talk("chief")))).toEqual(["npc.after"]);
    expect(keysOf(run(at("splash_screen"), talk("scout")))).toEqual(["npc.talk"]);
  });

  it("knows who gives what", () => {
    expect(game.questsOf("chief")).toEqual(["patrol", "cleanup", "report"]);
    expect(game.questGiver("cleanup")).toBe("chief");
    expect(game.questGiver("nope")).toBeUndefined();
  });
});

describe("objectives", () => {
  it("in any order: each counts when it happens, and a delivered one waits for its giver", () => {
    const state = at("splash_screen", { quests: { patrol: progress([false, false]) } });
    const talked = run(state, talk("scout"));
    expect(keysOf(talked)).toEqual(["quest.talk", "quest.objective", "quest.next"]);
    expect(talked.messages[1]?.params).toEqual({ quest: { ref: "quest", id: "patrol" }, index: 0 });
    const back = run(talked.state, { type: "move", to: "prompt_plaza" });
    expect(keysOf(back)).toEqual(expect.arrayContaining(["quest.objective", "quest.ready"]));
    expect(game.isQuestReady(back.state, "patrol")).toBe(true);
    const handed = run({ ...back.state, phase: { kind: "explore" } }, talk("chief"));
    expect(keysOf(handed).slice(0, 2)).toEqual(["quest.done", "feature.xp"]);
    expect(handed.messages[1]?.params).toMatchObject({ feature: { ref: "npc", id: "chief" } });
    expect(handed.state.character?.xp).toBeGreaterThan(0);
    expect(doneQuests(handed.state)).toEqual(["patrol"]);
    expect(activeQuests(handed.state)).toEqual([]);
    expect(handed.state.offer?.quest).toBe("cleanup");
  });

  it("meets a go at once when accepted in that room", () => {
    const taken = run(at("prompt_plaza", { declined: ["patrol"] }), talk("chief"), accept);
    expect(keysOf(taken)).toEqual(["quest.start", "quest.objective", "quest.next"]);
    expect(taken.state.quests?.cleanup).toEqual(progress([true, false]));
  });

  it("in order: only the first one not met counts", () => {
    const state = { ...inBattle("goblin", { weapon: { id: "bow", type: "weapon" as const, damage: flat(99) } }), quests: { cleanup: progress([false, false]) } };
    const won = run(state, { type: "attack" });
    expect(won.state.quests?.cleanup).toEqual(progress([false, false]));
  });

  it("counts defeated enemies of an accepted quest, and ends it with its rewards", () => {
    const hero = { weapon: { id: "bow", type: "weapon" as const, damage: flat(99) } };
    const fight = { ...inBattle("goblin", hero), quests: { cleanup: progress([true, false]) } };
    const first = run(fight, { type: "attack" });
    expect(first.state.quests?.cleanup).toEqual(progress([true, false], [0, 1]));
    expect(keysOf(first)).not.toContain("quest.objective");
    const second = run({ ...first.state, phase: inBattle("goblin", hero).phase }, { type: "attack" });
    expect(keysOf(second)).toEqual(expect.arrayContaining(["quest.objective", "quest.done"]));
    expect(doneQuests(second.state)).toEqual(["cleanup"]);
    expect(game.objectivesOf(second.state, "cleanup").map((o) => [o.met, o.kills, o.count])).toEqual([[true, 1, 1], [true, 2, 2]]);
  });

  it("counts nothing before the quest is accepted", () => {
    const won = run(inBattle("goblin", { weapon: { id: "bow", type: "weapon", damage: flat(99) } }), { type: "attack" });
    expect(won.state.quests).toBeUndefined();
  });

  it("tells how each objective stands", () => {
    const state = at("prompt_plaza", { quests: { cleanup: progress([true, false], [0, 1]) } });
    expect(game.objectivesOf(state, "cleanup")[1]).toEqual({ objective: { defeat: "goblin", count: 2 }, met: false, kills: 1, count: 2, open: true });
    expect(game.objectivesOf(at("prompt_plaza"), "cleanup").map((o) => o.open)).toEqual([false, false]);
    expect(game.objectivesOf(state, "nope")).toEqual([]);
  });

  it("gives only what the hero can use", () => {
    const mana = createEngine({ ...data, quests: { report: { objectives: [{ go: "splash_screen" }], rewards: [{ do: "xp", share: 0.5, only: "casters" }, { do: "mana", sides: 4 }] } } });
    const state = at("prompt_plaza", { offer: { npc: "chief", quest: "report" } });
    const taken = mana.step(state, accept, never);
    const there = mana.step(taken.state, { type: "move", to: "splash_screen" }, seq(0.5));
    expect(keysOf(there)).toContain("quest.done");
    expect(keysOf(there)).not.toContain("feature.xp");
    expect(keysOf(there)).not.toContain("feature.mana");
  });
});

describe("saves", () => {
  const state = at("prompt_plaza", { quests: { cleanup: progress([true, false], [0, 1]) }, questsDone: ["patrol"], declined: ["report"] });

  it("keep quests and the standing offer", () => {
    expect(game.deserialize(serialize(state))).toMatchObject({ quests: state.quests, questsDone: ["patrol"], declined: ["report"] });
    const offered = run(at("prompt_plaza"), talk("chief"));
    expect(game.deserialize(serialize(offered.state))?.offer).toEqual({ npc: "chief", quest: "patrol" });
  });

  it("from before quests load without them", () => {
    const loaded = game.deserialize(serialize(at("prompt_plaza")));
    expect(loaded).not.toBeNull();
    expect(Object.keys(loaded ?? {})).not.toEqual(expect.arrayContaining(["quests"]));
    expect(loaded?.questsDone).toBeUndefined();
  });

  it("drop quests the game lost and fit progress to the objectives", () => {
    const save = JSON.parse(serialize(state));
    const loaded = game.deserialize(JSON.stringify({ ...save, quests: { gone: progress([true]), cleanup: progress([true]) }, declined: ["gone"], offer: { npc: "scout", quest: "report" } }));
    expect(loaded?.quests).toEqual({ cleanup: progress([true, false]) });
    expect(loaded?.declined).toBeUndefined();
    expect(loaded?.offer).toBeUndefined();
  });

  it("reject bad shapes", () => {
    const save = JSON.parse(serialize(state));
    for (const bad of [{ quests: [] }, { quests: { cleanup: { met: [1], kills: [0] } } }, { quests: { cleanup: { met: [true] } } }, { questsDone: "patrol" }, { declined: [4] }, { offer: { npc: "chief" } }]) {
      expect(game.deserialize(JSON.stringify({ ...save, ...bad }))).toBeNull();
    }
  });

  it("a new game starts with none", () => {
    const started = game.step(state, { type: "newGame", name: "Ada", classKey: "hunter" }, never).state;
    expect([started.quests, started.questsDone, started.declined]).toEqual([undefined, undefined, undefined]);
  });
});

describe("talks that move a quest on", () => {
  const chained = createEngine({
    ...data,
    npcs: { ...npcs, scout: { room: "splash_screen", quests: ["errand"] } },
    quests: { ...quests, errand: { objectives: [{ go: "prompt_plaza" }, { talk: "chief" }, { go: "prompt_plaza" }, { talk: "scout" }], inOrder: true, deliver: true } } as GameData["quests"],
  });
  const step = (state: GameState, action: Action) => chained.step(deepFreeze(state), action, seq(0.5));

  it("a go to the room the hero stands in, opened by a talk, is met at once", () => {
    const state = at("prompt_plaza", { quests: { errand: progress([true, false, false, false]) } });
    const talked = step(state, talk("chief"));
    expect(talked.state.quests?.errand?.met).toEqual([true, true, true, false]);
  });

  it("talking to the giver for the last objective hands it in, in one talk", () => {
    const state = at("splash_screen", { quests: { errand: progress([true, true, true, false]) } });
    const talked = step(state, talk("scout"));
    expect(keysOf(talked)).toEqual(["quest.talk", "quest.objective", "quest.done"]);
    expect(doneQuests(talked.state)).toEqual(["errand"]);
  });
});

/** A quest limited like this, and one after it. */
const questsFor = (conditions: object) => ({ lesson: { objectives: [{ go: "splash_screen" }], ...conditions }, sequel: { objectives: [{ go: "splash_screen" }], after: ["lesson"] } });

describe("who a quest is for", () => {
  const races = { elf: { id: "elf" }, high_elf: { id: "high_elf", of: "elf" }, dwarf: { id: "dwarf" } };
  const teacher = { chief: { room: "prompt_plaza", quests: ["lesson", "sequel"] } };
  /** What talking to the chief says, with the lesson limited like this, for a hunter like this. */
  const told = (conditions: object, hero: Parameters<typeof withHero>[0] = {}, over: Partial<GameState> = {}) => {
    const limited = createEngine({ ...data, races: races as GameData["races"], defaultRace: "dwarf", npcs: teacher, quests: questsFor(conditions) as GameData["quests"] });
    return limited.step(deepFreeze({ ...withHero(hero), room: "prompt_plaza", ...over }), talk("chief"), seq(0.5)).messages.map((m) => m.key);
  };

  it("is offered only to its classes", () => {
    expect(told({ classes: ["hunter", "mage"] })).toEqual(["quest.offer"]);
    expect(told({ classes: ["mage"] })).toEqual(["npc.talk"]);
  });

  it("is offered to its races, a subrace counting as its race", () => {
    expect(told({ races: ["elf"] }, { race: "elf" })).toEqual(["quest.offer"]);
    expect(told({ races: ["elf"] }, { race: "high_elf" })).toEqual(["quest.offer"]);
    expect(told({ races: ["high_elf"] }, { race: "elf" })).toEqual(["npc.talk"]);
    expect(told({ races: ["elf"] }, { race: "dwarf" })).toEqual(["npc.talk"]);
  });

  it("is offered from its level on", () => {
    expect(told({ minLevel: 3 }, { level: 2 })).toEqual(["npc.talk"]);
    expect(told({ minLevel: 3 }, { level: 3 })).toEqual(["quest.offer"]);
  });

  it("comes after the one of several quests this hero can take, never after none", () => {
    const lessons = {
      melee: { objectives: [{ go: "splash_screen" }], classes: ["hunter"] },
      magic: { objectives: [{ go: "splash_screen" }], classes: ["mage"] },
      woods: { objectives: [{ go: "splash_screen" }], after: ["melee", "magic"] },
      spells: { objectives: [{ go: "splash_screen" }], after: ["magic"] },
    };
    const limited = createEngine({ ...data, npcs: { chief: { room: "prompt_plaza", quests: ["woods", "spells"] } }, quests: lessons as GameData["quests"] });
    const offers = (questsDone: string[]) => limited.step(deepFreeze(at("prompt_plaza", { questsDone })), talk("chief"), seq(0.5)).messages.map((m) => m.key);
    expect(offers([])).toEqual(["npc.talk"]);
    expect(offers(["melee"])).toEqual(["quest.offer"]);
  });

  it("says the after lines once the quests for this hero are done, not before a level lets one in", () => {
    const other = { objectives: [{ go: "splash_screen" }] };
    const limited = createEngine({ ...data, npcs: { chief: { room: "prompt_plaza", quests: ["lesson", "sequel", "other"] } }, quests: { ...questsFor({ classes: ["mage"] }), other } as GameData["quests"] });
    const said = limited.step(deepFreeze(at("prompt_plaza", { questsDone: ["other"] })), talk("chief"), seq(0.5));
    expect(said.messages.map((m) => m.key)).toEqual(["npc.after"]);
    expect(told({ minLevel: 9 }, {}, { questsDone: [] })).toEqual(["npc.talk"]);
  });
});

const named = (key: string, result: ReturnType<typeof run>) => result.messages.find((m) => m.key === key)?.params;
const quest = (id: string) => ({ ref: "quest", id });

describe("what to do next", () => {
  it("with inOrder, names the next objective after the ones met", () => {
    const taken = run(at("prompt_plaza", { declined: ["patrol"] }), talk("chief"), accept);
    expect(keysOf(taken)).toEqual(["quest.start", "quest.objective", "quest.next"]);
    expect(named("quest.next", taken)).toEqual({ quest: quest("cleanup"), indexes: [1] });
  });

  it("in any order, one line with all that are open", () => {
    const three = { patrol: { objectives: [{ talk: "scout" }, { go: "prompt_plaza" }, { defeat: "goblin" }] } };
    const engine = createEngine({ ...data, quests: three as GameData["quests"] });
    const talked = engine.step(deepFreeze(at("splash_screen", { quests: { patrol: progress([false, false, false]) } })), talk("scout"), seq(0.5));
    expect(talked.messages.map((m) => m.key)).toEqual(["quest.talk", "quest.objective", "quest.next"]);
    expect(talked.messages.at(-1)?.params).toEqual({ quest: quest("patrol"), indexes: [1, 2] });
  });

  it("with all met and one to hand in, says to whom and where", () => {
    const back = run(at("splash_screen", { quests: { patrol: progress([true, false]) } }), { type: "move", to: "prompt_plaza" });
    expect(keysOf(back)).not.toContain("quest.next");
    expect(named("quest.ready", back)).toEqual({ quest: quest("patrol"), npc: { ref: "npc", id: "chief" }, room: { ref: "room", id: "prompt_plaza" } });
  });

  it("says neither for one that ends by itself, nor when talking to the giver hands it in", () => {
    const won = run({ ...inBattle("goblin", { weapon: { id: "bow", type: "weapon", damage: flat(99) } }), quests: { cleanup: progress([true, false], [0, 1]) } }, { type: "attack" });
    expect(keysOf(won)).toContain("quest.done");
    const own = { patrol: { objectives: [{ talk: "chief" }], deliver: true } };
    const engine = createEngine({ ...data, quests: own as GameData["quests"] });
    const talked = engine.step(deepFreeze(at("prompt_plaza", { quests: { patrol: progress([false]) } })), talk("chief"), seq(0.5));
    expect(talked.messages.map((m) => m.key)).toEqual(expect.arrayContaining(["quest.objective", "quest.done"]));
    for (const result of [won, talked]) expect(result.messages.filter((m) => m.key === "quest.next" || m.key === "quest.ready")).toEqual([]);
  });
});

/** XP, limited like this. */
const xp = (limits: object) => ({ do: "xp", share: 0.5, ...limits });
/** The XP a hunter (a class without spells) gets from a quest with this reward, done by walking in. */
const questGives = (limits: object) => {
  const engine = createEngine({ ...data, quests: { report: { objectives: [{ go: "splash_screen" }], rewards: [xp(limits)] } } as GameData["quests"] });
  const state = at("prompt_plaza", { quests: { report: progress([false]) } });
  const done = engine.step(deepFreeze(state), { type: "move", to: "splash_screen" }, seq(0.5));
  return done.state.character!.xp - state.character!.xp;
};
/** The XP a hunter gets from an NPC who gives this to these classes. */
const gift = (classes: string[]) => {
  const engine = createEngine({ ...data, npcs: { scout: { room: "splash_screen", gives: [xp({ classes })] } } as GameData["npcs"], quests: {} });
  const state = at("splash_screen");
  return engine.step(deepFreeze(state), talk("scout"), seq(0.5)).state.character!.xp - state.character!.xp;
};

describe("rewards limited to classes", () => {
  it("a quest reward goes to its classes only", () => {
    expect(questGives({ classes: ["hunter", "mage"] })).toBeGreaterThan(0);
    expect(questGives({ classes: ["mage"] })).toBe(0);
  });

  it("with `only` too, both must hold", () => {
    expect(questGives({ classes: ["hunter"], only: "others" })).toBeGreaterThan(0);
    expect(questGives({ classes: ["hunter"], only: "casters" })).toBe(0);
    expect(questGives({ classes: ["mage"], only: "others" })).toBe(0);
  });

  it("the same for what an NPC gives", () => {
    expect(gift(["hunter"])).toBeGreaterThan(0);
    expect(gift(["mage"])).toBe(0);
  });
});
