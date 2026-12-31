// The engine bound to the game this app plays (lib/game). Everything that needs the game's rules comes from here.

import { createEngine, lookup, type TableName, type Tables } from "@terminal-void/engine";
import { GAME } from "@/shared/lib/game";

export const {
  armorClass, statScores, ambushMax, areaOf, scenarioOf, attackBonus, attacksPerAction, bossIn, bossNear, canCampIn, canUseItem, directionOf, checkChance, checkFoe, hasCheck, classSkills, classSpells,
  createCharacter, createEnemy, createGame, createWeapon, deserialize, featureChecks, featureHere, featureHurtMax, genderOf, guessVisited, heroSave, isCaster, maxHp, maxMp, npcName, npcsIn, pathTo, questGiver, standingOffer, heroRacesOf, playableSubracesOf, raceChoicesOf, raceOf, sellPrice,
  shopHere, shopOffers, skillAims, skillError, skillsOf, skillUses, skillUsesLeft, sparRules, spellAims, spellCost, spellDice, spellError, spellHits, spellsOf, step, titlesOf, xpToNextLevel,
} = createEngine(GAME);

export { learnLevel } from "@terminal-void/engine";

/** The game's data for an id the engine gave out. */
export const dataOf = <K extends TableName>(table: K, id: string): Tables[K] => lookup(GAME, table, id);
