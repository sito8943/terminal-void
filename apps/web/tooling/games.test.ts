import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as project from "@terminal-void/project";
import * as files from "../game-choice/files";
import { chooseGame, listGames, projectGame, readData, type GameChoice } from "../game-choice/index";
import { inspectGame } from "./check";
import { rulesText } from "./rules";

// Tables keyed by another table's ids (starter weapons, shop…) and the numbers of the rules add nothing.
const idsOf = (id: string) =>
  Object.entries(readData(chooseGame(id).dir))
    .filter(([name]) => name !== "rules" && name !== "game")
    .flatMap(([, table]) => Object.keys(table as Record<string, unknown>));

const inspect = (game: GameChoice) => inspectGame(game);

it.each(listGames())("%s has no mistakes the checker can find", async (id) => {
  expect((await inspect(chooseGame(id))).problems).toEqual([]);
});

it("games/EFFECTS.md has the rules of now (pnpm --silent game-rules > games/EFFECTS.md)", async () => {
  expect(readFileSync(join(chooseGame("terminal-void").dir, "../EFFECTS.md"), "utf8")).toBe(await rulesText());
});

it("the rules of a game take only its ids", async () => {
  const schema = JSON.parse(await rulesText(chooseGame("drowned-bell"), "spells"));
  expect(schema.$defs.stat.enum).toEqual([...Object.keys(readData(chooseGame("drowned-bell").dir).stats as object), "main"]);
  await expect(rulesText(undefined, "items")).rejects.toThrow("skills, spells");
});

it("finds a game's files where the studio does", () => {
  for (const name of ["LOOK_FILE", "DATA_FOLDER", "TEXTS_FOLDER", "PICTURES_FOLDER", "PICTURE_KINDS", "PICTURE_TYPES"] as const) expect(files[name], name).toEqual(project[name]);
});

it("the two games share no id but the checks the rules ask for, D&D's six stats and the engine's built-in conditions", () => {
  const theirs = new Set(idsOf("terminal-void"));
  expect(idsOf("drowned-bell").filter((id) => theirs.has(id))).toEqual(["sneak", "spot", "prone", "paralyzed", "asleep", "str", "dex", "con", "int", "wis", "cha"]);
});

describe("a game with mistakes in its files", () => {
  let dir: string;
  const change = (file: string, edit: (text: string) => string) => writeFileSync(join(dir, file), edit(readFileSync(join(dir, file), "utf8")));
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "a-game-"));
    cpSync(chooseGame("drowned-bell").dir, dir, { recursive: true, filter: (file) => !file.includes("node_modules") });
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("says which blank nothing fills, and which picture is missing", async () => {
    change("texts/en.json", (text) => text.replace("The {enemy} comes", "The {enmy} comes"));
    rmSync(join(dir, "pictures/enemies/reef_crab.svg"));
    const { problems } = await inspect(projectGame(dir));
    expect(problems.map((p) => p.where)).toEqual(["pictures.enemies.reef_crab", "texts.en.story.boss.appears"]);
    expect(problems[0]?.message).toContain("pictures/enemies/reef_crab.webp");
    expect(problems[1]?.message).toContain("{enemy}");
  });

  it("names every file that isn't JSON, and still loads the look", async () => {
    change("data/items.json", (text) => text.replace("{", ""));
    change("data/rooms.json", (text) => `${text},`);
    const { data, look, problems } = await inspect(projectGame(dir));
    expect(problems.map((p) => p.where).slice(0, 2)).toEqual(["data/items.json", "data/rooms.json"]);
    expect(data).toBeUndefined();
    expect(look?.id).toBe("drowned-bell");
  });
});
