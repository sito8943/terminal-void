import { randInt, type Rng } from "../rng";
import type { Dice } from "../types";

/** One die with `sides` faces: 1..sides. */
export const rollDie = (rng: Rng, sides: number): number => randInt(rng, 1, sides);

export const d20 = (rng: Rng): number => rollDie(rng, 20);

/** Builds NdS+B. */
export const dice = (count: number, sides: number, bonus = 0): Dice => ({ count, sides, bonus });

/** Flat value with no roll. */
export const flat = (value: number): Dice => dice(0, 0, value);

/** Rolls NdS+B (a flat value uses no randomness). */
export function rollDice(rng: Rng, d: Dice): number {
  let total = d.bonus;
  for (let i = 0; i < d.count; i++) total += rollDie(rng, d.sides);
  return total;
}

/** A critical hit rolls the dice twice; the fixed part stays the same. */
export const critDice = (d: Dice): Dice => ({ ...d, count: d.count * 2 });

/** The most NdS+B can roll. */
export const diceMost = (d: Dice): number => d.count * d.sides + d.bonus;

/** Expected value of NdS+B. */
export const diceAverage = (d: Dice): number => (d.count * (d.sides + 1)) / 2 + d.bonus;

/** "1d8+1", "2d6", "4" — universal notation, not translated. */
export function formatDice(d: Dice): string {
  if (d.count === 0) return String(d.bonus);
  const bonus = d.bonus > 0 ? `+${d.bonus}` : d.bonus < 0 ? String(d.bonus) : "";
  return `${d.count}d${d.sides}${bonus}`;
}
