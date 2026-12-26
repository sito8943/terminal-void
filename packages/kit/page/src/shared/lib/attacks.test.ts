import { describe, expect, it } from "vitest";
import { nameAttack } from "./attacks";
import type { GameTables, TextRow } from "./types";

const data: GameTables = {
  enemies: { wolf: { attack: { name: "bite" } }, rat: { attack: { name: "bite" } }, goblin: { attack: { name: "scimitar", or: [{ name: "shortbow" }] } }, slime: { attack: {} } },
};
const text = (id: string, en: string, es: string | null = null): TextRow => ({ path: ["content", "attacks", id], blanks: [], values: { en, es } });
const texts = [text("bite", "Bite", "Mordisco"), text("scimitar", "Scimitar"), text("shortbow", "Shortbow")];
const langs = ["en", "es"];
const name = (current: string | undefined, written: string, lang = "en") => nameAttack(data, texts, langs, lang, current, written);

describe("nameAttack", () => {
  it("lends the id of an attack already called that, in any case", () => {
    expect(name(undefined, " bite ")).toEqual({ name: "bite", edits: [] });
    expect(name(undefined, "mordisco", "es")).toEqual({ name: "bite", edits: [] });
  });

  it("makes a new name, with its text in this language", () => {
    expect(name(undefined, "Claw")).toEqual({ name: "claw", edits: [{ file: "texts/en.json", path: ["content", "attacks", "claw"], value: "Claw", was: null }] });
  });

  it("renames in place a name only this attack has, and keeps shared ones", () => {
    expect(name("shortbow", "Longbow")).toEqual({ name: "shortbow", edits: [{ file: "texts/en.json", path: ["content", "attacks", "shortbow"], value: "Longbow", was: "Shortbow" }] });
    expect(name("bite", "Fangs").edits).toEqual([{ file: "texts/en.json", path: ["content", "attacks", "fangs"], value: "Fangs", was: null }]);
  });

  it("with a hit line, its name is its `name`: found, and renamed there", () => {
    const withLine: TextRow[] = [{ path: ["content", "attacks", "rend", "name"], blanks: [], values: { en: "Rend" } }, { path: ["content", "attacks", "rend", "used"], blanks: [], values: { en: "{enemy} rends {target}." } }];
    const troll: GameTables = { enemies: { troll: { attack: { name: "rend" } } } };
    expect(nameAttack(troll, withLine, ["en"], "en", undefined, "rend").name).toBe("rend");
    expect(nameAttack(troll, withLine, ["en"], "en", "rend", "Tear").edits).toEqual([{ file: "texts/en.json", path: ["content", "attacks", "rend", "name"], value: "Tear", was: "Rend" }]);
  });

  it("emptied, it has no name, and a name nobody else has goes from every language", () => {
    expect(name("scimitar", "")).toEqual({ name: null, edits: [{ file: "texts/en.json", path: ["content", "attacks", "scimitar"], value: null, was: "Scimitar", next: "shortbow" }] });
    expect(name("bite", " ")).toEqual({ name: null, edits: [] });
    expect(name("scimitar", "Bite").name).toBe("bite");
  });
});
