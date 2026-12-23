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
        ? { label: t.ui.options.continueGame, icon: "continue", detail: `${c.name} · ${heroDetail(t, game)}`, effect: { kind: "continue" } }
        : { label: t.ui.options.startGame, icon: "continue", effect: { kind: "continue" } },
      ...(c ? [{ label: t.ui.options.heroes, icon: "heroes", effect: { kind: "go", screen: SCREENS.heroes } } as const] : []),
      { label: t.ui.options.newGame, icon: "newGame", effect: { kind: "newGame" } },
      { label: t.ui.options.help, icon: "help", named: true, effect: { kind: "help", from: SCREENS.title } },
      ...(hasSettings ? [{ label: t.ui.options.settings, icon: "settings", effect: { kind: "go", screen: SCREENS.settings } } as const] : []),
      { label: t.ui.options.credits, icon: "credits", effect: { kind: "go", screen: SCREENS.credits } },
    ],
  };
}
