import type { Locale } from "../lang";
import { SCREENS } from "../lib/screens";
import { SRD_ATTRIBUTION } from "./constants";
import type { ScreenView } from "./types";

export function creditsView(t: Locale): ScreenView {
  return {
    title: t.ui.titles.credits,
    tone: "info",
    lines: [SRD_ATTRIBUTION],
    options: [{ label: t.ui.options.mainMenu, effect: { kind: "go", screen: SCREENS.title } }],
  };
}
