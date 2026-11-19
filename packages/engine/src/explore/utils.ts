import { EXPLORE_TABLE, type EventKind } from "../data";
import { d20 } from "../dice";
import type { Rng } from "../rng";

/** d20 against EXPLORE_TABLE. */
export function rollEvent(rng: Rng): { kind: EventKind; roll: number } {
  const roll = d20(rng);
  const kind = EXPLORE_TABLE.find(([, max]) => roll <= max)?.[0] ?? "nothing";
  return { kind, roll };
}

/** Highest d20 roll of each explore result (for the message, so the UI can explain the roll). */
export function exploreThresholds(): { surpriseMax: number; battleMax: number; nothingMax: number } {
  const max = (kind: EventKind) => EXPLORE_TABLE.find(([k]) => k === kind)?.[1] ?? 0;
  return { surpriseMax: max("surprise"), battleMax: max("battle"), nothingMax: max("nothing") };
}
