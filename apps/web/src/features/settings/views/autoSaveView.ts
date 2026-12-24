import type { Locale } from "@/lang";
import type { ScreenView } from "@/shared/views/types";
import { autoSaveOption } from "./utils";

/** First time only, after the text speed: whether the game saves itself after each battle. */
export function autoSaveView(t: Locale, current: boolean): ScreenView {
  const { title, story, hint, yes, no } = t.ui.settings.firstAutoSave;
  return { title, tone: "info", lines: [story], question: hint, startAt: current ? 0 : 1, options: [autoSaveOption(yes, true), autoSaveOption(no, false)] };
}
