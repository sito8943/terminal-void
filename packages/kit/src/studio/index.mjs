// The studio of one game: reads it again after each change, and can start it.
import { watch } from "node:fs";
import { basename, sep } from "node:path";
import { createStudioServer } from "./server.mjs";
import { snapshotOf } from "./snapshot.mjs";

const SETTLE_MS = 200;
/** What a game is made of. */
const PARTS = ["look.json", "data", "texts", "pictures", "public"];

export async function startStudio(game, { inspectGame, loaderServer, startDevServer }, { port }) {
  let kept = null;
  let playing = null;

  // A new loader each time, so nothing of the last reading is left over.
  const read = async () => {
    const vite = await loaderServer(game, { logLevel: "silent" });
    try {
      return snapshotOf(await inspectGame(vite, game), basename(game.dir));
    } finally {
      await vite.close();
    }
  };
  const server = await createStudioServer({
    port,
    snapshot: () => (kept ??= read()),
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
