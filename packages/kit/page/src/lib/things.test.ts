import { expect, it } from "vitest";
import { changedData } from "./data";
import { withEdit } from "./project";
import { addThing, areasWith, blockersOf, joinArea, leaveArea, removeThing, sellTo, setEffect, setSummons, takenIds } from "./things";
import type { Edit, GameTables, Project, TextRow } from "./types";

const data: GameTables = {
  enemies: { rat: { hp: 4 }, king: { hp: 60, boss: true, summons: { below: 0.5, enemies: ["rat", "bat"] } }, bat: { hp: 2 } },
  weapons: { club: { damage: "1d4" }, sword: { damage: "1d8" }, relic: { damage: "2d8", legendary: true } },
  items: { tonic: { type: "potion", effect: { hp: "2d4+2" } }, rum: { type: "potion", effect: { hp: "1d6", mp: "1d4" } } },
  classes: { guard: { hitDie: 10 }, monk: { hitDie: 8 } },
  spells: { spark: { class: "monk" } },
  features: { chest: { rewards: [{ do: "loot", item: "rum" }] } },
  areas: { sewer: { levels: [1, 2], groups: [{ enemies: ["rat"], weight: 2 }, { enemies: ["rat", "bat"] }] }, tower: { groups: [{ enemies: ["bat"] }] } },
  rooms: { throne: { boss: "king" } },
  game: {
    potionItem: "tonic",
    starterWeapons: { guard: "club", monk: "club" },
    legendaryWeapons: { guard: "relic" },
    shopWeapons: { sword: { price: 40, class: "guard" } },
    shopItems: { tonic: 15 },
    starterWeaponValues: { club: 10 },
    titles: { kingslayer: "king" },
    renamedEnemies: { lich: "king" },
  },
};
const text = (path: string, en: string, es: string | null = null): TextRow => ({ path: path.split("."), blanks: [], values: { en, es } });
const texts = [
  text("content.enemies.rat", "Rat", "Rata"),
  text("content.enemies.king", "King"),
  text("content.titles.kingslayer", "Slayer"),
  text("content.summons.king", "Come!"),
  text("content.items.tonic.name", "Tonic"),
  text("content.items.tonic.description", "Restores 2d4+2 HP, not 12d4+2.", "Cura 2d4+2."),
];
const project: Project = { name: "x", tables: [], settings: [], rules: [], problems: [], editing: { langs: ["en", "es"], mainLang: "en", texts, menus: null, data, places: null, pictures: {} } };
const after = (edits: readonly Edit[]) => edits.reduce(changedData, data) as any;
/** Each edit has to say what was there, or it could not be saved or undone. */
const undone = (edits: readonly Edit[]) => edits.map((edit) => ({ ...edit, value: edit.was, was: edit.value })).reverse().reduce(withEdit, edits.reduce(withEdit, project));
const langs = ["en", "es"];

it("adds one like another, without what makes that one special", () => {
  const edits = addThing(data, texts, { table: "enemies", id: "queen", names: { en: " Queen ", es: "" }, like: "king" });
  expect(after(edits).enemies.queen).toEqual({ hp: 60 });
  expect(edits.filter(({ file }) => file.startsWith("texts"))).toEqual([{ file: "texts/en.json", path: ["content", "enemies", "queen"], value: "Queen", was: null }]);
  expect(after(addThing(data, texts, { table: "weapons", id: "relic_2", names: {}, like: "relic" })).weapons.relic_2).toEqual({ damage: "2d8" });
  expect(after(addThing(data, texts, { table: "enemies", id: "ant", names: {}, like: undefined })).enemies.ant.attack.damage).toBe("1d6");
});

it("adds what a new one needs to work", () => {
  const scout = after(addThing(data, texts, { table: "classes", id: "scout", names: {}, like: "guard" })).game;
  expect([scout.starterWeapons.scout, scout.legendaryWeapons.scout]).toEqual(["club", "relic"]);
  const words = addThing(data, texts, { table: "items", id: "ale", names: { en: "Ale", es: "" }, like: "tonic" }).filter(({ file }) => file.startsWith("texts"));
  expect(words.map(({ value }) => value)).toEqual([{ name: "Ale", description: "Restores 2d4+2 HP, not 12d4+2." }]);
  expect(takenIds(data, "enemies")).toContain("lich");
});

it("puts an enemy in an area and takes it out, and the others stay", () => {
  expect(areasWith(data, "bat")).toEqual(["sewer", "tower"]);
  expect(after(joinArea(data, "rat", "tower")).areas.tower.groups).toEqual([{ enemies: ["bat"] }, { enemies: ["rat"] }]);
  expect(after(leaveArea(data, "rat", "sewer")).areas.sewer).toEqual({ levels: [1, 2], groups: [{ enemies: ["bat"] }] });
});

it("takes an enemy out from everywhere, and puts it back", () => {
  const next = after(removeThing(data, texts, langs, "enemies", "bat"));
  expect(next.enemies).toEqual({ rat: { hp: 4 }, king: { hp: 60, boss: true, summons: { below: 0.5, enemies: ["rat"] } } });
  expect([next.areas.sewer.groups, next.areas.tower.groups]).toEqual([[{ enemies: ["rat"], weight: 2 }, { enemies: ["rat"] }], []]);
  const king = removeThing(data, texts, langs, "enemies", "king");
  expect([after(king).rooms.throne, after(king).game.titles, after(king).game.renamedEnemies]).toEqual([{}, {}, {}]);
  expect(king.filter(({ file }) => file === "texts/en.json").map(({ path }) => path[1])).toEqual(["titles", "summons", "enemies"]);
  for (const edits of [king, removeThing(data, texts, langs, "enemies", "bat"), removeThing(data, texts, langs, "items", "tonic")]) {
    expect(undone(edits).editing.data).toEqual(data);
    // Each one in its place: the shop lists them in this order.
    expect(JSON.stringify(undone(edits).editing.data)).toBe(JSON.stringify(data));
    expect(undone(edits).editing.texts).toEqual(texts);
  }
});

it("stops calling when nobody is left to call", () => {
  const edits = setSummons(data, texts, langs, "king", { below: 0.5, enemies: [] });
  expect(after(edits).enemies.king).toEqual({ hp: 60, boss: true });
  expect(edits.at(-1)).toEqual({ file: "texts/en.json", path: ["content", "summons", "king"], value: null, was: "Come!" });
});

it("says what still needs a thing", () => {
  expect(blockersOf(data, "weapons", "club")).toEqual([{ why: "starts", ids: ["guard", "monk"] }]);
  expect(blockersOf(data, "weapons", "relic")).toEqual([]);
  expect(blockersOf(data, "items", "tonic")).toEqual([{ why: "carried", ids: ["tonic"] }]);
  expect(blockersOf(data, "items", "rum")).toEqual([{ why: "found", ids: ["chest"] }]);
  expect(blockersOf(data, "classes", "monk")).toEqual([{ why: "spells", ids: ["spark"] }]);
  expect(blockersOf({ classes: { monk: {} } }, "classes", "monk")).toEqual([{ why: "last", ids: ["monk"] }]);
});

it("takes the price and the prizes with a weapon or a class", () => {
  expect(after(removeThing(data, texts, langs, "weapons", "relic")).game.legendaryWeapons).toEqual({});
  const { game } = after(removeThing(data, texts, langs, "classes", "guard"));
  expect([game.starterWeapons, game.legendaryWeapons, game.shopWeapons]).toEqual([{ monk: "club" }, {}, {}]);
});

it("sells a weapon for what it was worth", () => {
  expect(after(sellTo(data, "sword", "monk")).game.shopWeapons.sword).toEqual({ price: 40, class: "monk" });
  expect(after(sellTo(data, "club", "monk")).game.shopWeapons.club).toEqual({ price: 10, class: "monk" });
  expect(after(sellTo(data, "sword", null)).game.shopWeapons).toEqual({});
});

it("changes the dice a description says, and only those", () => {
  const edits = setEffect(data, texts, "tonic", "hp", "3d6");
  expect(after(edits).items.tonic.effect).toEqual({ hp: "3d6" });
  expect(edits.slice(1).map(({ value }) => value)).toEqual(["Restores 3d6 HP, not 12d4+2.", "Cura 3d6."]);
  expect(setEffect(data, texts, "tonic", "mp", "1d4")).toHaveLength(1);
});
