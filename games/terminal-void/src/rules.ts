// The numbers of Terminal Void's rules, on the scale of the D&D SRD 5.2.1. What the SRD doesn't have, or we changed, says so.

import { dice, type GameRules } from "@terminal-void/engine";

export const RULES = {
  conBonus: 2,
  abilityBonus: [[1, 3], [4, 4], [8, 5]],
  proficiency: [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]],

  maxLevel: 20,
  xpTable: [
    0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000,
  ],
  // Ours: a hero needs this share of the SRD's XP, because walking alone there are no quests, only fights.
  xpShare: 1 / 3,
  // Ours: MP instead of spell slots.
  mpTable: [4, 6, 14, 17, 27, 32, 38, 44, 57, 64, 73, 73, 83, 83, 94, 94, 107, 114, 123, 133],

  shieldAc: 5,
  cantripLevels: [5, 11, 17],
  spellDcBase: 8,

  extraAttacks: 2,
  improvedCrit: 19,
  sneakLevelsPerDie: 2,
  dodgeDamage: 0.5,
  reliableRoll: 10,

  bossSummonBelow: 0.5,
  // The D&D rule.
  sellShare: 0.5,

  // Dice 🎲 (roadmap step 1). Explore keeps ~65% fights like the Python game.
  exploreTable: [
    ["surprise", 1], // 5%: ambush, the enemy strikes before initiative
    ["battle", 13], // 60%
    ["nothing", 18], // 25%
    ["treasure", 20], // 10%
  ],
  // Treasure gold: 3d6+2 → 5–20, same range as the Python game but centered.
  treasureDice: dice(3, 6, 2),
  // Attack: d20 + bonus hits at the target's AC or more. 1 always misses; 20 always hits and is critical (damage dice
  // rolled twice). Some weapons and skills crit earlier.
  fumbleRoll: 1,
  critRoll: 20,
  // 50%, same as the Python game.
  fleeTarget: 11,

  // Skill checks (roadmap step 5.6).
  checkExpertBonus: 6,
  checkBonus: 1,
  checkLevelsPerBonus: 3,

  chestPotionRoll: 11,
  chestGoldDice: dice(5, 6, 10), // 15–40
  chestHurtSides: 4,
  inscriptionManaSides: 8,
  inscriptionXpShare: 1 / 3,

  // The hero still wakes up fully healed.
  defeatGoldLoss: 0.5,

  // Rest (roadmap step 2): 1st turn ambushed on 1–3 (15%), 2nd 1–4 (20%) … up to 1–10 (50%).
  restAmbushBase: 3,
  restAmbushCap: 10,
  restPerfectRoll: 20,
  // A calm rest heals like spending half of the hero's hit dice (hit die + conBonus, once every two levels), and casters
  // recover this die of MP as many times.
  restManaSides: 8,
} satisfies GameRules;
