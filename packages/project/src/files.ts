// Reads the files of a game. Plain JSON and pictures: nothing in a game's folder is code.
import type { BrokenFile, GameFiles, GameFolder, PictureFiles } from "./types";

export const LOOK_FILE = "look.json";
export const DATA_FOLDER = "data";
export const TEXTS_FOLDER = "texts";
export const PICTURES_FOLDER = "pictures";
export const PUBLIC_FOLDER = "public";
/** Only for the studio: where the maker put each room on the map. The game never reads it, and it may not be there yet. */
export const STUDIO_FILE = "studio.json";
/** Each has one picture per id, named like it: pictures/enemies/goblin.webp. */
export const PICTURE_KINDS = ["areas", "enemies", "races", "classes", "items", "skills", "spells", "damageTypes", "enemyTypes"];
export const PICTURE_TYPES = [".webp", ".png", ".svg", ".jpg", ".jpeg", ".gif", ".avif"];

/** `.webp` of `a/b.webp`, `""` without one. */
export const extensionOf = (file: string) => /\.[^./]*$/.exec(file)?.[0] ?? "";
/** `b.webp` of `a/b.webp`. */
export const nameOf = (file: string) => file.slice(file.lastIndexOf("/") + 1);
const stem = (file: string) => {
  const name = nameOf(file);
  return name.slice(0, name.length - extensionOf(name).length);
};

/** The JSON files right in `folder` (not in its inner ones). */
const jsonFiles = async (folder: GameFolder, inside: string) => (await folder.files(inside)).filter((file) => file.split("/").length === 2 && extensionOf(file) === ".json");

/** `file`: from the game's folder, so the message says which one to open. */
async function readJson(folder: GameFolder, file: string): Promise<unknown> {
  try {
    const text = await folder.read(file);
    if (text === undefined) throw new Error("there is no such file");
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${file} can't be read: ${(error as Error).message}`, { cause: error });
  }
}

/** By kind and id, where each picture is. */
async function findPictures(folder: GameFolder): Promise<PictureFiles> {
  const kinds = await Promise.all(
    PICTURE_KINDS.map(async (kind) => {
      const files = (await folder.files(`${PICTURES_FOLDER}/${kind}`)).filter((file) => file.split("/").length === 3 && PICTURE_TYPES.includes(extensionOf(file).toLowerCase()));
      return [kind, Object.fromEntries(files.map((file) => [stem(file), file]))];
    }),
  );
  return Object.fromEntries(kinds);
}

/** Every file a game is made of. One that is missing or isn't JSON is in `broken`, with what is wrong in it. */
export async function readGameFiles(folder: GameFolder): Promise<GameFiles> {
  const broken: BrokenFile[] = [];
  const read = async (file: string) => {
    try {
      return { file, value: await readJson(folder, file) };
    } catch (error) {
      broken.push({ file, message: (error as Error).message });
      return undefined;
    }
  };
  const look = await read(LOOK_FILE);
  const byName = async (inside: string) => {
    // One after the other, so the broken ones are told in the order of their files.
    const found: [string, unknown][] = [];
    for (const file of await jsonFiles(folder, inside)) {
      const one = await read(file);
      if (one) found.push([stem(file), one.value]);
    }
    return Object.fromEntries(found);
  };
  const data = await byName(DATA_FOLDER);
  const texts = await byName(TEXTS_FOLDER);
  const publicFiles = (await folder.files(PUBLIC_FOLDER)).map((file) => file.slice(PUBLIC_FOLDER.length + 1));
  return { look: look?.value, data, texts, pictures: await findPictures(folder), publicFiles, broken };
}

/** Where the maker put the rooms. Throws if studio.json isn't JSON: the caller says so, and the rooms go back to their default places. */
export async function readPlaces(folder: GameFolder): Promise<unknown> {
  const text = await folder.read(STUDIO_FILE);
  // A new project has none yet: nothing went wrong.
  if (text === undefined) return undefined;
  const studio: unknown = JSON.parse(text);
  return typeof studio === "object" && studio !== null ? (studio as Record<string, unknown>).map : undefined;
}
