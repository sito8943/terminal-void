// The numbers of The Drowned Bell's rules: a short game, five levels.

import { dice, type GameRules } from "@terminal-void/engine";

export const RULES = {
  conBonus: 2,
  abilityBonus: [[1, 2], [4, 3]],
  proficiency: [[1, 2], [5, 3]],

  maxLevel: 5,
  xpTable: [0, 100, 250, 500, 850],
  xpShare: 1,
  mpTable: [6, 9, 14, 18, 24],

  cantripLevels: [4],
  spellDcBase: 9,
  sellShare: 0.5,

  // One d20: each event covers the rolls up to its number.
  exploreTable: [
    ["surprise", 2], // 10%
    ["battle", 12], // 50%
    ["nothing", 16], // 20%
    ["treasure", 20], // 20%
  ],
  treasureDice: dice(2, 6, 3),
  fumbleRoll: 1,
  critRoll: 20,
  fleeTarget: 9,

  checkExpertBonus: 5,
  checkBonus: 1,
  checkLevelsPerBonus: 2,

  defeatGoldLoss: 0.25,

  restAmbushBase: 2,
  restAmbushCap: 8,
  restPerfectRoll: 20,
  restManaSides: 6,
} satisfies GameRules;
