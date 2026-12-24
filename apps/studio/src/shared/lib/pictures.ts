// The pictures of a game in the desktop app: written through tauri-plugin-sito-workspace, and taken away to the trash.
import { listWorkspaceFiles, trashEntry } from "@sito/plugin-workspace";
import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { extensionOf, PICTURE_KINDS, PICTURE_TYPES, PICTURES_FOLDER } from "@terminal-void/project";
import type { Result } from "@/shared/lib";
import { asError } from "./folder";
import { WORDS } from "./words";

/** Letters, digits, "_" and "-": an id, never a way out of its folder. */
const ID = /^[\w-]+$/;
/** A big picture, still far from what a game needs. */
const MAX_BYTES = 10_000_000;

const stemOf = (name: string) => name.slice(0, name.length - extensionOf(name).length);

/** What is wrong with putting a picture of `type` there (`null`: taking it away), or nothing. */
export function pictureProblem(kind: string, id: string, type: string | null, size = 0): string | undefined {
  if (!PICTURE_KINDS.includes(kind)) return WORDS.pictures.noKind(kind);
  if (!ID.test(id)) return WORDS.pictures.notId(id);
  if (type !== null && !PICTURE_TYPES.includes(type.toLowerCase())) return WORDS.pictures.notPicture(type, PICTURE_TYPES);
  if (size > MAX_BYTES) return WORDS.pictures.tooBig;
  return undefined;
}

/** Among the names right in a kind's folder, those that are the picture of `id`, of any type. */
export const picturesOf = (names: readonly string[], id: string): string[] =>
  names.filter((name) => !name.includes("/") && PICTURE_TYPES.includes(extensionOf(name).toLowerCase()) && stemOf(name) === id);

/** `root`: the game's folder. `urlOf` gives a changed picture a new address, so the page shows the new one. */
export function tauriPictures(root: string) {
  const versions = new Map<string, number>();
  const urlOf = (file: string) => {
    const url = convertFileSrc(`${root}/${file}`);
    const version = versions.get(file);
    return version === undefined ? url : `${url}?v=${version}`;
  };
  const setPicture = async (kind: string, id: string, file: File | null): Promise<Result> => {
    const type = file ? extensionOf(file.name).toLowerCase() : "";
    const problem = pictureProblem(kind, id, file ? type : null, file?.size);
    if (problem) return { ok: false, conflict: false, error: problem };
    const folder = `${PICTURES_FOLDER}/${kind}`;
    const name = `${id}${type}`;
    try {
      const had = picturesOf(await listWorkspaceFiles(`${root}/${folder}`).then(({ files }) => files, () => []), id);
      if (file) {
        // The npm bindings of the plugin don't have it yet: the command itself.
        await invoke("plugin:sito-workspace|write_binary_file", { payload: { path: `${root}/${folder}/${name}`, contents: Array.from(new Uint8Array(await file.arrayBuffer())) } });
        versions.set(`${folder}/${name}`, Date.now());
      }
      await Promise.all(had.filter((one) => !file || one !== name).map((one) => trashEntry(`${root}/${folder}/${one}`)));
      return { ok: true };
    } catch (error) {
      return { ok: false, conflict: false, error: asError(error).message };
    }
  };
  return { urlOf, setPicture };
}
