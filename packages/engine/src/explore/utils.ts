import { EXPLORE_TABLE, type EventKind } from "../data";
import { d20 } from "../dice";
import type { Rng } from "../rng";

/** d20 against EXPLORE_TABLE. */
export function rollEvent(rng: Rng): { kind: EventKind; roll: number } {
  const roll = d20(rng);
  const kind = EXPLORE_TABLE.find(([, max]) => roll <= max)?.[0] ?? "nothing";
  return { kind, roll };
}
