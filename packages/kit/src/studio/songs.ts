// The songs of a game, as the studio writes them: songs/<id>.<type>.
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { EditError, SONG_TYPES, SONGS_FOLDER } from "@terminal-void/project";

/** Letters, digits, "_" and "-": an id, never a way out of its folder. */
const ID = /^[\w-]+$/;

const stemOf = (file: string) => file.slice(0, file.length - extname(file).length);

/** Puts `bytes` as the song `id`, in place of the one it had, also of another type. Throws an EditError if one of them is not right. */
export async function setSong(dir: string, id: string, type: string, bytes: Buffer) {
  if (!ID.test(id)) throw new EditError(400, `${id} is not an id`);
  const file = `${id}${type.toLowerCase()}`;
  if (!SONG_TYPES.includes(extname(file))) throw new EditError(415, `${type || "A file without a type"} is not a song: use ${SONG_TYPES.join(", ")}`);
  const folder = join(dir, SONGS_FOLDER);
  const had = (await readdir(folder).catch(() => [])).filter((one) => SONG_TYPES.includes(extname(one).toLowerCase()) && stemOf(one) === id);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, file), bytes);
  await Promise.all(had.filter((one) => one !== file).map((one) => rm(join(folder, one))));
}
