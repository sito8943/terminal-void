// `pnpm check-game [name]`: says what is wrong in a game's data and look (all of games/ without a name).
import { chooseGame, listGames } from "../game-choice";
import { checkGames } from "./check-games";

/** Returns the exit code. `names`: games of games/; none means all of them, or the project of `GAME_DIR`. */
export async function checkGameCommand(names: string[]): Promise<number> {
  let games;
  try {
    if (names.length > 0) games = names.map((name) => chooseGame(name));
    else games = process.env.GAME_DIR ? [chooseGame()] : listGames().map((name) => chooseGame(name));
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  }
  return checkGames(games);
}
