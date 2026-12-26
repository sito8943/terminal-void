import type { WORDS } from "@/lang";

/** The numbers of data/rules.json this page changes. */
export type RuleId = keyof typeof WORDS.diceRules.rules;

export interface RuleLimits {
  id: RuleId;
  min: number;
  max: number;
  /** What the number makes of a d20: the share of rolls that reach it, or that don't go over it. Without it, it is no roll of a d20. */
  chance?: "from" | "upTo" | "exactly";
}

/** One result of exploring: rolls after the last one's and up to `max`. */
export interface EventRow {
  kind: string;
  max: number;
}
