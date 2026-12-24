// The studio of one game: reads it again after each change, and can start it.
import { readFileSync, watch } from "node:fs";
import { basename, join, sep } from "node:path";
import { applyEdits, STUDIO_FILE } from "./edits";
import { readyPage } from "./page";
import { isRecord } from "./json";
import { createStudioServer } from "./server";
import { editingOf, pictureAddress, snapshotOf } from "./snapshot";
import type { StudioTools } from "./types";
import type { Game } from "../types";

const SETTLE_MS = 200;
/** What a game is made of. */
const PARTS = ["look.json", "data", "texts", "pictures", "public", STUDIO_FILE];

/** Where the maker put the rooms. A file that can't be read only loses that, and saving says what is wrong with it. */
function readPlaces(dir: string) {
  try {
    const studio: unknown = JSON.parse(readFileSync(join(dir, STUDIO_FILE), "utf8"));
    return isRecord(studio) ? studio.map : undefined;
  } catch (error) {
    // A new project has none yet: nothing went wrong.
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.warn(`${STUDIO_FILE} could not be read: the rooms go back to their default places.`, error);
    }
    return undefined;
  }
}

export async function startStudio(game: Game, { inspectGame, loaderServer, readForEditing, startDevServer }: StudioTools, { port }: { port: number }) {
  let kept = null;
  let playing: ReturnType<StudioTools["startDevServer"]> | null = null;
  /** By address, the pictures of the last reading: only these are served. */
  let pictures = new Map<string, string>();

  // A new loader each time, so nothing of the last reading is left over.
  const read = async () => {
    const vite = await loaderServer(game, { logLevel: "silent" });
    try {
      const found = await inspectGame(vite, game);
      const editable = await readForEditing(vite, game, found.data);
      pictures = new Map(Object.entries(editable.pictures).flatMap(([kind, files]) => Object.values(files).map((file): [string, string] => [pictureAddress(kind, file), file])));
      return { ...snapshotOf(found, basename(game.dir)), editing: editingOf(editable, readPlaces(game.dir)) };
    } finally {
      await vite.close();
    }
  };
  const server = await createStudioServer({
    port,
    page: await readyPage(),
    snapshot: () => (kept ??= read()),
    pictureAt: (address: string) => pictures.get(address),
    edit: (edits: unknown) => applyEdits(game.dir, edits),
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
