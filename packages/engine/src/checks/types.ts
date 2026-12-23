/** The checks the rules themselves ask for: every game has to define them. */
export type RulesCheck = "sneak" | "spot";

/** A d20 plus the hero's bonus; it succeeds at `target` or more. */
export interface CheckRoll {
  roll: number;
  bonus: number;
  target: number;
}
