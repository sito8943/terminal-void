import type { GameState } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";

export function titleView(t: Locale, game: GameState): ScreenView {
  return {
    title: t.ui.titles.title,
    tone: "info",
    lines: [],
    options: [
      { label: game.character ? t.ui.options.continueGame : t.ui.options.startGame, effect: { kind: "continue" } },
      { label: t.ui.options.newGame, effect: { kind: "newGame" } },
      { label: t.ui.options.credits, effect: { kind: "go", screen: SCREENS.credits } },
    ],
  };
}
