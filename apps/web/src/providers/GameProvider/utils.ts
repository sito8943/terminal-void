import type { LoadResult } from "../../lib/managers";
import { feedbackLine, type HistoryEntry } from "../../lib/session";
import { SCREENS, type Screen } from "../../lib/screens";
import type { Preferences } from "../../lib/settings";
import { HISTORY_LIMIT } from "./constants";
import type { HistoryLine } from "./types";

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

/** New players choose the text speed first. Not when the device asks for less motion: there the text always comes at once. */
export const firstScreen = (newPlayer: boolean, { reducedMotion }: Pick<Preferences, "reducedMotion">): Screen =>
  newPlayer && !reducedMotion ? SCREENS.textSpeed : SCREENS.title;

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
