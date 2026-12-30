// The studio of one game: reads it again after each change, and can start it.
import { statSync, watch } from "node:fs";
import { join, sep } from "node:path";
import { applyEdits, readProject, readStudio, STUDIO_FILE, type GameFolder } from "@terminal-void/project";
import { readyPage } from "./page";
import { setPicture } from "./pictures";
import { setSong } from "./songs";
import { createStudioServer } from "./server";
import type { StudioTools } from "./types";
import type { Game } from "../types";

const SETTLE_MS = 200;
/** What a game is made of. */
const PARTS = ["look.json", "data", "texts", "pictures", "songs", "public", STUDIO_FILE];

/** Where the maker put the rooms and the screens. A file that can't be read only loses that, and saving says what is wrong with it. */
async function studioOf(folder: GameFolder) {
  try {
    return await readStudio(folder);
  } catch (error) {
    console.warn(`${STUDIO_FILE} could not be read: the rooms and screens go back to their default places.`, error);
    return undefined;
  }
}

export async function startStudio(game: Game, { ICONS, nodeFolder, startDevServer }: StudioTools, { port }: { port: number }) {
  let kept = null;
  let playing: ReturnType<StudioTools["startDevServer"]> | null = null;
  const folder = nodeFolder(game.dir);
  /** By address, the pictures and songs of the last reading: only these are served. */
  let pictures = new Map<string, string>();

  // When a picture changes, so does its address: the page shows the new one, not the one it keeps.
  const versioned = (file: string) => `/${file}?v=${Math.round(statSync(join(game.dir, file)).mtimeMs)}`;
  const read = async () => {
    const { project, pictures: found, songs } = await readProject(folder, { id: game.id, external: game.external, icons: ICONS, studio: await studioOf(folder), pictureUrl: versioned });
    pictures = new Map([...Object.values(found), songs].flatMap((files) => Object.values(files).map((file): [string, string] => [`/${file}`, join(game.dir, file)])));
    return project;
  };
  const server = await createStudioServer({
    port,
    page: await readyPage(),
    snapshot: () => (kept ??= read()),
    pictureAt: (address: string) => pictures.get(address),
    edit: (edits: unknown) => applyEdits(folder, edits),
    setPicture: (kind, id, type, bytes) => setPicture(game.dir, kind, id, type, bytes),
    setSong: (id, type, bytes) => setSong(game.dir, id, type, bytes),
    openGame: async () => {
      // Next to the studio, or the next free one: the usual port may be taken by another game.
      playing ??= startDevServer({ port: port + 1, strictPort: false }).catch((error) => {
        playing = null;
        throw error;
      });
      const url = (await playing).resolvedUrls?.local[0];
      if (!url) throw new Error("The game did not start");
      return url;
    },
  });

  let settle: ReturnType<typeof setTimeout> | undefined;
  const changed = () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      kept = null;
      server.changed();
    }, SETTLE_MS);
  };
  // The whole folder, so a file or a folder added later counts too; not what the tools write in it.
  const watchers = [watch(game.dir, { recursive: true }, (_event, file) => file && PARTS.includes(file.split(sep)[0] ?? "") && changed())];

  return {
    url: server.url,
    close: async () => {
      clearTimeout(settle);
      watchers.forEach((watcher) => watcher.close());
      await (await playing)?.close();
      await server.close();
    },
  };
}
