import { describe, expect, it } from "vitest";
import { changedData } from "./data";
import { giverOf, setLabel, setObjectives, setQuests, talkedIn, questSwitch, setQuestSwitch, questFor, questLevel, setQuestFor, setQuestLevel } from "./quests";
import { addThing, blockersOf, removeThing } from "./things";
import type { Edit, GameTables, TextRow } from "./types";

const data: GameTables = {
  rooms: { gate: {} },
  enemies: { rat: { hp: 4 } },
  items: { relic: { type: "weapon" } },
  npcs: { ada: { room: "gate", quests: ["rats", "word"] }, bo: { room: "gate" } },
  quests: {
    rats: { objectives: [{ defeat: "rat", count: 3 }, { talk: "bo" }], rewards: [{ do: "loot", item: "relic" }] },
    word: { objectives: [{ go: "gate" }], after: ["rats"] },
  },
};
const texts: TextRow[] = [
  { path: ["content", "quests", "rats", "name"], blanks: [], values: { en: "Rats" } },
  { path: ["content", "quests", "rats", "talk", "bo"], blanks: [], values: { en: "Hi" } },
  { path: ["content", "quests", "rats", "objectives"], blanks: [], values: { en: ["", "Tell Bo"] } },
];
const langs = ["en"];
const after = (edits: readonly Edit[]) => edits.reduce(changedData, data) as Record<string, Record<string, unknown>>;
const written = (edits: readonly Edit[]) => edits.filter(({ file }) => file.startsWith("texts")).map(({ path, value }) => [path.join("."), value]);

describe("quests", () => {
  it("a new one has somewhere to go, a name and no giver", () => {
    const edits = addThing(data, texts, { table: "quests", id: "walk", names: { en: "Walk" }, like: undefined });
    expect(after(edits).quests?.walk).toEqual({ objectives: [{ go: "gate" }] });
    expect(written(edits)).toEqual([["content.quests.walk", { name: "Walk" }]]);
    expect(giverOf(data, "walk")).toBeUndefined();
  });

  it("the first one of a game makes its table", () => {
    const edits = addThing({ rooms: { gate: {} } }, [], { table: "quests", id: "walk", names: {}, like: undefined });
    expect(edits.reduce(changedData, { rooms: { gate: {} } } as GameTables).quests).toEqual({ walk: { objectives: [{ go: "gate" }] } });
  });

  it("a person with none left has no list", () => {
    expect(after(setQuests(data, "ada", [])).npcs?.ada).toEqual({ room: "gate" });
  });

  it("labels stay with their objective when it moves or goes", () => {
    const [first, second] = [{ talk: "bo" }, { defeat: "rat", count: 3 }];
    const swapped = setObjectives(data, texts, langs, "rats", [first, second], [1, 0]);
    expect(written(swapped)).toEqual([["content.quests.rats.objectives", ["Tell Bo"]]]);
    expect(written(setObjectives(data, texts, langs, "rats", [second], [0]))).toEqual([["content.quests.rats.objectives", null]]);
  });

  it("writes a label in its place, and takes the list out with the last one", () => {
    expect(written(setLabel(data, texts, "en", "rats", 0, "Rats!"))).toEqual([["content.quests.rats.objectives", ["Rats!", "Tell Bo"]]]);
    expect(written(setLabel(data, texts, "en", "rats", 1, ""))).toEqual([["content.quests.rats.objectives", null]]);
  });

  it("is for the classes, races and level it says, and writes nothing for anyone", () => {
    const edits = [...setQuestFor(data, "word", "classes", ["mage"]), ...setQuestFor(data, "word", "races", ["elf", "human"]), ...setQuestLevel(data, "word", 3)];
    expect(after(edits).quests?.word).toMatchObject({ classes: ["mage"], races: ["elf", "human"], minLevel: 3 });
    const next = after(edits) as GameTables;
    expect([questFor(next, "word", "classes"), questLevel(next, "word")]).toEqual([["mage"], 3]);
    const cleared = [...setQuestFor(next, "word", "classes", []), ...setQuestFor(next, "word", "races", []), ...setQuestLevel(next, "word", null)];
    expect(cleared.reduce(changedData, next).quests).toEqual(data.quests);
    expect(cleared.map(({ value }) => value)).toEqual([null, null, null]);
    expect(setQuestLevel(next, "word", 1)[0]?.value).toBeNull();
  });

  it("keeps a class or race that a quest is only for", () => {
    const only = { ...data, classes: { mage: {}, rogue: {} }, races: { elf: {} }, quests: { word: { classes: ["mage"], races: ["elf"] } } };
    expect(blockersOf(only, "classes", "mage")).toContainEqual({ why: "quests", ids: ["word"] });
    expect(blockersOf(only, "races", "elf")).toContainEqual({ why: "quests", ids: ["word"] });
    expect(blockersOf(only, "classes", "rogue")).toEqual([]);
  });

  it("deleted, it leaves its giver and the quests that waited for it", () => {
    const next = after(removeThing(data, texts, langs, "quests", "rats"));
    expect(next.npcs?.ada).toEqual({ room: "gate", quests: ["word"] });
    expect(next.quests).toEqual({ word: { objectives: [{ go: "gate" }] } });
  });

  it("what an objective or a reward names can't go", () => {
    expect(blockersOf(data, "enemies", "rat")).toEqual([{ why: "quests", ids: ["rats"] }]);
    expect(blockersOf(data, "npcs", "bo")).toEqual([{ why: "quests", ids: ["rats"] }]);
    expect(blockersOf(data, "items", "relic")).toEqual([{ why: "quests", ids: ["rats"] }]);
    expect(blockersOf(data, "npcs", "ada")).toEqual([]);
  });

  it("asks to talk to each person once", () => {
    expect(talkedIn(data, "rats")).toEqual(["bo"]);
  });

  it("writes a quest's switch only when it isn't the usual one", () => {
    expect(setQuestSwitch(data, "rats", "declinable", false)).toMatchObject([{ path: ["rats", "declinable"], value: false }]);
    expect(setQuestSwitch(data, "rats", "declinable", true)).toMatchObject([{ value: null }]);
    expect(setQuestSwitch(data, "rats", "deliver", true)).toMatchObject([{ value: true }]);
    expect(questSwitch({}, "declinable")).toBe(true);
    expect(questSwitch({}, "inOrder")).toBe(false);
  });
});
