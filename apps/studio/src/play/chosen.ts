// `#game` and `#game/look` for the web app played inside the studio. The play window sets them (main.ts) before it loads the app,
// which reads them once: to play the game again with new changes, the window starts again.
import type { GameData } from "@terminal-void/engine";
import type { GameLook } from "@terminal-void/look";

export let GAME: GameData;
export let LOOK: GameLook;

export function choose(game: GameData, look: GameLook) {
  GAME = game;
  LOOK = look;
}
