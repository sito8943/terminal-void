import type { GameState } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";

export function confirmNewView(t: Locale, game: GameState): ScreenView {
  const c = game.character;
  return {
    title: t.ui.titles.confirmNew,
    tone: "bad",
    lines: c ? [t.ui.lines.willBeLost(c.name, c.level), t.ui.lines.areYouSure] : [],
    options: [
      { label: t.ui.options.confirmYes, effect: { kind: "go", screen: SCREENS.name } },
      { label: t.ui.options.confirmNo, effect: { kind: "go", screen: SCREENS.title } },
    ],
  };
}
