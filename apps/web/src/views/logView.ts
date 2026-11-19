import type { GameState } from "@terminal-void/engine";
import { formatMessage, type Locale } from "../lang";
import type { DiceVisibility } from "../lib/settings";
import { LOG_VISIBLE } from "./constants";
import { backOption } from "./utils";
import type { ScreenView } from "./types";


export function logView(t: Locale, game: GameState, show: DiceVisibility): ScreenView {
  return {
    title: t.ui.titles.log,
    tone: "info",
    lines: game.log.length
      ? game.log
          .slice(-LOG_VISIBLE)
          .map((m) => formatMessage(t, m, show))
          .filter((text) => text.length > 0)
      : [t.ui.lines.logEmpty],
    options: [backOption(t)],
  };
}
