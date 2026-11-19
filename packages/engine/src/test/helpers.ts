import type { Rng } from "../rng";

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
