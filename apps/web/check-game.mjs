// `pnpm check-game [name]`: says what is wrong in a game's data and look (all of games/ without a name).
import { runTypeScript } from "./run.mjs";

const { checkGameCommand } = await runTypeScript(new URL("./tooling/check-game.ts", import.meta.url));
process.exitCode = await checkGameCommand(process.argv.slice(2));
