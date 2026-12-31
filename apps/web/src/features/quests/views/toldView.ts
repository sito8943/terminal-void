import type { QuestOffer } from "@terminal-void/engine";
import { formatMessage, type Locale } from "@/lang";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import type { ScreenView } from "@/shared/views/types";
import { speechView } from "./utils";

/** A quest that started as it was told: what was said, that it began, and on. */
export function toldView(t: Locale, told: QuestOffer): ScreenView {
  const began = formatMessage(t, { key: "quest.start", params: { quest: { ref: "quest", id: told.quest } }, tone: "good" }, DEFAULT_SETTINGS.dice);
  return { ...speechView(t, told, [began]), options: [{ label: t.ui.options.carryOn, icon: "continue", effect: { kind: "heard" } }] };
}
