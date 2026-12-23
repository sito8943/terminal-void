// The parts of the page that need no browser.
import { expect, it } from "vitest";
import { groupsOf, placeOf } from "./page/labels.js";
import { campList, optionValue, partsOf } from "./page/menus.js";
import { fromField, matches, toField } from "./page/texts.js";
import { textRows } from "./texts.mjs";

const texts = {
  en: { content: { enemies: { bat: "Bat" }, rooms: { hall: { name: "Hall", description: "Cold." } } }, story: { "camp.made": "Fire." }, words: { lines: ["a", "b"] } },
  es: { content: { enemies: { bat: "Murciélago" }, rooms: { hall: { name: "Sala" } } }, story: {}, words: { lines: ["c"] } },
};
const rows = textRows(texts, [["content", "enemies", "rat"], ["content", "enemies", "bat"]], (path) => (path[0] === "story" ? ["hero"] : []));

it("lists every text once, with what each language says", () => {
  expect(rows.map(({ path }) => path.join("/"))).toEqual(["content/enemies/bat", "content/enemies/rat", "content/rooms/hall/name", "content/rooms/hall/description", "story/camp.made", "words/lines"]);
  expect(rows[1].values).toEqual({ en: null, es: null });
  expect(rows[3].values).toEqual({ en: "Cold.", es: null });
  expect(rows[4].blanks).toEqual(["hero"]);
  expect(rows[5].values.en).toEqual(["a", "b"]);
});

it("names places, also ones it doesn't know", () => {
  expect(groupsOf(rows)).toEqual(["words", "story", "enemies", "rooms"]);
  expect(placeOf(["content", "rooms", "hall", "name"])).toEqual({ group: "rooms", id: "hall", label: "Name" });
  expect(placeOf(["content", "pets", "cat", "sound"])).toEqual({ group: "pets", id: "cat", label: "sound" });
  expect(placeOf(["story", "camp.made"]).label).toBe("Making camp");
});

it("finds texts by their words, place or label", () => {
  const found = (words) => rows.filter((row) => matches(row, words)).map(({ path }) => path.at(-1));
  expect(found(" MURCI")).toEqual(["bat"]);
  expect(found("making camp")).toEqual(["camp.made"]);
  expect(found("hall")).toEqual(["name", "description"]);
});

it("writes a list as lines", () => {
  expect(toField(["a", "b"])).toBe("a\nb");
  expect(fromField("a\n\nb\n", true)).toEqual(["a", "b"]);
  expect(fromField("a \n b", false)).toBe("a b");
  expect(toField(null)).toBe("");
});

it("writes an option in the shortest way", () => {
  expect(partsOf("icon")).toEqual({ show: "icon" });
  expect(optionValue({ show: "icon", wide: false })).toBe("icon");
  expect(optionValue({ show: undefined, wide: true })).toEqual({ wide: true });
  expect(optionValue({ ...partsOf("both"), wide: true })).toEqual({ show: "both", wide: true });
  expect(optionValue({ show: undefined, wide: false })).toBeNull();
});

it("keeps the camp's options in order", () => {
  expect(campList(["save"], "log", true, ["log", "save"])).toEqual(["log", "save"]);
  expect(campList(["save"], "save", false, ["log", "save"])).toBeNull();
});
