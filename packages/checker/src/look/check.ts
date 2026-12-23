import type { GameData } from "@terminal-void/engine";
import type { GameLook } from "@terminal-void/look";
import { obj } from "../data";
import { runRules } from "../report";
import type { Problem } from "../types";
import { LOOK_RULES } from "./constants";

/** Every mistake in how a game looks: missing texts, pictures, colors. It never throws, whatever the data holds. */
export const checkLook = (game: GameData, look: GameLook): Problem[] => runRules(LOOK_RULES, { game: obj(game), look: obj(look) });
