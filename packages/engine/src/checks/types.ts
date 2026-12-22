/** A d20 plus the hero's bonus; it succeeds at `target` or more. */
export interface CheckRoll {
  roll: number;
  bonus: number;
  target: number;
}
