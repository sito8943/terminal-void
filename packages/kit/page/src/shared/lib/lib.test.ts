// The parts of the page that need no browser.
import { expect, it } from "vitest";
import { textRows } from "@terminal-void/project";
import { placeOf } from "@/lang/labels";
import { campList, optionValue, partsOf } from "./menus";
import { withEdit } from "./project";
import { fromField, matches, nameRowAt, problemsOfText, textEdit, toField } from "./texts";
import type { Path, Project, TextRow } from "./types";

const found = (words: string) => rows.filter((row) => matches(row, words)).map(({ path }) => path.at(-1));

const texts = {
  en: { content: { enemies: { bat: "Bat" }, rooms: { hall: { name: "Hall", description: "Cold." } } }, story: { "camp.made": "Fire." }, words: { lines: ["a", "b"] } },
  es: { content: { enemies: { bat: "Murciélago" }, rooms: { hall: { name: "Sala" } } }, story: {}, words: { lines: ["c"] } },
};
const rows: TextRow[] = textRows(texts, [["content", "enemies", "rat"], ["content", "enemies", "bat"]], (path: Path) => (path[0] === "story" ? ["hero"] : []));

it("lists every text once, with what each language says", () => {
  expect(rows.map(({ path }) => path.join("/"))).toEqual(["content/enemies/bat", "content/enemies/rat", "content/rooms/hall/name", "content/rooms/hall/description", "story/camp.made", "words/lines"]);
  expect(rows[1].values).toEqual({ en: null, es: null });
  expect(rows[3].values).toEqual({ en: "Cold.", es: null });
  expect(rows[4].blanks).toEqual(["hero"]);
  expect(rows[5].values.en).toEqual(["a", "b"]);
});

it("names places, also ones it doesn't know", () => {
  expect(placeOf(["content", "rooms", "hall", "name"])).toEqual({ group: "rooms", id: "hall", label: "Name" });
  expect(placeOf(["content", "pets", "cat", "sound"])).toEqual({ group: "pets", id: "cat", label: "sound" });
  expect(placeOf(["story", "camp.made"]).label).toBe("Making camp");
});

it("finds texts by their words, place or label", () => {
  expect(found(" MURCI")).toEqual(["bat"]);
  expect(found("making camp")).toEqual(["camp.made"]);
  expect(found("hall")).toEqual(["name", "description"]);
});

it("marks every empty text of something nobody wrote about", () => {
  const problems = [{ level: "error" as const, where: "texts.es.content.rooms.hall", message: "Add { name, description }" }];
  const [name, description] = rows.slice(2, 4) as [TextRow, TextRow];
  expect(problemsOfText(problems, "es", description, "Missing")).toEqual([{ ...problems[0], message: "Missing" }]);
  expect(problemsOfText(problems, "es", name, "Missing")).toEqual([]);
  expect(problemsOfText(problems, "en", name, "Missing")).toEqual([]);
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

it("shows a saved change before the files are read again", () => {
  const menus = { options: { save: "icon" }, campOnly: null, hiddenOptions: null, layout: null, autoSave: null, blackScreens: null, shadeMenuOnly: null, colors: {}, icons: {}, keepText: [], campOptions: [], hideableOptions: [] };
  const project: Project = { name: "x", tables: [], settings: [], rules: [], problems: [], editing: { langs: ["en", "es"], mainLang: "en", lang: "en", texts: rows, menus, data: {}, places: null, screenPlaces: null, credits: null, pictures: {}, songs: {} } };
  const after = (file: string, path: Path, value: unknown) => withEdit(project, { file, path, value }).editing;
  expect(after("texts/es.json", ["content", "enemies", "rat"], "Rata").texts[1]?.values).toEqual({ en: null, es: "Rata" });
  expect(after("look.json", ["options", "save"], null).menus?.options).toEqual({});
  expect(after("look.json", ["options", "log"], "both").menus?.options).toEqual({ save: "icon", log: "both" });
  expect(after("look.json", ["campOnly"], ["log"]).menus?.campOnly).toEqual(["log"]);
  expect(after("look.json", ["hiddenOptions"], ["log"]).menus?.hiddenOptions).toEqual(["log"]);
  expect(after("look.json", ["blackScreens"], ["shop"]).menus?.blackScreens).toEqual(["shop"]);
  expect(after("look.json", ["shadeMenuOnly"], ["title"]).menus?.shadeMenuOnly).toEqual(["title"]);
  expect(after("look.json", ["layout"], { button: {} }).menus?.layout).toEqual({ button: {} });
  expect(after("look.json", ["layout", "corner"], { radius: 4 }).menus?.layout).toEqual({ corner: { radius: 4 } });
  expect(after("texts/fr.json", ["a"], "b")).toEqual(project.editing);
  // A new room, and one that is taken out.
  expect(after("texts/en.json", ["content", "rooms", "cave", "name"], "Cave").texts.at(-1)).toEqual({ path: ["content", "rooms", "cave", "name"], blanks: [], values: { en: "Cave", es: null } });
  expect(after("texts/en.json", ["content", "rooms", "hall"], null).texts[2]?.values).toEqual({ en: null, es: "Sala" });
  expect(after("texts/en.json", ["content", "rooms", "hall"], { name: "Big hall" }).texts[2]?.values).toEqual({ en: "Big hall", es: "Sala" });
});

it("writes a description under an enemy that has only a name, keeping the name", () => {
  const named: TextRow[] = [{ path: ["content", "enemies", "rat"], blanks: [], values: { en: "Rat" } }];
  expect(textEdit(named, "en", ["content", "enemies", "rat", "description"], "Small.", null)).toEqual({ file: "texts/en.json", path: ["content", "enemies", "rat"], value: { name: "Rat", description: "Small." }, was: "Rat" });
  expect(textEdit([], "en", ["content", "enemies", "rat", "description"], "Small.", null)).toEqual({ file: "texts/en.json", path: ["content", "enemies", "rat", "description"], value: "Small.", was: null });
  expect(nameRowAt(named, ["content", "enemies", "rat"]).values).toEqual({ en: "Rat" });
  expect(nameRowAt([], ["content", "enemies", "rat"]).path).toEqual(["content", "enemies", "rat", "name"]);
});

it("shows the name of a new enemy after its description is written, before the files are read again", () => {
  const named: TextRow[] = [{ path: ["content", "enemies", "rat"], blanks: [], values: { en: "Rat" } }];
  const project: Project = { name: "x", tables: [], settings: [], rules: [], problems: [], editing: { langs: ["en"], mainLang: "en", lang: "en", texts: named, menus: null, data: {}, places: null, screenPlaces: null, credits: null, pictures: {}, songs: {} } };
  const shown = withEdit(project, textEdit(named, "en", ["content", "enemies", "rat", "description"], "Small.", null)).editing.texts;
  const place = ["content", "enemies", "rat"];
  expect(nameRowAt(shown, place).values).toEqual({ en: "Rat" });
  // So writing the name again writes only the name, not over the description.
  expect(textEdit(shown, "en", nameRowAt(shown, place).path, "Big rat", "Rat").path).toEqual([...place, "name"]);
  // Another language that still says only a name keeps it.
  const both: TextRow[] = [{ path: place, blanks: [], values: { en: "Rat", es: "Rata" } }];
  const mixed = withEdit({ ...project, editing: { ...project.editing, langs: ["en", "es"], texts: both } }, textEdit(both, "en", [...place, "description"], "Small.", null)).editing.texts;
  expect(mixed.find((row) => row.path.length === 3)?.values).toEqual({ en: null, es: "Rata" });
});
