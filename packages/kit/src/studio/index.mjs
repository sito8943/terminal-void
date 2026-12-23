// The studio of one game: reads it again after each change, and can start it.
import { readFileSync, watch } from "node:fs";
import { basename, join, sep } from "node:path";
import { applyEdits, STUDIO_FILE } from "./edits.mjs";
import { readyPage } from "./page.mjs";
import { createStudioServer } from "./server.mjs";
import { editingOf, pictureAddress, snapshotOf } from "./snapshot.mjs";

const SETTLE_MS = 200;
/** What a game is made of. */
const PARTS = ["look.json", "data", "texts", "pictures", "public", STUDIO_FILE];

/** Where the maker put the rooms. A file that can't be read only loses that, and saving says what is wrong with it. */
function readPlaces(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, STUDIO_FILE), "utf8")).map;
  } catch {
    return undefined;
  }
}

export async function startStudio(game, { inspectGame, loaderServer, readForEditing, startDevServer }, { port }) {
  let kept = null;
  let playing = null;
  /** By address, the pictures of the last reading: only these are served. */
  let pictures = new Map();

  // A new loader each time, so nothing of the last reading is left over.
  const read = async () => {
    const vite = await loaderServer(game, { logLevel: "silent" });
    try {
      const found = await inspectGame(vite, game);
      const editable = await readForEditing(vite, game, found.data);
      pictures = new Map(Object.entries(editable.pictures).flatMap(([kind, files]) => Object.values(files).map((file) => [`/${pictureAddress(kind, file)}`, file])));
      return { ...snapshotOf(found, basename(game.dir)), editing: editingOf(editable, readPlaces(game.dir)) };
    } finally {
      await vite.close();
    }
  };
  const server = await createStudioServer({
    port,
    page: await readyPage(),
    snapshot: () => (kept ??= read()),
    pictureAt: (address) => pictures.get(address),
    edit: (edits) => applyEdits(game.dir, edits),
    openGame: async () => {
      // Next to the studio, or the next free one: the usual port may be taken by another game.
      playing ??= startDevServer({ port: port + 1, strictPort: false }).catch((error) => {
        playing = null;
        throw error;
      });
      return (await playing).resolvedUrls.local[0];
    },
  });

  let settle;
  const changed = () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      kept = null;
      server.changed();
    }, SETTLE_MS);
  };
  // The whole folder, so a file or a folder added later counts too; not what the tools write in it.
  const watchers = [watch(game.dir, { recursive: true }, (_event, file) => file && PARTS.includes(file.split(sep)[0]) && changed())];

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
