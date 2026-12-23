import { d20 } from "../dice";
import type { EventKind, GameData } from "../game-data";
import type { Rng } from "../rng";

/** d20 against the explore table. */
export function rollEvent({ rules }: GameData, rng: Rng): { kind: EventKind; roll: number } {
  const roll = d20(rng);
  const kind = rules.exploreTable.find(([, max]) => roll <= max)?.[0] ?? "nothing";
  return { kind, roll };
}

/** Highest d20 roll of each explore result (for the message, so the UI can explain the roll). */
export function exploreThresholds({ rules }: GameData): { surpriseMax: number; battleMax: number; nothingMax: number } {
  const max = (kind: EventKind) => rules.exploreTable.find(([k]) => k === kind)?.[1] ?? 0;
  return { surpriseMax: max("surprise"), battleMax: max("battle"), nothingMax: max("nothing") };
}
