// `pnpm check-game [name]`: says what is wrong in a game's data and look (all of games/ without a name).
import { chooseGame, listGames } from "./game-choice/index.mjs";
import { checkGames } from "./tooling/check-games.mjs";

const names = process.argv.slice(2);

let games;
try {
  if (names.length > 0) games = names.map((name) => chooseGame(name));
  else games = process.env.GAME_DIR ? [chooseGame()] : listGames().map((name) => chooseGame(name));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

process.exitCode = await checkGames(games);
