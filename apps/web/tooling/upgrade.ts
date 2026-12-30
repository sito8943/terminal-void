// `pnpm upgrade-game [name] [--dry-run]`: brings the skills and spells of an older game to how they are written now.
import { parseArgs } from "node:util";
import { upgradeGame } from "@terminal-void/project";
import { chooseGame } from "../game-choice";
import type { GameChoice } from "../game-choice/index";
import { checkGames } from "./check-games";
import { nodeFolder } from "./folder";

/** Says what changed, then checks the game. Returns the exit code. `game`: the one in the folder; without it, the name in `argv`. */
export async function upgradeCommand(argv: string[], game?: GameChoice): Promise<number> {
  const { values, positionals } = parseArgs({ args: argv, options: { "dry-run": { type: "boolean" } }, allowPositionals: true });
  const chosen = game ?? chooseGame(positionals[0]);
  const dryRun = values["dry-run"] === true;
  const done = await upgradeGame(nodeFolder(chosen.dir), { dryRun });
  if (done.length === 0) console.log("Nothing to change: its skills and spells are already written the way they are now.");
  for (const { file, ids } of done) console.log(`${file}: ${dryRun ? "would change" : "changed"} ${ids.join(", ")}`);
  return dryRun ? 0 : checkGames([chosen]);
}
