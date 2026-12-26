// A game's folder on disk, through tauri-plugin-sito-workspace.
import { createFile, listWorkspaceFiles, readTextFile, writeTextFile, type WorkspaceError, type WorkspaceErrorCode } from "@sito/plugin-workspace";
import { invoke } from "@tauri-apps/api/core";
import { isInside, type GameFolder } from "@terminal-void/project";

const isWorkspaceError = (error: unknown): error is WorkspaceError => typeof error === "object" && error !== null && "code" in error && "message" in error;

const hasCode = (error: unknown, ...codes: WorkspaceErrorCode[]) => isWorkspaceError(error) && codes.includes(error.code);

/** The plugin's errors are plain objects: as an `Error`, the studio can show their message. */
export const asError = (error: unknown) => (error instanceof Error ? error : new Error(isWorkspaceError(error) ? error.message : String(error), { cause: error }));

/** `root`: the game's folder, as the dialog gave it. */
export function tauriFolder(root: string): GameFolder {
  /** By file, the version read last: a file is only written if nothing changed it since. */
  const versions = new Map<string, string>();
  const at = (file: string) => {
    if (!isInside(file)) throw new Error(`${file} is not in the game's folder`);
    return `${root}/${file}`;
  };
  return {
    files: async (folder) => {
      try {
        const { files } = await listWorkspaceFiles(at(folder));
        return files.map((file) => `${folder}/${file}`);
      } catch (error) {
        if (hasCode(error, "not_found", "not_directory")) return [];
        throw asError(error);
      }
    },
    read: async (file) => {
      try {
        const document = await readTextFile(at(file));
        versions.set(file, document.version);
        return document.content;
      } catch (error) {
        if (hasCode(error, "not_found")) return undefined;
        throw asError(error);
      }
    },
    write: async (file, text) => {
      try {
        let version = versions.get(file);
        if (version === undefined) {
          // Only studio.json can be new: the edits say which files they may write.
          await createFile(at(file));
          version = (await readTextFile(at(file))).version;
        }
        versions.set(file, (await writeTextFile(at(file), text, version)).version);
      } catch (error) {
        throw asError(error);
      }
    },
  };
}

/** Nothing in it but hidden files (.git, .DS_Store): a new game can be made there. */
export async function isEmptyFolder(root: string): Promise<boolean> {
  try {
    const { files } = await listWorkspaceFiles(root);
    return files.every((file) => file.split("/")[0]?.startsWith("."));
  } catch (error) {
    throw asError(error);
  }
}

/** Not there yet, or empty: a new game can go there. */
export async function isFree(root: string): Promise<boolean> {
  try {
    const { files } = await listWorkspaceFiles(root);
    return files.every((file) => file.split("/")[0]?.startsWith("."));
  } catch (error) {
    if (hasCode(error, "not_found")) return true;
    throw asError(error);
  }
}

/** Where a new game goes in a folder picked for it: the folder itself when it is empty, else a new one in it named by the game's id. */
export const newGameRoot = async (picked: string, id: string): Promise<string> => ((await isFree(picked)) ? picked : `${picked}/${id}`);

/** Like `tauriFolder`, for a new game: writing makes the file and the folders it is in. */
export function newGameFolder(root: string): GameFolder {
  const folder = tauriFolder(root);
  return {
    ...folder,
    write: async (file, text) => {
      if (!isInside(file)) throw new Error(`${file} is not in the game's folder`);
      try {
        // The plugin's writeBinaryFile, which the npm package doesn't have yet (as for pictures).
        await invoke("plugin:sito-workspace|write_binary_file", { payload: { path: `${root}/${file}`, contents: Array.from(new TextEncoder().encode(text)) } });
      } catch (error) {
        throw asError(error);
      }
    },
  };
}
