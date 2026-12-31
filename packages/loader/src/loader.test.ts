import { describe, expect, it } from "vitest";
import { blanksAt, blankValuesAt, gameFrom, lookFrom, wrongBlanks } from ".";
import { parseDice } from "./game";
import { textsFrom } from "./texts";

describe("the data", () => {
  it("reads dice wherever they are, and nothing else", () => {
    expect(parseDice("2d4+2")).toEqual({ count: 2, sides: 4, bonus: 2 });
    expect(parseDice("1d6 - 1")).toEqual({ count: 1, sides: 6, bonus: -1 });
    for (const text of ["d6", "1d", "sword", "1d6x"]) expect(parseDice(text)).toBeNull();
    const game = gameFrom({ skills: { rest: { effects: [{ do: "heal", dice: "1d10" }] } } });
    expect(game.skills.rest?.effects).toEqual([{ do: "heal", dice: { count: 1, sides: 10, bonus: 0 } }]);
  });

  it("puts the loose things on their own, and the id in the rows that carry it", () => {
    const game = gameFrom({ game: { startRoom: "quay", titles: { hero: "crab" } }, items: { club: { damage: "1d8" } }, enemies: { crab: { hp: 3 } } });
    expect(game).toEqual({ startRoom: "quay", titles: { hero: "crab" }, items: { club: { id: "club", damage: { count: 1, sides: 8, bonus: 0 } } }, enemies: { crab: { hp: 3 } } });
  });

  it("an empty stats table is a game without stats", () => {
    expect(gameFrom({ stats: {} }).stats).toBeUndefined();
    expect(gameFrom({ stats: { str: {} } }).stats).toEqual({ str: {} });
  });

  it("the old expert of a check becomes the class's own check, unless the class says otherwise", () => {
    const game = gameFrom({
      checks: { sneak: { expert: "rogue", target: 12 }, pick: { expert: "rogue", target: 12 }, force: { expert: "ghost", target: 12 } },
      classes: { rogue: { hitDie: 8, checks: { pick: "proficient" } }, bard: { hitDie: 8 } },
    });
    expect(game.classes.rogue?.checks).toEqual({ pick: "proficient", sneak: "expert" });
    expect(game.classes.bard?.checks).toBeUndefined();
  });

  it("names are optional, and stay text", () => {
    expect(gameFrom({ stats: {} }).names).toBeUndefined();
    const names = { elf: { any: ["Aelin", "2d6"] } };
    expect(gameFrom({ names }).names).toEqual(names);
  });

  it("conditions carry their id, and the dice of what hurts", () => {
    const game = gameFrom({ conditions: { burning: { hurts: { dice: "1d4", damageType: "fire" }, ends: ["save"] } } });
    expect(game.conditions).toEqual({ burning: { id: "burning", hurts: { dice: { count: 1, sides: 4, bonus: 0 }, damageType: "fire" }, ends: ["save"] } });
  });
});

describe("the texts", () => {
  const texts = textsFrom({
    content: {
      spells: { fire: { name: "Fire", description: "{dice} damage, {what}" } },
      features: { lamp: { detail: "{percent}%: {mana ? MP : XP}", loot: { gold: "{gold} of {total}" } } },
      skills: { toll: { name: "Toll", description: "", used: "{enemy} calls {enemies}" } },
      attacks: { bite: { name: "Bite", used: "{enemy} bites {target}: {damage} damage." }, claw: "Claw" },
    },
    story: { "boss.appears": "The {enemy}!" },
    words: { ui: { update: { steps: ["Saving {hero}", "Done"] } } },
  }, {}) as never as { [K: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

  it("fills the blanks, and leaves the unknown ones to be seen", () => {
    expect(texts.content.spells.fire.description("3d6")).toBe("3d6 damage, {what}");
    expect(texts.content.features.lamp.loot.gold(3, 9)).toBe("3 of 9");
    expect(texts.content.skills.toll.used({ enemy: "Sexton", enemies: "two" })).toBe("Sexton calls two");
    expect(texts.story["boss.appears"]({ enemy: "Wight" })).toBe("The Wight!");
    expect(texts.content.attacks.bite.used({ enemy: "Wolf", target: "Ada", damage: 5 })).toBe("Wolf bites Ada: 5 damage.");
    expect(texts.content.attacks.claw).toBe("Claw");
  });

  it("chooses between two words", () => {
    const { detail } = texts.content.features.lamp;
    expect([detail({ percent: 70, mana: true }), detail({ percent: 45, mana: false })]).toEqual(["70%: MP", "45%: XP"]);
  });

  it("leaves out the step about the hero while there is none", () => {
    const { steps } = texts.words.ui.update;
    expect(steps("Ada")).toEqual(["Saving Ada", "Done"]);
    expect(steps(null)).toEqual(["Done"]);
  });

  it("finds the blanks nothing fills", () => {
    expect(wrongBlanks({ story: { "boss.appears": "The {enmy}!", "camp.made": "{hero}" }, content: { rooms: { quay: { name: "{x}" } } }, words: { ui: { update: { steps: ["{hero}", "{y}"] } } } })).toEqual([
      { where: "story.boss.appears", blank: "enmy", known: ["enemy"] },
      { where: "story.camp.made", blank: "hero", known: [] },
      { where: "content.rooms.quay.name", blank: "x", known: [] },
      { where: "words.ui.update.steps.1", blank: "y", known: ["hero"] },
    ]);
  });
});

describe("the shares and limits of the data in the texts", () => {
  const texts = {
    content: {
      spells: { bite: { description: "{drain}%" } },
      skills: { dodge: { description: "{takes}%" }, stab: { description: "+{dice}, one more die every {every} levels" }, toll: { description: "{uses} per battle, at {below}% HP" }, feed: { description: "{dice} HP" }, plain: { description: "{uses} {below} {takes}" } },
      items: { flask: { description: "{damage}, ×{weak}" }, rum: { description: "{weak}" } },
    },
  };
  const data = {
    spells: { bite: { effects: [{ do: "damage", dice: "1d4" }, { do: "heal", when: "hit", share: 0.5 }] } },
    skills: { dodge: { effects: [{ do: "lessDamage", takes: 0.07 }] }, stab: { effects: [{ do: "damage", when: "hit", dice: "1d6", moreDieEvery: 2 }] }, toll: { uses: 1, below: 0.125, effects: [] }, feed: { effects: [{ do: "heal", when: "kill", dice: "3" }] }, plain: { effects: [] } },
    items: { flask: { damage: "2d8" }, rum: { effect: { hp: "1d6" } } },
  };
  interface Said {
    content: { spells: { bite: { description: (dice: string) => string } }; skills: unknown; items: unknown };
  }

  const itemsWith = (rules?: unknown): unknown => (textsFrom(texts, { ...data, rules }) as Said).content.items;

  it("says shares as percents, and leaves those its thing doesn't have", () => {
    const { content } = textsFrom(texts, data) as Said;
    expect(content.spells.bite.description("")).toBe("50%");
    expect(content.skills).toEqual({ dodge: { description: "7%" }, stab: { description: "+1d6, one more die every 2 levels" }, toll: { description: "1 per battle, at 12.5% HP" }, feed: { description: "3 HP" }, plain: { description: "{uses} {below} {takes}" } });
  });

  it("says how much more hurts what is weak: the rules' number, or the engine's", () => {
    expect(itemsWith()).toEqual({ flask: { description: "2d8, ×2" }, rum: { description: "{weak}" } });
    expect(itemsWith({ damage: { weak: 1.5, resists: 0.5 } })).toEqual({ flask: { description: "2d8, ×1.5" }, rum: { description: "{weak}" } });
  });
});

const description = (text: string) => ({ description: text });
const oneDie = (sides: number) => ({ count: 1, sides, bonus: 0 });

describe("the numbers of the class rules in the texts", () => {
  const texts = {
    content: {
      spells: { hex: description("+{extra}") },
      skills: { hands: description("{perLevel} per level"), life: description("{perLevel}, up to {upTo}%"), quick: description("{spends} points {uses}"), skin: description("{base}"), arts: description("{dice}"), cut: description("{uses}") },
      conditions: { innate: description("+{spellDc}") },
    },
  };
  const data = {
    spells: { hex: { effects: [{ do: "mark", dice: "1d6" }] } },
    skills: {
      hands: { uses: { perLevel: 5 }, effects: [{ do: "heal", points: true }] },
      life: { effects: [{ do: "heal", perLevel: 5, upTo: 0.5 }] },
      quick: { spends: 2, uses: { stat: "cha" }, effects: [{ do: "moreActions", spell: "bonus" }] },
      skin: { effects: [{ do: "armor", base: 10, stats: ["dex"] }] },
      arts: { effects: [{ do: "moreAttacks", count: 1, damage: "1d6" }] },
      cut: { sharesUses: "hands", effects: [] },
    },
    conditions: { innate: { spellDc: 1 } },
  };

  it("says them, and leaves the uses that grow", () => {
    expect((textsFrom(texts, data) as typeof texts & { content: { spells: { hex: { description: unknown } } } }).content).toMatchObject({
      skills: { hands: { description: "5 per level" }, life: { description: "5, up to 50%" }, quick: { description: "2 points {uses}" }, skin: { description: "10" }, arts: { description: "1d6" }, cut: { description: "{uses}" } },
      conditions: { innate: { description: "+1" } },
    });
    const { spells } = (textsFrom(texts, data) as { content: { spells: { hex: { description: (dice: string) => string } } } }).content;
    expect(spells.hex.description("")).toBe("+1d6");
  });

  it("reads the dice inside blocks and marks, and leaves the ids of the forms", () => {
    const game = gameFrom({
      spells: { hex: { effects: [{ do: "mark", dice: "1d6" }] } },
      skills: { arts: { effects: [{ do: "moreAttacks", damage: "1d6", byLevel: { "5": "1d8" } }, { do: "shapeshift", forms: { "2": "wolf" } }] } },
    });
    expect(game.spells.hex?.effects).toEqual([{ do: "mark", dice: oneDie(6) }]);
    expect(game.skills.arts?.effects).toEqual([{ do: "moreAttacks", damage: oneDie(6), byLevel: { "5": oneDie(8) } }, { do: "shapeshift", forms: { "2": "wolf" } }]);
  });
});

describe("the numbers of the data in the texts", () => {
  const data = {
    spells: { darts: { cost: 2, effects: [{ do: "damage", dice: "1d4+1", hits: 3 }] }, ward: { reaction: true, cost: 4, effects: [{ do: "armor", when: "hurt", ac: 5 }] }, wave: { effects: [{ do: "damage", to: "enemies", dice: "1d6", maxTargets: 2 }, { do: "summon", enemies: ["crab", "crab", "eel"] }] } },
    skills: { flurry: { effects: [{ do: "moreAttacks", when: "always", perAction: 2 }, { do: "summon", enemies: ["crab", "eel"] }] }, barb: { effects: [{ do: "damage", dice: "1d4", roll: "attack", hits: 2 }, { do: "roll", when: "always", critFrom: 19 }, { do: "heal", dice: "1d8" }] } },
    items: { rum: { effect: { hp: "1d6+2", mp: "1d6" } }, flask: { damage: "2d8" } },
  };
  const written = {
    content: {
      spells: { darts: { description: "{hits} darts of {dice}" }, ward: { description: "+{ac} armor" }, wave: { description: "{targets} hit, {summons} join" } },
      skills: { flurry: { description: "{count} attacks, {summons} join" }, barb: { description: "{roll} or more, +{dice}, {hits} times" } },
      items: { rum: { description: "{hp} HP, {mp} MP" }, flask: { description: "{damage}, {hp}" }, lost: { description: "{hp}" } },
    },
    words: { ui: { lines: { reactionsDetail: "for {cost} MP" } } },
  };

  interface Filled {
    content: {
      spells: Record<"darts" | "ward" | "wave", { description: (dice: string) => string }>;
      skills: Record<"barb" | "flurry", { description: string }>;
      items: Record<string, { description: string }>;
    };
    words: { ui: { lines: { reactionsDetail: string } } };
  }

  it("fills them when the game loads, and leaves those its thing doesn't have", () => {
    const { content, words } = textsFrom(written, data) as Filled;
    expect([content.spells.darts.description("1d4+1"), content.spells.ward.description("")]).toEqual(["3 darts of 1d4+1", "+5 armor"]);
    expect(content.spells.wave.description("")).toBe("2 hit, 3 join");
    expect(content.skills.barb.description).toBe("19 or more, +1d4, 2 times");
    expect(content.skills.flurry.description).toBe("2 attacks, 2 join");
    expect(Object.values(content.items)).toEqual([{ description: "1d6+2 HP, 1d6 MP" }, { description: "2d8, {hp}" }, { description: "{hp}" }]);
    expect(words.ui.lines.reactionsDetail).toBe("for 4 MP");
  });

  it("finds those its thing doesn't have, unless the data can't be read", () => {
    expect(wrongBlanks(written, data).map(({ where, known }) => [where, known])).toEqual([
      ["content.items.flask.description", ["damage", "weak"]],
      ["content.items.lost.description", []],
    ]);
    expect(wrongBlanks(written)).toEqual([]);
  });
});

/** A language with a skill that saves and one that aims. */
const written = (stats: unknown, rolls?: unknown) => ({
  content: { stats, skills: { shove: { description: "saves ({saves})" }, aim: { description: "{advantage}, {disadvantage}, {saves}" } } },
  words: { rolls },
});

describe("the saves and the rolls in the texts of skills", () => {
  const data = { skills: { shove: { effects: [{ do: "condition", save: ["str", "dex"] }] }, aim: { effects: [{ do: "roll", gives: "advantage" }] } } };
  const skillsIn = (texts: unknown, lang?: string) => (textsFrom(texts, data, lang) as { content: { skills: Record<string, { description: string }> } }).content.skills;

  it("names the saves in each language, or by id if it has no name for them", () => {
    const es = written({ str: { short: "FUE" }, dex: { short: "DES" } });
    expect(skillsIn(es, "es").shove?.description).toBe("saves (FUE o DES)");
    expect(skillsIn(written({ str: { short: "STR" } }), "en").shove?.description).toBe("saves (STR or dex)");
    expect(skillsIn(es, "not a language").shove?.description).toBe("saves (FUE/DES)");
  });

  it("says what advantage is, and leaves what isn't there to be seen", () => {
    const texts = written({}, { advantage: "advantage (2d20)" });
    expect(skillsIn(texts).aim?.description).toBe("advantage (2d20), {disadvantage}, {saves}");
    expect(wrongBlanks(texts, data).map(({ blank, known }) => [blank, known])).toEqual([
      ["disadvantage", ["advantage"]],
      ["saves", ["advantage"]],
    ]);
  });

  it("says what the game's advantage rolls or adds, also inside a skill, and finds words for the other way", () => {
    const texts = written({}, { advantage: "best of {dice}", disadvantage: "-{bonus}" });
    const aim = (advantage?: unknown) => (textsFrom(texts, { ...data, rules: { advantage } }) as { content: { skills: Record<string, { description: string }> } }).content.skills.aim?.description;
    expect(aim()).toBe("best of 2d20, -{bonus}, {saves}");
    expect(aim({ dice: 3 })).toBe("best of 3d20, -{bonus}, {saves}");
    expect(aim({ bonus: 5 })).toBe("best of {dice}, -5, {saves}");
    expect(wrongBlanks(texts, { ...data, rules: { advantage: { bonus: 5 } } })).toContainEqual({ where: "words.rolls.advantage", blank: "dice", known: ["bonus"] });
  });

  it("offers them where they can be", () => {
    expect(blanksAt(["content", "skills", "shove", "description"], data)).toEqual(["saves", "advantage", "disadvantage"]);
    expect(blanksAt(["content", "skills", "aim", "description"], data)).toEqual(["advantage", "disadvantage"]);
  });
});

it("npcs are a table of their own, with the dice of what they give", () => {
  const game = gameFrom({ npcs: { clerk: { room: "hall", gives: [{ do: "loot", item: "potion", itemFrom: 10, gold: "1d6" }] } } });
  expect(game.npcs).toEqual({ clerk: { room: "hall", gives: [{ do: "loot", item: "potion", itemFrom: 10, gold: { count: 1, sides: 6, bonus: 0 } }] } });
});

it("joins each picture with what the look says about it", () => {
  const look = lookFrom({ id: "x", pictures: { enemies: { crab: { height: 0.5 }, ghost: {} } } }, {}, { areas: { bay: "/bay.svg" }, enemies: { crab: "/crab.svg", eel: "/eel.svg" }, races: {}, classes: {}, items: { club: "/club.svg" }, spells: { spark: "/spark.svg" }, scenarios: { cave: "/cave.svg" }, npcs: { clerk: "/clerk.svg" }, screens: { title: "/title.svg" } }, {});
  expect(look.pictures).toEqual({
    areas: { bay: { src: "/bay.svg", focus: "50% 50%" } },
    enemies: { crab: { src: "/crab.svg", height: 0.5 }, ghost: { src: undefined, height: 1 }, eel: { src: "/eel.svg", height: 1 } },
    races: {},
    classes: {},
    items: { club: { src: "/club.svg" } },
    skills: {},
    spells: { spark: { src: "/spark.svg" } },
    damageTypes: {},
    enemyTypes: {},
    conditions: {},
    scenarios: { cave: { src: "/cave.svg", focus: "50% 50%" } },
    npcs: { clerk: { src: "/clerk.svg" } },
    screens: { title: { src: "/title.svg", focus: "50% 50%" } },
    icons: {},
  });
});

it("never throws, whatever the files hold", () => {
  for (const value of [undefined, null, 7, "x", [], [null], { spells: null }, { content: { spells: [1], features: { a: null } }, story: 3, words: { ui: { update: { steps: [1, null] } } } }]) {
    expect(() => gameFrom({ game: value, items: value })).not.toThrow();
    expect(() => lookFrom(value, { en: value }, { areas: {}, enemies: {}, races: {}, classes: {}, items: {} }, { spells: value, skills: value, items: value })).not.toThrow();
    expect(() => wrongBlanks(value, { spells: value, skills: value, items: value })).not.toThrow();
  }
});

it("says which blanks a place has", () => {
  expect(blanksAt(["story", "boss.appears"])).toEqual(["enemy"]);
  expect(blanksAt(["content", "spells", "any", "description"])).toEqual(["dice", "hits", "targets", "cost", "ac", "summons", "drain", "extra"]);
  expect(blanksAt(["content", "spells", "ward", "description"], { spells: { ward: { cost: 2, effects: [{ do: "armor", when: "hurt", ac: 5 }] } } })).toEqual(["dice", "cost", "ac"]);
  expect(blanksAt(["words", "ui", "update", "steps"])).toEqual(["hero"]);
  expect(blanksAt(["content", "rooms", "any", "name"])).toEqual([]);
});

it("a condition's description says how long it lasts and what it hurts with, from its row", () => {
  const data = { conditions: { asleep: { skipsTurn: true, ends: ["damage", "save", { turns: 3 }] }, poisoned: { ends: ["save"] }, burning: { hurts: { dice: "1d4" }, ends: ["damage"] } } };
  expect(blankValuesAt(["content", "conditions", "asleep", "description"], data)).toEqual({ turns: 3 });
  // A save ends it: the engine's limit.
  expect(blankValuesAt(["content", "conditions", "poisoned", "description"], data)).toEqual({ turns: 10 });
  expect(blanksAt(["content", "conditions", "burning", "description"], data)).toEqual(["dice"]);
  const texts = textsFrom({ content: { conditions: { asleep: { description: "Wakes after {turns} turns." } } } }, data) as { content: { conditions: { asleep: { description: string } } } };
  expect(texts.content.conditions.asleep.description).toBe("Wakes after 3 turns.");
});
