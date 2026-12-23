// The one place that says which game this app plays: its rules' data and how it looks.

import type { GameData } from "@terminal-void/engine";
import { TERMINAL_VOID } from "@terminal-void/game";
import { LOOK } from "@terminal-void/game/look";
import { storageKeys } from "./utils";

export const GAME: GameData = TERMINAL_VOID;
export { LOOK };

/** Where this game keeps its things in the browser. */
export const STORAGE_KEYS = storageKeys(LOOK.id);
