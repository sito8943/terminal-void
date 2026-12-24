// Made from the chosen game's files by the plugin in game-choice/.

declare module "#game" {
  export const GAME: import("@terminal-void/engine").GameData;
}

declare module "#game/look" {
  export const LOOK: import("@terminal-void/look").GameLook;
}
