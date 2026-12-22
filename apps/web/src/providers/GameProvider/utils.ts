import type { Message, Tone } from "@terminal-void/engine";
import type { FeedbackKey, FeedbackParams } from "../../lang";
import type { LoadResult } from "../../lib/managers";
import { HISTORY_LIMIT } from "./constants";
import type { HistoryEntry, HistoryLine } from "./types";

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

export const engineLine = (message: Message): HistoryEntry => ({ type: "engine", message });

export const feedbackLine = <K extends FeedbackKey>(key: K, params: FeedbackParams[K], tone: Tone): HistoryEntry =>
  ({ type: "feedback", key, params, tone }) as HistoryEntry;

export const echo = (text: string): HistoryEntry => ({ type: "echo", text: `> ${text}` });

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
