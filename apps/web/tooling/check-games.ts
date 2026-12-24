import type { Problem } from "@terminal-void/checker";
import type { GameChoice } from "../game-choice/index";
import { inspectGame } from "./check";
import { loaderServer } from "./vite";

/** Prints the problems of each game. Returns the exit code. */
export async function checkGames(games: GameChoice[]): Promise<number> {
  let exitCode = 0;
  const summaries: string[] = [];
  for (const game of games) {
    // One server per game: each has its own cache and its own dependencies.
    const vite = await loaderServer(game, { logLevel: "silent" });
    try {
      const { look, problems } = await inspectGame(vite, game);
      const id = game.external ? (look?.id ?? game.id) : game.id;
      const of = (level: Problem["level"]) => problems.filter((p) => p.level === level);
      for (const level of ["error", "warning"] as const) {
        if (of(level).length === 0) continue;
        console.log(`\n${id}: ${level}s`);
        for (const { where, message } of of(level)) console.log(`  ${where}: ${message}`);
      }
      summaries.push(`${id}: ${of("error").length} errors, ${of("warning").length} warnings`);
      if (of("error").length > 0) exitCode = 1;
    } finally {
      await vite.close();
    }
  }
  console.log(`\n${summaries.join("\n")}`);
  return exitCode;
}
