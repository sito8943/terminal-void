import type { ClassStats } from "../types";

/** Class stats with the Python CharacterClass defaults for anything not given. */
export const baseStats = (s: Partial<ClassStats> & Pick<ClassStats, "id">): ClassStats => ({
  hp: 100,
  mp: 50,
  atk: 10,
  defense: 5,
  hpMultiplier: 1,
  mpMultiplier: 1,
  atkMultiplier: 1,
  defenseMultiplier: 1,
  ...s,
});

/**
 * Enemy stats: per level they gain +1 ATK and no DEF. Hero DEF doesn't grow either, so a growing
 * enemy DEF made them dodge more and more and levelling up made fights harder.
 */
export const enemyStats = (s: Parameters<typeof baseStats>[0]): ClassStats =>
  baseStats({ atkMultiplier: 0.5, defenseMultiplier: 0, ...s });
