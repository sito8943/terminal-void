// Reads the files of a game. Plain JSON and pictures: nothing in a game's folder is code.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";

export const LOOK_FILE = "look.json";
export const DATA_FOLDER = "data";
export const TEXTS_FOLDER = "texts";
export const PICTURES_FOLDER = "pictures";
/** Each has one picture per id, named like it: pictures/enemies/goblin.webp. */
const PICTURE_KINDS = ["areas", "enemies", "races", "classes", "items"];
const PICTURE_TYPES = [".webp", ".png", ".svg", ".jpg", ".jpeg", ".gif", ".avif"];

const list = (folder) => (existsSync(folder) ? readdirSync(folder).sort() : []);

/** `file`: from the game's folder, so the message says which one to open. */
function readJson(dir, file) {
  try {
    return JSON.parse(readFileSync(join(dir, file), "utf8"));
  } catch (error) {
    throw new Error(`${file} can't be read: ${error.message}`);
  }
}

const jsonFiles = (dir, folder) => list(join(dir, folder)).filter((file) => extname(file) === ".json");

const readFolder = (dir, folder) => Object.fromEntries(jsonFiles(dir, folder).map((file) => [file.slice(0, -".json".length), readJson(dir, `${folder}/${file}`)]));

/** By name, what each file of data/ holds. */
export const readData = (dir) => readFolder(dir, DATA_FOLDER);
/** By language. */
export const readTexts = (dir) => readFolder(dir, TEXTS_FOLDER);
export const dataNames = (dir) => jsonFiles(dir, DATA_FOLDER).map((file) => file.slice(0, -".json".length));
export const readTable = (dir, name) => readJson(dir, `${DATA_FOLDER}/${name}.json`);
/** The languages with a file. */
export const textLangs = (dir) => jsonFiles(dir, TEXTS_FOLDER).map((file) => file.slice(0, -".json".length));
export const readText = (dir, lang) => readJson(dir, `${TEXTS_FOLDER}/${lang}.json`);
export const readLook = (dir) => readJson(dir, LOOK_FILE);

/** By kind and id, where each picture is. */
export const findPictures = (dir) =>
  Object.fromEntries(
    PICTURE_KINDS.map((kind) => {
      const folder = join(dir, PICTURES_FOLDER, kind);
      const pictures = list(folder).filter((file) => PICTURE_TYPES.includes(extname(file).toLowerCase()));
      return [kind, Object.fromEntries(pictures.map((file) => [file.slice(0, -extname(file).length), join(folder, file)]))];
    }),
  );

/** The files that aren't JSON, with what is wrong in each one. */
export function brokenFiles(dir) {
  const files = [LOOK_FILE, ...[DATA_FOLDER, TEXTS_FOLDER].flatMap((folder) => jsonFiles(dir, folder).map((file) => `${folder}/${file}`))];
  return files.flatMap((file) => {
    try {
      readJson(dir, file);
      return [];
    } catch (error) {
      return [{ file, message: error.message }];
    }
  });
}
