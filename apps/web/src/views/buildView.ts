import type { GameState } from "@terminal-void/engine";
import { SCREENS, type Screen } from "../lib/screens";
import { battleView } from "./battleView";
import { characterView } from "./characterView";
import { classView } from "./classView";
import { confirmNewView } from "./confirmNewView";
import { inventoryView } from "./inventoryView";
import { logView } from "./logView";
import { menuView } from "./menuView";
import { nameView } from "./nameView";
import { shopView } from "./shopView";
import { titleView } from "./titleView";
import type { ScreenView } from "./types";

/** Current screen. Battle overrides everything while the engine is in the battle phase. */
export function buildView(game: GameState, screen: Screen): ScreenView {
  const c = game.character;
  if (c && game.phase.kind === "battle") return battleView(c, game.phase.enemy);

  switch (screen) {
    case SCREENS.title:
      return titleView(game);
    case SCREENS.confirmNew:
      return confirmNewView(game);
    case SCREENS.name:
      return nameView();
    case SCREENS.class:
      return classView();
    case SCREENS.log:
      return logView(game);
    case SCREENS.character:
      return c ? characterView(c) : menuView();
    case SCREENS.inventory:
      return c ? inventoryView(c) : menuView();
    case SCREENS.shop:
      return c ? shopView(c) : menuView();
    case SCREENS.menu:
      return menuView();
  }
}
