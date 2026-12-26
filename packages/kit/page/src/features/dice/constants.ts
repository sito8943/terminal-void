import type { AdvantageWay, RuleLimits } from "./types";

export const D20 = 20;

export const ATTACK_RULES: readonly RuleLimits[] = [
  { id: "critRoll", min: 2, max: D20, chance: "from" },
  { id: "fumbleRoll", min: 0, max: D20 - 1, chance: "upTo" },
];
export const TARGET_RULES: readonly RuleLimits[] = [
  { id: "fleeTarget", min: 1, max: D20, chance: "from" },
  { id: "spellDcBase", min: 0, max: 30 },
];
export const REST_RULES: readonly RuleLimits[] = [
  { id: "restAmbushBase", min: 0, max: D20, chance: "upTo" },
  { id: "restAmbushCap", min: 0, max: D20, chance: "upTo" },
  { id: "restPerfectRoll", min: 1, max: D20, chance: "exactly" },
  { id: "restManaSides", min: 1, max: 100 },
];

/** The numbers each way takes (the checker says the same), and the one it starts with. */
export const ADVANTAGE_WAYS: Readonly<Record<AdvantageWay, { min: number; max: number; usual: number }>> = {
  dice: { min: 2, max: 10, usual: 2 },
  bonus: { min: 1, max: 20, usual: 5 },
};
