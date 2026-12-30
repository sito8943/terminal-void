// The commands of this repo's `pnpm game-rules` and `pnpm upgrade-game` (`node command.mjs rules|upgrade`, then their arguments).
import { runTypeScript } from "./run.mjs";

const [name, ...args] = process.argv.slice(2);
const { rulesCommand, upgradeCommand } = await runTypeScript(new URL("./tooling/index.ts", import.meta.url));
try {
  process.exitCode = await (name === "rules" ? rulesCommand : upgradeCommand)(args);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
