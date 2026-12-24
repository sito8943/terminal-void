// A game's folder on disk, through tauri-plugin-sito-workspace.
import { createFile, listWorkspaceFiles, readTextFile, writeTextFile, type WorkspaceError, type WorkspaceErrorCode } from "@sito/plugin-workspace";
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
