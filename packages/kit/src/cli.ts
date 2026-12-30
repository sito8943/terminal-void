import { serverOptions } from "./args";
import { STUDIO_PORT, USAGE } from "./constants";
import type { Command } from "./types";

const commands: Record<string, Command> = {
  async dev(argv, tools) {
    const server = await tools.startDevServer(serverOptions(argv, ["port", "host", "open"]));
    server.printUrls();
    return 0;
  },
  async build(argv, tools) {
    await tools.buildGame();
    return 0;
  },
  play: (argv, tools, dir) => tools.playGame(argv, { cwd: dir }),
  check: (argv, tools) => tools.checkGames([tools.chooseGame()]),
  rules: (argv, tools) => tools.rulesCommand(argv, tools.chooseGame()),
  upgrade: (argv, tools) => tools.upgradeCommand(argv, tools.chooseGame()),
  async studio(argv, tools, dir) {
    const { port = STUDIO_PORT } = serverOptions(argv);
    const { startStudio } = await import("./studio/index");
    const { isEmptyFolder, startNewGameServer } = await import("./studio/newGame");
    // An empty folder: first the page that makes a game in it, then the studio on that game, at the same address.
    if (isEmptyFolder(dir)) {
      const { readyPage } = await import("./studio/page");
      const making = await startNewGameServer({ page: await readyPage(), folder: tools.nodeFolder(dir), dir, port });
      console.log(`Studio: ${making.url} (this folder is empty: make a new game there)`);
      await making.created;
      await making.close();
    }
    const studio = await startStudio(tools.chooseGame(), tools, { port });
    console.log(`Studio: ${studio.url}`);
    return 0;
  },
};

/** Returns the exit code. `dir`: the game's folder. */
export async function run([name, ...argv]: string[], dir: string) {
  if (!name || name === "help" || name === "--help") {
    console.log(USAGE);
    return 0;
  }
  const command = Object.hasOwn(commands, name) ? commands[name] : undefined;
  if (!command) {
    console.error(`There is no command "${name}".\n\n${USAGE}`);
    return 1;
  }
  // The web app reads it, also from its Vite config.
  process.env.GAME_DIR = dir;
  try {
    const tools = await import("@terminal-void/web/tooling");
    // Fails here, with what is missing, if this folder isn't a game; the studio can make one in an empty folder.
    if (!(name === "studio" && (await import("./studio/newGame")).isEmptyFolder(dir))) tools.chooseGame();
    return await command(argv, tools, dir);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}
