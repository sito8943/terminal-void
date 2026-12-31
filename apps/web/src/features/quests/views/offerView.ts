import type { QuestOffer } from "@terminal-void/engine";
import type { Locale } from "@/lang";
import type { Effect, ScreenView } from "@/shared/views/types";
import { speechView } from "./utils";

/** A quest just offered: who offers it, what they say, and the answer. */
export function offerView(t: Locale, offer: QuestOffer): ScreenView {
  const decline: Effect = { kind: "action", action: { type: "declineQuest" } };
  return {
    ...speechView(t, offer),
    options: [
      { label: t.ui.options.acceptQuest, icon: "accept", effect: { kind: "action", action: { type: "acceptQuest" } } },
      { label: t.ui.options.declineQuest, icon: "decline", effect: decline },
    ],
    // "Not now" can also be typed as a plain no.
    shortcuts: [{ label: t.ui.lines.declineCommand, effect: decline }],
  };
}
