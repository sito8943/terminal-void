import { describe, expect, it } from "vitest";
import { game, look } from "../test/helpers";
import { checkLook } from "./check";
import { checkFiles } from "./files";

const check = (changes: Record<string, unknown>, data: Record<string, unknown> = {}) => checkLook(game(data), look(changes));

describe("checkLook", () => {
  it("finds nothing in a valid look", () => {
    expect(check({})).toEqual([]);
  });

  it.each<[string, Record<string, unknown>, string]>([
    ["a missing name", { "texts.en.content.enemies.rat": undefined }, "texts.en.content.enemies.rat"],
    ["a missing description", { "texts.en.content.rooms.gate.description": undefined }, "texts.en.content.rooms.gate.description"],
    ["a text where a line goes", { "texts.en.content.spells.spark.description": "x" }, "texts.en.content.spells.spark.description"],
    ["missing words of a reward", { "texts.en.content.features.well.xp": undefined }, "texts.en.content.features.well.xp"],
    ["a summoner without its line", { "texts.en.content.summons.queen": undefined }, "texts.en.content.summons.queen"],
    ["a part of a language", { "texts.en.story": undefined }, "texts.en.story"],
    ["a second language that isn't whole", { "texts.es": { content: {}, story: {}, words: {} } }, "texts.es.content.enemies.rat"],
    ["a default language without texts", { defaultLang: "es" }, "look.defaultLang"],
    ["an id with capitals", { id: "Tiny Game" }, "look.id"],
    ["a color that isn't hex", { "colors.fg": "white" }, "look.colors.fg"],
    ["a missing color", { "colors.dice": undefined }, "look.colors.dice"],
  ])("error: %s", (_, changes, where) => {
    expect(check(changes)).toContainEqual({ level: "error", where, message: expect.any(String) });
  });

  it.each<[string, Record<string, unknown>, string]>([
    ["an enemy without a picture", { "pictures.enemies.rat": undefined }, "pictures.enemies.rat"],
    ["an area without a picture", { "pictures.areas.cellar": undefined }, "pictures.areas.cellar"],
    ["a damage spell without an element", { "spellElements.spark": undefined }, "spellElements.spark"],
    ["a text for nothing", { "texts.en.content.enemies.bat": "Bat" }, "texts.en.content.enemies.bat"],
    ["a picture for nothing", { "pictures.enemies.bat": { src: "b.svg" } }, "pictures.enemies.bat"],
    ["a color hard to read", { "colors.dim": "#222" }, "look.colors.dim"],
  ])("warning: %s", (_, changes, where) => {
    expect(check(changes)).toEqual([{ level: "warning", where, message: expect.any(String) }]);
  });

  it("asks for the names of the races, when there are any", () => {
    const data = { races: { elf: { id: "elf" } }, defaultRace: "elf" };
    expect(check({}, data).map((p) => p.where)).toEqual(["texts.en.content.races.elf"]);
    expect(check({ "texts.en.content.races": { elf: "Elf" } }, data)).toEqual([]);
  });

  it("never throws", () => {
    for (const value of [undefined, null, 7, "x", []]) {
      for (const key of Object.keys(look())) expect(() => check({ [key]: value })).not.toThrow();
    }
    expect(() => checkLook(game(), null as never)).not.toThrow();
  });
});

describe("checkFiles", () => {
  it("asks for the files the page names", () => {
    expect(checkFiles(look(), () => true)).toEqual([]);
    const withFont = look({ font: { family: "Mono", file: "fonts/mono.woff2" } });
    expect(checkFiles(withFont, (file) => file === "icon.svg").map((p) => p.where)).toEqual(["look.font.file"]);
    expect(checkFiles(look(), () => false).map((p) => p.where)).toEqual(["look.icons.page.src", "look.icons.app[0].src"]);
  });
});
