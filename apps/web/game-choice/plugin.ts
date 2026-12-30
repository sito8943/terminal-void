// `#game` and `#game/look`: the chosen game, made from its files each time one changes.
import { join, sep } from "node:path";
import { normalizePath, type Plugin } from "vite";
import { DATA_FOLDER, findPictures, findSongs, LOOK_FILE, PICTURES_FOLDER, readData, readLook, readTexts, SONGS_FOLDER, TEXTS_FOLDER } from "./files";
import type { GameChoice } from "./types";

const MODULES: Record<string, string> = { "#game": "\0game", "#game/look": "\0game-look" };

const gameCode = (dir: string) => `import { gameFrom } from "@terminal-void/loader";\nexport const GAME = gameFrom(${JSON.stringify(readData(dir))});\n`;

function lookCode(dir: string): string {
  // Imported, so the build gives each picture and song its own address.
  const imports: string[] = [];
  const addresses = (files: Record<string, string>) => {
    const entries = Object.entries(files).map(([id, file]) => {
      imports.push(`import f${imports.length} from ${JSON.stringify(`${normalizePath(file)}?url`)};`);
      return `${JSON.stringify(id)}: f${imports.length - 1}`;
    });
    return `{ ${entries.join(", ")} }`;
  };
  const pictures = Object.entries(findPictures(dir)).map(([kind, files]) => `${kind}: ${addresses(files)}`);
  const songs = addresses(findSongs(dir));
  return [
    `import { lookFrom } from "@terminal-void/loader";`,
    ...imports,
    `export const LOOK = lookFrom(${JSON.stringify(readLook(dir))}, ${JSON.stringify(readTexts(dir))}, { ${pictures.join(", ")} }, ${JSON.stringify(readData(dir))}, ${songs});`,
    "",
  ].join("\n");
}

export function gameFiles({ dir }: Pick<GameChoice, "dir">): Plugin {
  const watched = [DATA_FOLDER, TEXTS_FOLDER, PICTURES_FOLDER, SONGS_FOLDER].map((folder) => join(dir, folder));
  return {
    name: "game-files",
    enforce: "pre",
    resolveId: (id: string) => (Object.hasOwn(MODULES, id) ? MODULES[id] : undefined),
    load(id: string) {
      if (id === MODULES["#game"]) return gameCode(dir);
      if (id === MODULES["#game/look"]) return lookCode(dir);
      return undefined;
    },
    configureServer(server) {
      server.watcher.add([...watched, join(dir, LOOK_FILE)]);
      server.watcher.on("all", (_event, file) => {
        if (!watched.some((folder) => file.startsWith(folder + sep))) return;
        for (const id of Object.values(MODULES)) {
          const module = server.moduleGraph.getModuleById(id);
          if (module) server.moduleGraph.invalidateModule(module);
        }
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}
