// `pnpm check-game [name]`: says what is wrong in a game's data and look (all of games/ without a name).
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { chooseGame, listGames } from "./game-choice/index.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const names = process.argv.slice(2);

let games;
try {
  games = (names.length > 0 ? names : listGames()).map((name) => chooseGame(name));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const vite = await createServer({
  root: here, configFile: false, logLevel: "silent", appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});

/** A file of the game, or the error that stops it from loading. */
async function load(file, name) {
  try {
    const module = await vite.ssrLoadModule(file);
    if (module[name]) return { value: module[name] };
    return { problem: { level: "error", where: file, message: `It doesn't export "${name}". Add it.` } };
  } catch (error) {
    return { problem: { level: "error", where: file, message: `It could not be loaded: ${error.message}` } };
  }
}

try {
  const { checkFiles, checkGame, checkLook } = await vite.ssrLoadModule("@terminal-void/checker");
  const summaries = [];
  for (const game of games) {
    const data = await load(game.entry, "GAME");
    const look = await load(game.look, "LOOK");
    const problems = [data.problem, look.problem].filter(Boolean);
    if (data.value) problems.push(...checkGame(data.value));
    if (data.value && look.value) problems.push(...checkLook(data.value, look.value));
    // A copied game that keeps the old id would share its saves; `GAME=` and the messages about kept games use the folder.
    if (look.value && look.value.id !== game.id) {
      problems.push({ level: "error", where: "look.id", message: `It is "${look.value.id}" and the folder is "${game.id}". Use the folder's name, so games don't share their saves.` });
    }
    if (look.value) problems.push(...checkFiles(look.value, (file) => existsSync(join(game.publicDir, file))));

    const of = (level) => problems.filter((p) => p.level === level);
    for (const level of ["error", "warning"]) {
      if (of(level).length === 0) continue;
      console.log(`\n${game.id}: ${level}s`);
      for (const { where, message } of of(level)) console.log(`  ${where}: ${message}`);
    }
    summaries.push(`${game.id}: ${of("error").length} errors, ${of("warning").length} warnings`);
    if (of("error").length > 0) process.exitCode = 1;
  }
  console.log(`\n${summaries.join("\n")}`);
} finally {
  await vite.close();
}
