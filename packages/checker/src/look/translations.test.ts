import { expect, it } from "vitest";
import { game } from "../test/helpers";
import { untranslated } from "./translations";

const en = { content: { enemies: { rat: "Rat", bat: "Bat" }, byGender: { female: { titles: { slayer: "Slayress" } } } }, story: { "camp.made": "A camp." }, words: { ui: { steps: ["a", "b"], ok: "OK" } } };
const placesOf = (texts: unknown) => untranslated(game(), texts).map(({ where }) => where);

it("tells what one language says and another doesn't, an empty text too", () => {
  expect(placesOf({ en })).toEqual([]);
  expect(placesOf({ en, es: en })).toEqual([]);
  // Not the bat, which the game doesn't have, nor the name by gender, which Spanish may not need.
  expect(placesOf({ en, es: { content: { enemies: { rat: " " } }, words: { ui: { steps: [], ok: "Vale" } } } })).toEqual(["texts.es.content.enemies.rat", "texts.es.story.camp.made", "texts.es.words.ui.steps"]);
  expect(placesOf({ en: {}, es: { story: { "camp.made": "Un campamento." } } })).toEqual(["texts.en.story.camp.made"]);
});

it("never throws", () => {
  for (const value of [undefined, null, 7, [], { en: null, es: [3] }]) expect(() => untranslated(value, value)).not.toThrow();
});
