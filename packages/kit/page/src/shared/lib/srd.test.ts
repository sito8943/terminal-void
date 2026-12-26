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
  expect(importEdits(project([ATTRIBUTION]), importOf(PACK, haveOf(game), [{ table: "damageTypes", id: "fire" }])).map(({ path }) => path.join("."))).toEqual(["fire", "content.damageTypes.fire"]);
});
