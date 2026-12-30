import { ATTRIBUTION, importOf, PACK } from "@terminal-void/srd";
import { expect, it } from "vitest";
import { haveOf, importEdits } from "./srd";
import type { Project } from "./types";

const project = (credits: string[] | null): Project => ({
  name: "x",
  tables: [],
  settings: [],
  rules: [],
  problems: [],
  editing: {
    langs: ["en", "es"],
    mainLang: "es",
    lang: "es",
    texts: [{ path: ["content", "attacks", "bite"], blanks: [], values: { en: "Bite", es: "Mordisco" } }],
    menus: null,
    data: { stats: { str: {}, dex: {}, con: {}, int: {}, wis: {}, cha: {} }, enemies: {} },
    places: null,
    screenPlaces: null,
    credits,
    pictures: {},
    songs: {},
  },
});

it("adds what was picked and what it needs, its English texts, and the SRD's credit once", () => {
  const game = project(["Made by me"]);
  const edits = importEdits(game, importOf(PACK, haveOf(game), [{ table: "enemies", id: "wolf" }]));
  expect(edits.map(({ file, path }) => `${file} ${path.join(".")}`)).toEqual([
    // The game's first condition: Paralyzed comes along, so what used it still finds it.
    "data/conditions.json paralyzed",
    "texts/en.json content.conditions.paralyzed",
    "data/conditions.json asleep",
    "texts/en.json content.conditions.asleep",
    "data/enemyTypes.json beast",
    "texts/en.json content.enemyTypes.beast",
    "data/damageTypes.json physical",
    "texts/en.json content.damageTypes.physical",
    "data/damageTypes.json piercing",
    "texts/en.json content.damageTypes.piercing",
    "data/skills.json pack_tactics",
    "texts/en.json content.skills.pack_tactics",
    "data/conditions.json prone",
    "texts/en.json content.conditions.prone",
    "data/enemies.json wolf",
    "texts/en.json content.enemies.wolf",
    "look.json credits",
  ]);
  expect(edits.at(-1)).toMatchObject({ value: ["Made by me", ATTRIBUTION], was: ["Made by me"] });
  expect(importEdits(project([ATTRIBUTION]), importOf(PACK, haveOf(game), [{ table: "damageTypes", id: "fire" }])).map(({ path }) => path.join("."))).toEqual(["magical", "content.damageTypes.magical", "fire", "content.damageTypes.fire"]);
});

it("a spell keeps only the classes the game has, and brings the conditions it leaves, built-in or not, when the game has a conditions table", () => {
  const game = project([ATTRIBUTION]);
  const withWizard: Project = { ...game, editing: { ...game.editing, data: { ...game.editing.data, classes: { wizard: {} }, conditions: { prone: {} } } } };
  const edits = importEdits(withWizard, importOf(PACK, haveOf(withWizard), [{ table: "spells", id: "sleep" }]));
  expect(edits.map(({ file, path }) => `${file} ${path.join(".")}`)).toEqual(["data/conditions.json asleep", "texts/en.json content.conditions.asleep", "data/conditions.json incapacitated", "texts/en.json content.conditions.incapacitated", "data/spells.json sleep", "texts/en.json content.spells.sleep"]);
  expect(edits.find(({ path }) => path.join(".") === "sleep")?.value).toMatchObject({ classes: { wizard: 1 }, effects: [{ do: "condition", condition: "incapacitated", becomes: "asleep" }] });
  expect(edits.find(({ path }) => path.join(".") === "sleep")?.value).not.toHaveProperty("classes.bard");
});

it("an empty conditions table is a game with none: an elf brings only the condition it never gets", () => {
  const game = project(null);
  const empty: Project = { ...game, editing: { ...game.editing, data: { ...game.editing.data, conditions: {} } } };
  const edits = importEdits(empty, importOf(PACK, haveOf(empty), [{ table: "races", id: "elf" }]));
  expect(edits.filter(({ file }) => file === "data/conditions.json").map(({ path }) => path.join("."))).toEqual(["asleep"]);
});

it("a class sets its starter weapon, and the game's first race becomes the one heroes have", () => {
  const game = project([ATTRIBUTION]);
  const edits = importEdits(game, importOf(PACK, haveOf(game), [{ table: "classes", id: "fighter" }, { table: "races", id: "dwarf" }], ["skills second_wind", "skills action_surge", "skills extra_attack"]));
  expect(edits.filter(({ file }) => file === "data/game.json").map(({ path, value }) => [path.join("."), value])).toEqual([
    ["starterWeapons.fighter", "greatsword"],
    ["defaultRace", "dwarf"],
  ]);
});
