import { createGame } from "@/shared/lib/engine";
import type { LoadResult } from "@/shared/lib/managers";
import { createSession, feedbackLine, type HistoryEntry, type Session } from "@/shared/lib/session";
import { LOOK } from "@/shared/lib/game";
import { SCREENS, type Screen } from "@/shared/lib/screens";
import type { Preferences } from "@/shared/lib/settings";
import { HISTORY_LIMIT } from "./constants";
import type { HistoryLine } from "./types";

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

/** New players choose the text speed (unless the device asks for less motion: there the text always comes at once) and then auto-save, if the game asks about it. */
export const firstScreen = (newPlayer: boolean, { reducedMotion }: Pick<Preferences, "reducedMotion">, asksAutoSave = LOOK.autoSave !== undefined): Screen =>
  !newPlayer ? SCREENS.title : !reducedMotion ? SCREENS.textSpeed : asksAutoSave ? SCREENS.autoSave : SCREENS.title;

/** A session with the heroes that were kept, on the last one played. */
export function loadedSession({ slot, heroes: { [slot]: game = createGame(), ...others } }: LoadResult, screen: Screen): Session {
  return createSession(game, screen, { slot, others });
}

/** First history lines after trying to load the heroes. */
export function loadFeedback(loaded: LoadResult): HistoryEntry[] {
  const name = loaded.heroes[loaded.slot]?.character?.name;
  return [
    ...loaded.corrupt.map(({ backedUp }) => feedbackLine("corruptSave", { backedUp }, "error")),
    ...(name === undefined ? [] : [feedbackLine("loaded", { name }, "good")]),
  ];
}

/** Appends entries with ids following the last line, keeping the newest HISTORY_LIMIT lines. */
export function appendHistory(history: HistoryLine[], entries: HistoryEntry[]): HistoryLine[] {
  const start = (history.at(-1)?.id ?? -1) + 1;
  const lines = entries.map((e, i) => ({ ...e, id: start + i }));
  return [...history, ...lines].slice(-HISTORY_LIMIT);
}
