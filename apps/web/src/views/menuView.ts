import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";

export function menuView(t: Locale): ScreenView {
  return {
    title: t.ui.titles.menu,
    tone: "info",
    lines: [],
    options: [
      { label: t.ui.options.explore, effect: { kind: "action", action: { type: "explore" } } },
      { label: t.ui.options.makeCamp, effect: { kind: "action", action: { type: "makeCamp" } } },
      { label: t.ui.options.character, effect: { kind: "go", screen: SCREENS.character } },
      { label: t.ui.options.inventory, effect: { kind: "go", screen: SCREENS.inventory } },
      { label: t.ui.options.shop, effect: { kind: "go", screen: SCREENS.shop } },
      { label: t.ui.options.log, effect: { kind: "go", screen: SCREENS.log } },
      { label: t.ui.options.save, effect: { kind: "save" } },
      { label: t.ui.options.mainMenu, effect: { kind: "go", screen: SCREENS.title } },
    ],
  };
}
