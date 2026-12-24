import { useMemo, useState } from "react";
import { damageTyped, enemyTag } from "@/shared/lib/effects";
import type { HistoryEntry } from "@/shared/lib/session";
import type { Locale } from "@/lang";
import type { Foe } from "@/shared/views";

/**
 * The enemies on screen while a turn types: each hit takes its damage off as its line is typed, so the HP goes down
 * hit by hit. The rest (healing, regeneration…) waits for the next settled `foes`, which are always the true ones.
 */
export function useFoesAsTyped(
  t: Locale,
  foes: readonly Foe[] | undefined,
  history: readonly (HistoryEntry & { id: number })[],
  typedId: number,
): readonly Foe[] | undefined {
  // The last line typed when these foes came on screen: only the lines after it can hurt them further.
  const [since, setSince] = useState({ foes, typedId });
  if (since.foes !== foes) setSince({ foes, typedId });
  const afterId = since.foes === foes ? since.typedId : typedId;

  return useMemo(() => {
    if (!foes) return foes;
    const taken = damageTyped(history, afterId, typedId);
    if (taken.size === 0) return foes;
    return foes.map((foe) => {
      const damage = taken.get(enemyTag(foe.enemy)) ?? 0;
      if (damage === 0) return foe;
      const hp = Math.max(0, foe.enemy.hp - damage);
      return { ...foe, enemy: { ...foe.enemy, hp }, hp: t.ui.sheet.foeHp(hp, foe.enemy.maxHp) };
    });
  }, [t, foes, history, afterId, typedId]);
}
