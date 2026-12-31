import { beforeEach, expect, it } from "vitest";
import { applyEdits, EditError } from "./edits";
import { memoryFolder } from "./folder";

let folder: ReturnType<typeof memoryFolder>;
const read = (file: string) => folder.contents.get(file) ?? "";
const put = (file: string, text: string) => folder.contents.set(file, text);
beforeEach(() => {
  folder = memoryFolder({
    "texts/en.json": '{ "story": { "camp.made": "A fire." } }\n',
    "look.json": '{ "id": "x", "autoSave": true }\n',
    "data/items.json": "{}\n",
    "data/rules.json": `{ "statFor": { "hp": "con" } }\n`,
  });
});

const status = async (edit: unknown) => {
  try {
    await applyEdits(folder, [edit]);
    return 200;
  } catch (error) {
    return error instanceof EditError ? error.status : undefined;
  }
};

it("writes a text, and takes it back", async () => {
  const change = { file: "texts/en.json", path: ["story", "camp.made"], value: "A big fire.", was: "A fire." };
  await applyEdits(folder, [change]);
  expect(read("texts/en.json")).toBe('{ "story": { "camp.made": "A big fire." } }\n');
  await applyEdits(folder, [{ ...change, value: change.was, was: change.value }]);
  expect(read("texts/en.json")).toBe('{ "story": { "camp.made": "A fire." } }\n');
});

it("adds and removes a menu choice", async () => {
  await applyEdits(folder, [{ file: "look.json", path: ["options", "save"], value: "icon", was: null }]);
  await applyEdits(folder, [{ file: "look.json", path: ["autoSave"], value: null, was: true }]);
  expect(JSON.parse(read("look.json"))).toEqual({ id: "x", options: { save: "icon" } });
});

it("loses nothing written elsewhere meanwhile", async () => {
  try {
    await applyEdits(folder, [{ file: "texts/en.json", path: ["story", "camp.made"], value: "Mine", was: "Old" }]);
    expect.unreachable();
  } catch (error) {
    expect(error).toMatchObject({ status: 409, more: { now: "A fire." } });
  }
  expect(read("texts/en.json")).toContain("A fire.");
});

it("changes only what the studio edits", async () => {
  expect(await status({ file: "data/rules.json", path: ["maxLevel"], value: 30 })).toBe(400);
  expect(await status({ file: "data/rules.json", path: ["statFor", "luck"], value: "dex" })).toBe(400);
  expect(await status({ file: "data/rules.json", path: ["statFor", "hp"], value: "str", was: "con" })).toBe(200);
  for (const file of ["data/features.json", "../look.json", "texts/../data/items.json", "package.json"]) expect(await status({ file, path: ["a", "b"], value: "x" })).toBe(400);
  expect(await status({ file: "data/checks.json", path: ["pick"], value: { target: 13 } })).toBe(200);
  expect(await status({ file: "data/game.json", path: ["rules"], value: 1 })).toBe(400);
  expect(await status({ file: "data/items.json", path: ["rum"], value: { type: "potion", effect: { hp: "1d6" } } })).toBe(200);
  expect(await status({ file: "look.json", path: ["id"], value: "y", was: "x" })).toBe(400);
  expect(await status({ file: "texts/en.json", path: ["story"], value: "x", was: null })).toBe(400);
  expect(await status({ file: "texts/en.json", path: ["story", "a"], value: { b: 1 } })).toBe(400);
  expect(await status({ file: "texts/en.json", path: ["story", "a"] })).toBe(400);
  expect(await status(null)).toBe(400);
  expect(await status({ file: "texts/es.json", path: ["story", "a"], value: "x" })).toBe(404);
});

it("changes the dice of the rules, each one whole", async () => {
  put("data/rules.json", '{\n  "exploreTable": [["battle", 15], ["nothing", 20]],\n  "critRoll": 20\n}\n');
  const table = { file: "data/rules.json", path: ["exploreTable"], value: [["battle", 12], ["nothing", 20]], was: [["battle", 15], ["nothing", 20]] };
  expect(await status({ ...table, path: ["exploreTable", "0"] })).toBe(400);
  await applyEdits(folder, [table, { file: "data/rules.json", path: ["critRoll"], value: 19, was: 20 }]);
  expect(read("data/rules.json")).toBe('{\n  "exploreTable": [["battle", 12], ["nothing", 20]],\n  "critRoll": 19\n}\n');
});

it("doesn't touch a broken file", async () => {
  put("texts/en.json", "{,");
  expect(await status({ file: "texts/en.json", path: ["story", "a"], value: "x" })).toBe(422);
  expect(read("texts/en.json")).toBe("{,");
});

it("puts back what was taken out in its place", async () => {
  const source = '{\n  "rum": { "a": 1 },\n  "ale": 2,\n  "tea": 3\n}\n';
  put("data/items.json", source);
  const cases: [string, unknown, string?][] = [["rum", { a: 1 }, "ale"], ["ale", 2, "tea"], ["tea", 3]];
  for (const [id, was, next] of cases) {
    await applyEdits(folder, [{ file: "data/items.json", path: [id], value: null, was }]);
    await applyEdits(folder, [{ file: "data/items.json", path: [id], value: was, was: null, ...(next && { next }) }]);
    expect(read("data/items.json")).toBe(source);
  }
  await applyEdits(folder, [{ file: "data/items.json", path: ["gin"], value: 4, was: null, next: "gone" }]);
  expect(Object.keys(JSON.parse(read("data/items.json")))).toEqual(["rum", "ale", "tea", "gin"]);
});

it("does several as one: all or none", async () => {
  put("data/rooms.json", '{\n  "hall": { "exits": [] }\n}\n');
  const cave = { file: "data/rooms.json", path: ["cave"], value: { exits: ["hall"] }, was: null };
  const back = { file: "data/rooms.json", path: ["hall", "exits"], value: ["cave"], was: [] };
  const place = { file: "studio.json", path: ["map"], value: { cave: [0, 10] }, was: null };
  const wrong = { file: "texts/en.json", path: ["content", "rooms", "cave"], value: { name: "Cave" }, was: "something" };
  await expect(applyEdits(folder, [cave, back, place, wrong])).rejects.toThrow("also changed");
  expect(read("data/rooms.json")).not.toContain("cave");
  await applyEdits(folder, [cave, back, place, { ...wrong, was: null }]);
  expect(read("data/rooms.json")).toBe('{\n  "hall": { "exits": ["cave"] },\n  "cave": { "exits": ["hall"] }\n}\n');
  expect(JSON.parse(read("studio.json"))).toEqual({ map: { cave: [0, 10] } });
  expect(JSON.parse(read("texts/en.json")).content.rooms.cave).toEqual({ name: "Cave" });
  await expect(applyEdits(folder, [])).rejects.toThrow("can't change");
});

it("keeps where the screens are next to the rooms in studio.json, and puts them back with null", async () => {
  put("studio.json", '{ "map": { "hall": [0, 0] } }\n');
  await applyEdits(folder, [{ file: "studio.json", path: ["screens"], value: { home: [2, 0.5] }, was: null }]);
  expect(JSON.parse(read("studio.json"))).toEqual({ map: { hall: [0, 0] }, screens: { home: [2, 0.5] } });
  await applyEdits(folder, [{ file: "studio.json", path: ["screens"], value: null, was: { home: [2, 0.5] } }]);
  expect(JSON.parse(read("studio.json")).map).toEqual({ hall: [0, 0] });
  await expect(applyEdits(folder, [{ file: "studio.json", path: ["other"], value: 1, was: null }])).rejects.toThrow();
});

it("a thing whose only text is taken back leaves nothing behind", async () => {
  const before = '{ "content": { "items": { "axe": { "name": "Axe" } } } }\n';
  put("texts/en.json", before);
  const change = { file: "texts/en.json", path: ["content", "items", "ale", "name"], value: "Ale", was: null };
  await applyEdits(folder, [change]);
  await applyEdits(folder, [{ ...change, value: null, was: "Ale" }]);
  expect(read("texts/en.json")).toBe(before);
  // The table stays.
  await applyEdits(folder, [{ ...change, path: ["content", "items", "axe", "name"], value: null, was: "Axe" }]);
  expect(JSON.parse(read("texts/en.json"))).toEqual({ content: { items: {} } });
});

it("creates the damage types, enemy types and races files with their first row, but no other missing table", async () => {
  expect(await status({ file: "data/enemyTypes.json", path: ["undead"], value: {}, was: null })).toBe(200);
  expect(JSON.parse(read("data/enemyTypes.json"))).toEqual({ undead: {} });
  expect(await status({ file: "data/damageTypes.json", path: ["fire"], value: {}, was: null })).toBe(200);
  expect(await status({ file: "data/races.json", path: ["elf"], value: {}, was: null })).toBe(200);
  expect(await status({ file: "data/spells.json", path: ["spark"], value: {}, was: null })).toBe(404);
});

it("creates the quests file with its first quest, and writes a talk line under it", async () => {
  await applyEdits(folder, [
    { file: "data/quests.json", path: ["walk"], value: { objectives: [{ go: "gate" }] } },
    { file: "texts/en.json", path: ["content", "quests", "walk"], value: { name: "Walk" } },
    { file: "texts/en.json", path: ["content", "quests", "walk", "talk", "bo"], value: "Hi." },
  ]);
  expect(JSON.parse(read("data/quests.json"))).toEqual({ walk: { objectives: [{ go: "gate" }] } });
  expect(JSON.parse(read("texts/en.json")).content.quests.walk).toEqual({ name: "Walk", talk: { bo: "Hi." } });
});
