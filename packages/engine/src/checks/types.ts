/** How good a class or a race makes its heroes at a check: expert is best. */
export type CheckLevel = "proficient" | "expert";

/** A d20 plus the hero's bonus; it succeeds at `target` or more. */
export interface CheckRoll {
  roll: number;
  bonus: number;
  target: number;
}
