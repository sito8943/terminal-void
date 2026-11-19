import type { GameState } from "@terminal-void/engine";
import { t } from "../lang";
import { BACK_OPTION, LOG_VISIBLE } from "./constants";
import type { ScreenView } from "./types";


export function logView(game: GameState): ScreenView {
  return {
    title: t.titles.log,
    tone: "info",
    lines: game.log.length ? game.log.slice(-LOG_VISIBLE) : [t.lines.logEmpty],
    options: [BACK_OPTION],
  };
}
