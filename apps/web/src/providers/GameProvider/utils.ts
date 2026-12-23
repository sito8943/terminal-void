import type { LoadResult } from "../../lib/managers";
import { feedbackLine, type HistoryEntry } from "../../lib/session";
import { HISTORY_LIMIT } from "./constants";
import type { HistoryLine } from "./types";

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

/** First history lines after trying to load the save. */
export function loadFeedback(loaded: LoadResult): HistoryEntry[] {
  if (loaded.status === "corrupt") return [feedbackLine("corruptSave", { backedUp: loaded.backedUp }, "error")];
  if (loaded.status === "ok" && loaded.state.character) {
    return [feedbackLine("loaded", { name: loaded.state.character.name }, "good")];
  }
  return [];
}

/** Appends entries with ids following the last line, keeping the newest HISTORY_LIMIT lines. */
export function appendHistory(history: HistoryLine[], entries: HistoryEntry[]): HistoryLine[] {
  const start = (history.at(-1)?.id ?? -1) + 1;
  const lines = entries.map((e, i) => ({ ...e, id: start + i }));
  return [...history, ...lines].slice(-HISTORY_LIMIT);
}
