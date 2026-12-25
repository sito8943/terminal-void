import { describe, expect, it } from "vitest";
import { blanksAt, gameFrom, lookFrom, wrongBlanks } from ".";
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
});

describe("the texts", () => {
  const texts = textsFrom({
    content: {
      spells: { fire: { name: "Fire", description: "{dice} damage, {what}" } },
      features: { lamp: { detail: "{percent}%: {mana ? MP : XP}", loot: { gold: "{gold} of {total}" } } },
      skills: { toll: { name: "Toll", description: "", used: "{enemy} calls {enemies}" } },
    },
    story: { "boss.appears": "The {enemy}!" },
    words: { ui: { update: { steps: ["Saving {hero}", "Done"] } } },
  }) as never as { [K: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

  it("fills the blanks, and leaves the unknown ones to be seen", () => {
    expect(texts.content.spells.fire.description("3d6")).toBe("3d6 damage, {what}");
    expect(texts.content.features.lamp.loot.gold(3, 9)).toBe("3 of 9");
    expect(texts.content.skills.toll.used({ enemy: "Sexton", enemies: "two" })).toBe("Sexton calls two");
    expect(texts.story["boss.appears"]({ enemy: "Wight" })).toBe("The Wight!");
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

it("joins each picture with what the look says about it", () => {
  const look = lookFrom({ id: "x", pictures: { enemies: { crab: { height: 0.5 }, ghost: {} } } }, {}, { areas: { bay: "/bay.svg" }, enemies: { crab: "/crab.svg", eel: "/eel.svg" }, races: {}, classes: {}, items: { club: "/club.svg" }, spells: { spark: "/spark.svg" } });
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
  });
});

it("never throws, whatever the files hold", () => {
  for (const value of [undefined, null, 7, "x", [], [null], { spells: null }, { content: { spells: [1], features: { a: null } }, story: 3, words: { ui: { update: { steps: [1, null] } } } }]) {
    expect(() => gameFrom({ game: value, items: value })).not.toThrow();
    expect(() => lookFrom(value, { en: value }, { areas: {}, enemies: {}, races: {}, classes: {}, items: {} })).not.toThrow();
    expect(() => wrongBlanks(value)).not.toThrow();
  }
});

it("says which blanks a place has", () => {
  expect(blanksAt(["story", "boss.appears"])).toEqual(["enemy"]);
  expect(blanksAt(["content", "spells", "any", "description"])).toEqual(["dice"]);
  expect(blanksAt(["words", "ui", "update", "steps"])).toEqual(["hero"]);
  expect(blanksAt(["content", "rooms", "any", "name"])).toEqual([]);
});
