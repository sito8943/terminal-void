import type { ClassStats } from "../types";

/** Class stats with the Python CharacterClass defaults for anything not given. */
export const baseStats = (s: Partial<ClassStats> & Pick<ClassStats, "name">): ClassStats => ({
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
