import type { Locale } from "@/lang";
import { LOOK } from "@/shared/lib/game";
import { SCREENS } from "@/shared/lib/screens";
import type { ScreenView } from "@/shared/views/types";

export function creditsView(t: Locale): ScreenView {
  return {
    title: t.ui.titles.credits,
    tone: "info",
    lines: [...LOOK.credits],
    options: [{ label: t.ui.options.mainMenu, icon: "mainMenu", effect: { kind: "go", screen: SCREENS.title } }],
  };
}
