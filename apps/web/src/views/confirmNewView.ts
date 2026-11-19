import type { GameState } from "@terminal-void/engine";
import { t } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";

export function confirmNewView(game: GameState): ScreenView {
  const c = game.character;
  return {
    title: t.titles.confirmNew,
    tone: "bad",
    lines: c ? [t.lines.willBeLost(c.name, c.level), t.lines.areYouSure] : [],
    options: [
      { label: t.options.confirmYes, effect: { kind: "go", screen: SCREENS.name } },
      { label: t.options.confirmNo, effect: { kind: "go", screen: SCREENS.title } },
    ],
  };
}
