import { entryOf, type QuestOffer } from "@terminal-void/engine";
import { formatMessage, resolveName, type Locale } from "@/lang";
import { LOOK } from "@/shared/lib/game";
import { DEFAULT_SETTINGS } from "@/shared/lib/settings";
import type { ScreenView } from "@/shared/views/types";

/** The panel of someone telling of a quest: their name, picture and words, then what else is to be said. */
export function speechView(t: Locale, { npc, quest }: QuestOffer, after: readonly string[] = []): Pick<ScreenView, "title" | "tone" | "lines" | "speech"> {
  const written = entryOf(t.content.quests ?? {}, quest)?.offer;
  const lines = written?.length
    ? written
    : [formatMessage(t, { key: "quest.offer", params: { npc: { ref: "npc", id: npc }, quest: { ref: "quest", id: quest } }, tone: "info" }, DEFAULT_SETTINGS.dice)];
  const portrait = entryOf(LOOK.pictures.npcs ?? {}, npc)?.src;
  return {
    title: resolveName(t, { ref: "npc", id: npc }),
    tone: "info",
    // The history already has them, and the terminal version printed them there.
    lines: [],
    speech: { lines: [...lines, ...after], ...(portrait !== undefined && { portrait }) },
  };
}
