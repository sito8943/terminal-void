// Reads the files of a game. Plain JSON and pictures: nothing in a game's folder is code.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import type { PictureFiles } from "./types";

// The same as in @terminal-void/project, which reads a game for the studio (games.test.ts checks it). Vite's config loads this file
// with Node, which can't load that package's sources.
export const LOOK_FILE = "look.json";
export const DATA_FOLDER = "data";
export const TEXTS_FOLDER = "texts";
export const PICTURES_FOLDER = "pictures";
/** Each has one picture per id, named like it: pictures/enemies/goblin.webp. */
export const PICTURE_KINDS = ["areas", "enemies", "races", "classes", "items", "skills", "spells", "damageTypes", "enemyTypes", "conditions", "scenarios", "npcs", "screens", "icons"];
export const PICTURE_TYPES = [".webp", ".png", ".svg", ".jpg", ".jpeg", ".gif", ".avif"];
/** A song is named like its id: songs/tavern.mp3. */
export const SONGS_FOLDER = "songs";
export const SONG_TYPES = [".mp3", ".ogg"];

const list = (folder: string): string[] => (existsSync(folder) ? readdirSync(folder).toSorted() : []);

/** `file`: from the game's folder, so the message says which one to open. */
function readJson(dir: string, file: string): unknown {
  try {
    return JSON.parse(readFileSync(join(dir, file), "utf8"));
  } catch (error) {
    throw new Error(`${file} can't be read: ${(error as Error).message}`, { cause: error });
  }
}

const jsonFiles = (dir: string, folder: string) => list(join(dir, folder)).filter((file) => extname(file) === ".json");

const readFolder = (dir: string, folder: string): Record<string, unknown> => Object.fromEntries(jsonFiles(dir, folder).map((file) => [file.slice(0, -".json".length), readJson(dir, `${folder}/${file}`)]));

/** By name, what each file of data/ holds. */
export const readData = (dir: string) => readFolder(dir, DATA_FOLDER);
/** By language. */
export const readTexts = (dir: string) => readFolder(dir, TEXTS_FOLDER);
export const readLook = (dir: string) => readJson(dir, LOOK_FILE);

/** By kind and id, where each picture is. */
export const findPictures = (dir: string): PictureFiles =>
  Object.fromEntries(
    PICTURE_KINDS.map((kind) => {
      const folder = join(dir, PICTURES_FOLDER, kind);
      const pictures = list(folder).filter((file) => PICTURE_TYPES.includes(extname(file).toLowerCase()));
      return [kind, Object.fromEntries(pictures.map((file) => [file.slice(0, -extname(file).length), join(folder, file)]))];
    }),
  );

/** By id, where each song is. */
export const findSongs = (dir: string): Record<string, string> => {
  const folder = join(dir, SONGS_FOLDER);
  const songs = list(folder).filter((file) => SONG_TYPES.includes(extname(file).toLowerCase()));
  return Object.fromEntries(songs.map((file) => [file.slice(0, -extname(file).length), join(folder, file)]));
};
