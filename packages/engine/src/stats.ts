// Stat formulas that depend on class and level (port of utils/stats.py).
// Math.trunc mirrors Python's int() on the multiplier products.

import type { Character, ClassStats, Enemy } from "./types";

export const xpToNextLevel = (level: number): number => 50 * level;

export const maxHp = (s: ClassStats, level: number): number =>
  s.hp + Math.trunc(10 * s.hpMultiplier) * (level - 1);

export const maxMp = (s: ClassStats, level: number): number =>
  s.mp + Math.trunc(5 * s.mpMultiplier) * (level - 1);

export const attackPower = (s: ClassStats, level: number): number =>
  s.atk + Math.trunc(2 * s.atkMultiplier) * (level - 1);

export const defensePower = (s: ClassStats, level: number): number =>
  s.defense + Math.trunc(1 * s.defenseMultiplier) * (level - 1);

/** DEF of a fighter: class and level, plus what the weapon adds. */
export const totalDefense = (f: Character | Enemy): number => defensePower(f.stats, f.level) + (f.weapon.defense ?? 0);
