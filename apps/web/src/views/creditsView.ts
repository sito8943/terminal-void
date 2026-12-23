import type { Locale } from "../lang";
import { LOOK } from "../lib/game";
import { SCREENS } from "../lib/screens";
import type { ScreenView } from "./types";

export function creditsView(t: Locale): ScreenView {
  return {
    title: t.ui.titles.credits,
    tone: "info",
    lines: [...LOOK.credits],
    options: [{ label: t.ui.options.mainMenu, icon: "mainMenu", effect: { kind: "go", screen: SCREENS.title } }],
  };
}
