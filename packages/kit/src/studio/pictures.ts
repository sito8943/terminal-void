// The pictures of a game, as the studio changes them: pictures/<kind>/<id>.<type>.
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { EditError } from "@terminal-void/project";
import { PICTURE_KINDS, PICTURE_TYPES } from "./constants";

/** Letters, digits, "_" and "-": an id, never a way out of its folder. */
const ID = /^[\w-]+$/;

const isPicture = (file: string) => Object.hasOwn(PICTURE_TYPES, extname(file).toLowerCase());
const stemOf = (file: string) => file.slice(0, file.length - extname(file).length);

/** Puts `bytes` as the picture of `id`, in place of the one it had, also of another type. `null` takes it away. Throws an EditError if one of them is not right. */
export async function setPicture(dir: string, kind: string, id: string, type: string, bytes: Buffer | null) {
  if (!(PICTURE_KINDS as readonly string[]).includes(kind)) throw new EditError(400, `A game has no pictures of ${kind}`);
  if (!ID.test(id)) throw new EditError(400, `${id} is not an id`);
  const file = `${id}${type.toLowerCase()}`;
  if (bytes && !isPicture(file)) throw new EditError(415, `${type || "A file without a type"} is not a picture: use ${Object.keys(PICTURE_TYPES).join(", ")}`);
  const folder = join(dir, "pictures", kind);
  const had = (await readdir(folder).catch(() => [])).filter((one) => isPicture(one) && stemOf(one) === id);
  if (bytes) {
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, file), bytes);
  }
  await Promise.all(had.filter((one) => !bytes || one !== file).map((one) => rm(join(folder, one))));
}
