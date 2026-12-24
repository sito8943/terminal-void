// The one place that says which game this app plays: its rules' data and how it looks.
// `#game` is made from the files of Terminal Void, unless GAME=<folder> chose another one (game-choice/).

import type { GameData } from "@terminal-void/engine";
import type { GameLook } from "@terminal-void/look";
import { GAME as CHOSEN } from "#game";
import { LOOK as CHOSEN_LOOK } from "#game/look";
import { storageKeys } from "./utils";

export const GAME: GameData = CHOSEN;
export const LOOK: GameLook = CHOSEN_LOOK;

/** Where this game keeps its things in the browser. */
export const STORAGE_KEYS = storageKeys(LOOK.id);
