import { useMemo, useState } from "react";
import { damageTyped } from "@/shared/lib/effects";
import type { HistoryEntry } from "@/shared/lib/session";
import type { Foe } from "@/shared/views";

/**
 * Damage each enemy on screen (by `enemyTag`) took in the lines typed since these `foes` came on screen, so their HP can go
 * down hit by hit while a turn types. The rest (healing, regeneration…) waits for the next settled `foes`, the true ones.
 */
export function useDamageTyped(
  foes: readonly Foe[] | undefined,
  history: readonly (HistoryEntry & { id: number })[],
  typedId: number,
): ReadonlyMap<string, number> {
  // The last line typed when these foes came on screen: only the lines after it can hurt them further.
  const [since, setSince] = useState({ foes, typedId });
  if (since.foes !== foes) setSince({ foes, typedId });
  const afterId = since.foes === foes ? since.typedId : typedId;
  return useMemo(() => damageTyped(history, afterId, typedId), [history, afterId, typedId]);
}
