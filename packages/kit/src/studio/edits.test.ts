import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { applyEdits, EditError } from "./edits";

let dir: string;
const read = (file: string) => readFileSync(join(dir, file), "utf8");
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "studio-"));
  mkdirSync(join(dir, "texts"));
  mkdirSync(join(dir, "data"));
  writeFileSync(join(dir, "texts/en.json"), '{ "story": { "camp.made": "A fire." } }\n');
  writeFileSync(join(dir, "look.json"), '{ "id": "x", "autoSave": true }\n');
  writeFileSync(join(dir, "data/items.json"), "{}\n");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const status = (edit: unknown) => {
  try {
    applyEdits(dir, [edit]);
    return 200;
  } catch (error) {
    return error instanceof EditError ? error.status : undefined;
  }
};

it("writes a text, and takes it back", () => {
  const change = { file: "texts/en.json", path: ["story", "camp.made"], value: "A big fire.", was: "A fire." };
  applyEdits(dir, [change]);
  expect(read("texts/en.json")).toBe('{ "story": { "camp.made": "A big fire." } }\n');
  applyEdits(dir, [{ ...change, value: change.was, was: change.value }]);
  expect(read("texts/en.json")).toBe('{ "story": { "camp.made": "A fire." } }\n');
});

it("adds and removes a menu choice", () => {
  applyEdits(dir, [{ file: "look.json", path: ["options", "save"], value: "icon", was: null }]);
  applyEdits(dir, [{ file: "look.json", path: ["autoSave"], value: null, was: true }]);
  expect(JSON.parse(read("look.json"))).toEqual({ id: "x", options: { save: "icon" } });
});

it("loses nothing written elsewhere meanwhile", () => {
  try {
    applyEdits(dir, [{ file: "texts/en.json", path: ["story", "camp.made"], value: "Mine", was: "Old" }]);
    expect.unreachable();
  } catch (error) {
    expect(error).toMatchObject({ status: 409, more: { now: "A fire." } });
  }
  expect(read("texts/en.json")).toContain("A fire.");
});

it("changes only what the studio edits", () => {
  for (const file of ["data/rules.json", "data/spells.json", "../look.json", "texts/../data/items.json", "package.json"]) expect(status({ file, path: ["a", "b"], value: "x" })).toBe(400);
  expect(status({ file: "data/game.json", path: ["rules"], value: 1 })).toBe(400);
  expect(status({ file: "data/items.json", path: ["rum"], value: { type: "potion", effect: { hp: "1d6" } } })).toBe(200);
  expect(status({ file: "look.json", path: ["id"], value: "y", was: "x" })).toBe(400);
  expect(status({ file: "texts/en.json", path: ["story"], value: "x", was: null })).toBe(400);
  expect(status({ file: "texts/en.json", path: ["story", "a"], value: { b: 1 } })).toBe(400);
  expect(status({ file: "texts/en.json", path: ["story", "a"] })).toBe(400);
  expect(status(null)).toBe(400);
  expect(status({ file: "texts/es.json", path: ["story", "a"], value: "x" })).toBe(404);
});

it("doesn't touch a broken file", () => {
  writeFileSync(join(dir, "texts/en.json"), "{,");
  expect(status({ file: "texts/en.json", path: ["story", "a"], value: "x" })).toBe(422);
  expect(read("texts/en.json")).toBe("{,");
});

it("puts back what was taken out in its place", () => {
  const source = '{\n  "rum": { "a": 1 },\n  "ale": 2,\n  "tea": 3\n}\n';
  writeFileSync(join(dir, "data/items.json"), source);
  const cases: [string, unknown, string?][] = [["rum", { a: 1 }, "ale"], ["ale", 2, "tea"], ["tea", 3]];
  for (const [id, was, next] of cases) {
    applyEdits(dir, [{ file: "data/items.json", path: [id], value: null, was }]);
    applyEdits(dir, [{ file: "data/items.json", path: [id], value: was, was: null, ...(next && { next }) }]);
    expect(read("data/items.json")).toBe(source);
  }
  applyEdits(dir, [{ file: "data/items.json", path: ["gin"], value: 4, was: null, next: "gone" }]);
  expect(Object.keys(JSON.parse(read("data/items.json")))).toEqual(["rum", "ale", "tea", "gin"]);
});

it("does several as one: all or none", () => {
  writeFileSync(join(dir, "data/rooms.json"), '{\n  "hall": { "exits": [] }\n}\n');
  const cave = { file: "data/rooms.json", path: ["cave"], value: { exits: ["hall"] }, was: null };
  const back = { file: "data/rooms.json", path: ["hall", "exits"], value: ["cave"], was: [] };
  const place = { file: "studio.json", path: ["map"], value: { cave: [0, 10] }, was: null };
  const wrong = { file: "texts/en.json", path: ["content", "rooms", "cave"], value: { name: "Cave" }, was: "something" };
  expect(() => applyEdits(dir, [cave, back, place, wrong])).toThrow("also changed");
  expect(read("data/rooms.json")).not.toContain("cave");
  applyEdits(dir, [cave, back, place, { ...wrong, was: null }]);
  expect(read("data/rooms.json")).toBe('{\n  "hall": { "exits": ["cave"] },\n  "cave": { "exits": ["hall"] }\n}\n');
  expect(JSON.parse(read("studio.json"))).toEqual({ map: { cave: [0, 10] } });
  expect(JSON.parse(read("texts/en.json")).content.rooms.cave).toEqual({ name: "Cave" });
  expect(() => applyEdits(dir, [])).toThrow("can't change");
});

it("a thing whose only text is taken back leaves nothing behind", () => {
  const before = '{ "content": { "items": { "axe": { "name": "Axe" } } } }\n';
  writeFileSync(join(dir, "texts/en.json"), before);
  const change = { file: "texts/en.json", path: ["content", "items", "ale", "name"], value: "Ale", was: null };
  applyEdits(dir, [change]);
  applyEdits(dir, [{ ...change, value: null, was: "Ale" }]);
  expect(read("texts/en.json")).toBe(before);
  // The table stays.
  applyEdits(dir, [{ ...change, path: ["content", "items", "axe", "name"], value: null, was: "Axe" }]);
  expect(JSON.parse(read("texts/en.json"))).toEqual({ content: { items: {} } });
});
