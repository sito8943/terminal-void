import { inspectGame } from "./check.mjs";
import { loaderServer } from "./vite.mjs";

/** Prints the problems of each game. Returns the exit code. */
export async function checkGames(games) {
  let exitCode = 0;
  const summaries = [];
  for (const game of games) {
    // One server per game: each has its own cache and its own dependencies.
    const vite = await loaderServer(game, { logLevel: "silent" });
    try {
      const { look, problems } = await inspectGame(vite, game);
      const id = game.external ? (look?.id ?? game.id) : game.id;
      const of = (level) => problems.filter((p) => p.level === level);
      for (const level of ["error", "warning"]) {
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
