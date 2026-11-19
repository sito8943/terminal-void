import { createCharacter, createEnemy } from "../character";
import { createGame } from "../game";
import type { Rng } from "../rng";
import type { Character, GameState } from "../types";

/** RNG that returns the given values in order, cycling. */
export function seq(...values: number[]): Rng {
  let i = 0;
  return () => {
    const v = values[i % values.length];
    i += 1;
    return v ?? 0;
  };
}

/** Recursively freezes an object so any mutation throws (ESM is strict mode). */
export function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

/** Game with a level-1 hunter "Sito" (80 HP, 15 damage). */
export const withHero = (overrides: Partial<Character> = {}): GameState => ({
  ...createGame(),
  character: { ...createCharacter("Sito", "hunter"), ...overrides },
});

/** withHero, mid-battle against a level-1 enemy. */
export const inBattle = (enemyKey: "slime" | "orc", hero: Partial<Character> = {}, heroFirst = true): GameState => ({
  ...withHero(hero),
  phase: { kind: "battle", enemy: createEnemy(enemyKey, 1), heroFirst },
});

/** rng value that makes d20 roll `n` (1–20). */
export const d = (n: number): number => (n - 1) / 20 + 0.01;

/** Every strike lands as a normal hit: attack roll 11, dodge roll 1. */
export const hits = (): Rng => seq(d(11), d(1));

/** RNG for actions that must not roll. */
export const never: Rng = () => {
  throw new Error("rng should not be used");
};
