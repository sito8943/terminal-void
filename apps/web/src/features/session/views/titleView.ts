import type { GameState } from "@terminal-void/engine";
import type { Locale } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import type { ScreenView } from "@/shared/views/types";
import { heroDetail } from "@/shared/views/utils";

/** `hasSettings`: false in the terminal version. Without a hero only Start Game makes one; with one, Continue and New Game. */
export function titleView(t: Locale, game: GameState, hasSettings: boolean): ScreenView {
  const c = game.character;
  const newGame = { label: t.ui.options.newGame, icon: "newGame", effect: { kind: "newGame" } } as const;
  return {
    title: t.ui.titles.title,
    tone: "info",
    lines: [],
    options: [
      c
        ? { label: t.ui.options.continueGame, icon: "continue", detail: `${c.name} · ${heroDetail(t, game)}`, effect: { kind: "continue" } }
        : { label: t.ui.options.startGame, icon: "continue", effect: { kind: "newGame" } },
      ...(c ? [{ label: t.ui.options.heroes, icon: "heroes", effect: { kind: "go", screen: SCREENS.heroes } } as const] : []),
      // Without a hero, Start Game is the new game: no second button doing the same (typing it still works).
      ...(c ? [newGame] : []),
      { label: t.ui.options.help, icon: "help", effect: { kind: "help", from: SCREENS.title } },
      ...(hasSettings ? [{ label: t.ui.options.settings, icon: "settings", effect: { kind: "go", screen: SCREENS.settings } } as const] : []),
      { label: t.ui.options.credits, icon: "credits", effect: { kind: "go", screen: SCREENS.credits } },
    ],
    ...(c ? {} : { shortcuts: [newGame] }),
  };
}
