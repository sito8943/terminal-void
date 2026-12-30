// What is wrong in a game's data and look. Used by `check-game`, by the studio, and by the desktop studio.
import { checkFiles, checkGame, checkLook, untranslated, type Problem } from "@terminal-void/checker";
import type { GameData } from "@terminal-void/engine";
import { gameFrom, lookFrom, wrongBlanks } from "@terminal-void/loader";
import type { GameLook } from "@terminal-void/look";
import { DATA_FOLDER } from "./files";
import type { BrokenFile, GameFiles } from "./types";

export interface Inspection {
  data: GameData | undefined;
  look: GameLook | undefined;
  problems: Problem[];
}

export interface WhichGame {
  /** The folder's name. */
  id: string;
  /** A project of its own, not a folder of the engine's `games/`. */
  external: boolean;
}

/** A value made from the files, or the problem that stops it. */
function made<T>(where: string, make: () => T): { value?: T; problem?: Problem } {
  try {
    return { value: make() };
  } catch (error) {
    return { problem: { level: "error", where, message: `It could not be loaded: ${(error as Error).message}` } };
  }
}

const isData = ({ file }: BrokenFile) => file.startsWith(`${DATA_FOLDER}/`);

/** The game's data and look (missing if their files can't be read), with their problems. */
export function inspectGame(files: GameFiles, game: WhichGame): Inspection {
  const { broken } = files;
  const data = broken.some(isData) ? {} : made("data", () => gameFrom(files.data));
  // The look needs the texts and look.json. Data that can't be read only leaves its numbers out of the texts.
  const look = broken.every(isData) ? made("look.json", () => lookFrom(files.look, files.texts, files.pictures as Parameters<typeof lookFrom>[2], files.data, files.songs)) : {};
  const problems: Problem[] = [
    ...broken.map(({ file, message }): Problem => ({ level: "error", where: file, message })),
    ...[data.problem, look.problem].filter((problem) => problem !== undefined),
  ];
  if (data.value) problems.push(...checkGame(data.value));
  if (data.value && look.value) problems.push(...checkLook(data.value, look.value));
  if (look.value) {
    // What a language needs and doesn't have is already told, one by one or for the whole thing it belongs to.
    const isTold = ({ where }: Problem) => problems.some((told) => where === told.where || where.startsWith(`${told.where}.`));
    problems.push(...untranslated(data.value, files.texts).filter((problem) => !isTold(problem)));
    for (const [lang, texts] of Object.entries(files.texts)) {
      for (const { where, blank, known } of wrongBlanks(texts, broken.some(isData) ? undefined : files.data)) {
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
  if (look.value) {
    const there = new Set(files.publicFiles);
    problems.push(...checkFiles(look.value, (file) => there.has(file.replace(/^\/+/, ""))));
  }
  return { data: data.value, look: look.value, problems };
}
