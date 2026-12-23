import type { GameState } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";

/** `hasSettings`: false in the terminal version. */
export function titleView(t: Locale, game: GameState, hasSettings: boolean): ScreenView {
  return {
    title: t.ui.titles.title,
    tone: "info",
    lines: [],
    options: [
      { label: game.character ? t.ui.options.continueGame : t.ui.options.startGame, effect: { kind: "continue" } },
      { label: t.ui.options.newGame, effect: { kind: "newGame" } },
      ...(hasSettings ? [{ label: t.ui.options.settings, effect: { kind: "go", screen: SCREENS.settings } } as const] : []),
      { label: t.ui.options.credits, effect: { kind: "go", screen: SCREENS.credits } },
      { label: t.ui.options.help, effect: { kind: "help", from: SCREENS.title } },
    ],
  };
}
