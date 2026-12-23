import type { GameState } from "@terminal-void/engine";
import { formatMessage, type Locale } from "../lang";
import type { BattleLog, DiceVisibility } from "../lib/settings";
import { backOption, lastFight } from "./utils";
import type { ScreenView } from "./types";

export function logView(t: Locale, game: GameState, show: DiceVisibility, fights: BattleLog): ScreenView {
  const log = fights === "last" ? lastFight(game.log) : game.log;
  return {
    title: t.ui.titles.log,
    tone: "info",
    lines: log.length ? log.map((m) => formatMessage(t, m, show)).filter((text) => text.length > 0) : [t.ui.lines.logEmpty],
    instant: true,
    options: [backOption(t)],
  };
}
