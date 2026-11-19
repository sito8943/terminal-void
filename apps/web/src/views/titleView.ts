import type { GameState } from "@terminal-void/engine";
import { t } from "../lang";
import type { ScreenView } from "./types";

export function titleView(game: GameState): ScreenView {
  return {
    title: t.titles.title,
    tone: "info",
    lines: [],
    options: [
      { label: game.character ? t.options.continueGame : t.options.startGame, effect: { kind: "continue" } },
      { label: t.options.newGame, effect: { kind: "newGame" } },
    ],
  };
}
