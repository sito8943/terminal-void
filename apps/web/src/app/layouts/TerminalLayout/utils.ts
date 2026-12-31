import type { GameState } from "@terminal-void/engine";
import type { HistoryEntry } from "@/shared/lib/session";
import type { ScreenView } from "@/shared/views";

/** Fights are not saved, a half-typed name would be lost and someone speaking is not cut short: a dialog waits until they are over. */
export const canInterrupt = (game: GameState, view: ScreenView): boolean =>
  game.phase.kind !== "battle" && game.phase.kind !== "encounter" && !view.prompt && !view.speech;

const isMessage = (l: HistoryEntry, key: "quest.offer" | "quest.start") => l.type === "engine" && l.message.key === key;

/** The history lines of the last thing someone said about a quest: what they told and, started at once, that it began. */
export function spokenIds(history: readonly (HistoryEntry & { id: number })[]): Set<number> {
  const at = history.findLastIndex((l) => isMessage(l, "quest.offer"));
  if (at < 0) return new Set();
  return new Set(history.slice(at).filter((l) => isMessage(l, "quest.offer") || isMessage(l, "quest.start")).map((l) => l.id));
}
