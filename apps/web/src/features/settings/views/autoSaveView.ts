import type { Locale } from "@/lang";
import { SCREENS } from "@/shared/lib/screens";
import type { Option, ScreenView } from "@/shared/views/types";

/** First time only, after the text speed: whether the game saves itself after each battle. */
export function autoSaveView(t: Locale, current: boolean): ScreenView {
  const { title, story, hint, yes, no } = t.ui.settings.firstAutoSave;
  const option = (label: string, value: boolean): Option => ({ label, effect: { kind: "setting", change: { key: "autoSave", value }, then: SCREENS.title } });
  return { title, tone: "info", lines: [story], question: hint, startAt: current ? 0 : 1, options: [option(yes, true), option(no, false)] };
}
