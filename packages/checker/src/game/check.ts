import type { GameData } from "@terminal-void/engine";
import { obj } from "../data";
import { runRules } from "../report";
import type { Problem } from "../types";
import { GAME_RULES } from "./constants";

/** Every mistake in a game's data. It never throws, whatever the data holds. */
export const checkGame = (game: GameData): Problem[] => runRules(GAME_RULES, obj(game));
