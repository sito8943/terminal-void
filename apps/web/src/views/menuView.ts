import { t } from "../lang";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";

export function menuView(): ScreenView {
  return {
    title: t.titles.menu,
    tone: "info",
    lines: [],
    options: [
      { label: t.options.explore, effect: { kind: "action", action: { type: "explore" } } },
      { label: t.options.character, effect: { kind: "go", screen: SCREENS.character } },
      { label: t.options.inventory, effect: { kind: "go", screen: SCREENS.inventory } },
      { label: t.options.shop, effect: { kind: "go", screen: SCREENS.shop } },
      { label: t.options.log, effect: { kind: "go", screen: SCREENS.log } },
      { label: t.options.save, effect: { kind: "save" } },
      { label: t.options.mainMenu, effect: { kind: "go", screen: SCREENS.title } },
    ],
  };
}
