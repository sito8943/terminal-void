// What is wrong in a game's data and look. Used by `check-game` and by the studio.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Problem } from "@terminal-void/checker";
import type { GameData } from "@terminal-void/engine";
import type { GameLook } from "@terminal-void/look";
import type { ViteDevServer } from "vite";
import { brokenFiles, DATA_FOLDER, readTexts, type BrokenFile, type GameChoice } from "../game-choice/index";
import type { Checker, Inspection, Loaded, Loader } from "./types";

/** The data or the look, or the problem that stops it from loading. */
async function load<T>(vite: ViteDevServer, id: string, name: string): Promise<Loaded<T>> {
  try {
    return { value: (await vite.ssrLoadModule(id))[name] };
  } catch (error) {
    return { problem: { level: "error", where: id, message: `It could not be loaded: ${(error as Error).message}` } };
  }
}

const NOTHING: Loaded<never> = {};

/** The game's data and look (missing if their files can't be read), with their problems. */
export async function inspectGame(vite: ViteDevServer, game: GameChoice): Promise<Inspection> {
  // Loaded through Vite, as the app has them; typed as the packages say.
  const { checkFiles, checkGame, checkLook, untranslated } = (await vite.ssrLoadModule("@terminal-void/checker")) as Checker;
  const { wrongBlanks } = (await vite.ssrLoadModule("@terminal-void/loader")) as Loader;
  const broken = brokenFiles(game.dir);
  const isData = ({ file }: BrokenFile) => file.startsWith(`${DATA_FOLDER}/`);
  const data = broken.some(isData) ? NOTHING : await load<GameData>(vite, "#game", "GAME");
  const look = broken.every(isData) ? await load<GameLook>(vite, "#game/look", "LOOK") : NOTHING;
  const problems: Problem[] = [
    ...broken.map(({ file, message }): Problem => ({ level: "error", where: file, message })),
    ...[data.problem, look.problem].filter((problem) => problem !== undefined),
  ];
  if (data.value) problems.push(...checkGame(data.value));
  if (data.value && look.value) problems.push(...checkLook(data.value, look.value));
  if (look.value) {
    const all = readTexts(game.dir);
    // What a language needs and doesn't have is already told, one by one or for the whole thing it belongs to.
    const isTold = ({ where }: Problem) => problems.some((told) => where === told.where || where.startsWith(`${told.where}.`));
    problems.push(...untranslated(data.value, all).filter((problem) => !isTold(problem)));
    for (const [lang, texts] of Object.entries(all)) {
      for (const { where, blank, known } of wrongBlanks(texts)) {
        const here = known.length > 0 ? `Here you can use ${known.map((name) => `{${name}}`).join(", ")}.` : "This text has none.";
        problems.push({ level: "warning", where: `texts.${lang}.${where}`, message: `Nothing fills {${blank}}, so players would read it as it is. ${here}` });
      }
    }
  }
  // A game copied inside games/ that keeps the old id would share its saves; `GAME=` and the messages about kept games use
  // the folder. A project of its own can be in a folder with any name.
  if (!game.external && look.value && look.value.id !== game.id) {
    problems.push({ level: "error", where: "look.id", message: `It is "${look.value.id}" and the folder is "${game.id}". Use the folder's name, so games don't share their saves.` });
  }
  if (look.value) problems.push(...checkFiles(look.value, (file) => existsSync(join(game.publicDir, file))));
  return { data: data.value, look: look.value, problems };
}
