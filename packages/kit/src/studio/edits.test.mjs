import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { applyEdit } from "./edits.mjs";

let dir;
const read = (file) => readFileSync(join(dir, file), "utf8");
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "studio-"));
  mkdirSync(join(dir, "texts"));
  mkdirSync(join(dir, "data"));
  writeFileSync(join(dir, "texts/en.json"), '{ "story": { "camp.made": "A fire." } }\n');
  writeFileSync(join(dir, "look.json"), '{ "id": "x", "autoSave": true }\n');
  writeFileSync(join(dir, "data/items.json"), "{}\n");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const status = (edit) => {
  try {
    applyEdit(dir, edit);
    return 200;
  } catch (error) {
    return error.status;
  }
};

it("writes a text, and takes it back", () => {
  const change = { file: "texts/en.json", path: ["story", "camp.made"], value: "A big fire.", was: "A fire." };
  applyEdit(dir, change);
  expect(read("texts/en.json")).toBe('{ "story": { "camp.made": "A big fire." } }\n');
  applyEdit(dir, { ...change, value: change.was, was: change.value });
  expect(read("texts/en.json")).toBe('{ "story": { "camp.made": "A fire." } }\n');
});

it("adds and removes a menu choice", () => {
  applyEdit(dir, { file: "look.json", path: ["options", "save"], value: "icon", was: null });
  applyEdit(dir, { file: "look.json", path: ["autoSave"], value: null, was: true });
  expect(JSON.parse(read("look.json"))).toEqual({ id: "x", options: { save: "icon" } });
});

it("loses nothing written elsewhere meanwhile", () => {
  try {
    applyEdit(dir, { file: "texts/en.json", path: ["story", "camp.made"], value: "Mine", was: "Old" });
    expect.unreachable();
  } catch (error) {
    expect(error).toMatchObject({ status: 409, more: { now: "A fire." } });
  }
  expect(read("texts/en.json")).toContain("A fire.");
});

it("changes only texts and menu choices of the game", () => {
  for (const file of ["data/items.json", "../look.json", "texts/../data/items.json", "package.json"]) expect(status({ file, path: ["a", "b"], value: "x" })).toBe(400);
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
