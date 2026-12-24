// What is wrong in a game's data and look. Used by `check-game` and by the studio.
import { inspectGame as inspect, readGameFiles, type Inspection } from "@terminal-void/project";
import type { GameChoice } from "../game-choice/index";
import { nodeFolder } from "./folder";

/** The game's data and look (missing if their files can't be read), with their problems. */
export async function inspectGame(game: GameChoice): Promise<Inspection> {
  return inspect(await readGameFiles(nodeFolder(game.dir)), game);
}
