import type { GameState } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";

/** `sound`: whether it is on; undefined where there is none (the terminal version). */
export function titleView(t: Locale, game: GameState, sound?: boolean): ScreenView {
  return {
    title: t.ui.titles.title,
    tone: "info",
    lines: [],
    options: [
      { label: game.character ? t.ui.options.continueGame : t.ui.options.startGame, effect: { kind: "continue" } },
      { label: t.ui.options.newGame, effect: { kind: "newGame" } },
      ...(sound === undefined
        ? []
        : [{ label: sound ? t.ui.options.soundOn : t.ui.options.soundOff, echo: sound ? t.ui.options.soundOff : t.ui.options.soundOn, effect: { kind: "toggleSound" } } as const]),
      { label: t.ui.options.credits, effect: { kind: "go", screen: SCREENS.credits } },
    ],
  };
}
