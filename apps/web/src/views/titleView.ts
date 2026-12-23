import type { GameState } from "@terminal-void/engine";
import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";
import { heroDetail } from "./utils";

/** `hasSettings`: false in the terminal version. */
export function titleView(t: Locale, game: GameState, hasSettings: boolean): ScreenView {
  const c = game.character;
  return {
    title: t.ui.titles.title,
    tone: "info",
    lines: [],
    options: [
      c
        ? { label: t.ui.options.continueGame, detail: `${c.name} · ${heroDetail(t, game)}`, effect: { kind: "continue" } }
        : { label: t.ui.options.startGame, effect: { kind: "continue" } },
      ...(c ? [{ label: t.ui.options.heroes, effect: { kind: "go", screen: SCREENS.heroes } } as const] : []),
      { label: t.ui.options.newGame, effect: { kind: "newGame" } },
      { label: t.ui.options.help, effect: { kind: "help", from: SCREENS.title } },
      ...(hasSettings ? [{ label: t.ui.options.settings, effect: { kind: "go", screen: SCREENS.settings } } as const] : []),
      { label: t.ui.options.credits, effect: { kind: "go", screen: SCREENS.credits } },
    ],
  };
}
