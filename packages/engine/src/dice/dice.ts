import { randInt, type Rng } from "../rng";

/** One die with `sides` faces: 1..sides. */
export const rollDie = (rng: Rng, sides: number): number => randInt(rng, 1, sides);

export const d20 = (rng: Rng): number => rollDie(rng, 20);

/** NdS+B, e.g. 3d6+2. */
export function rollDice(rng: Rng, count: number, sides: number, bonus = 0): number {
  let total = bonus;
  for (let i = 0; i < count; i++) total += rollDie(rng, sides);
  return total;
}
