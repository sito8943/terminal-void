// Every function that needs the game's content, with one game already given. Functions that need none are plain exports.

import { ambushMax, canCampIn, rest } from "./camp";
import {
  applyItem, createCharacter, createEnemy, createItem, createPotion, createWeapon, gainXp, genderOf, heal, heroRacesOf, isPlayable, playableSubracesOf, raceChoicesOf, raceOf, restoreMp, subracesOf, titlesOf,
} from "./character";
import { checkBonus, checkChance, checkFoe, checkLevel, checkTarget, enemyCheck, hasCheck, rollCheck } from "./checks";
import { explore, exploreThresholds, fight, move, rollEvent, sneak } from "./explore";
import { featureChecks, featureHere, featureHurtDice, featureHurtMax, tryFeature } from "./features";
import { createGame, newGame } from "./game";
import { bindGame, type GameData } from "./game-data";
import { nameFor } from "./names";
import { isQuestAvailable, isQuestReady, objectivesOf, questGiver, questsOf, standingOffer } from "./quests";
import { npcName, npcsIn } from "./npcs";
import { deserialize } from "./save";
import { canUseItem } from "./inventory";
import { buy, sell, sellPrice, shopHere, shopOffers } from "./shop";
import { attacksPerAction, classSkills, critRoll, skillAims, skillDice, skillError, skillsOf, skillUses, skillUsesLeft } from "./skills";
import { classSpells, isCaster, spellAims, spellCost, spellDice, spellError, spellHits, spellsOf } from "./spells";
import { abilityBonus, armorClass, enemyInitiative, heroInitiative, heroModifier, hpBonus, mainBonus, statScore, statScores, attackBonus, damageBonus, enemySave, enemySpellDc, heroSave, maxHp, maxMp, proficiency, spellAttack, spellDc, weaponCrit, xpToNextLevel } from "./stats";
import { sparOpponent, sparRules } from "./spar";
import { step } from "./step";
import { areaOf, arrival, directionOf, scenarioOf, bossIn, bossNear, groupsIn, guessVisited, isRoomKey, pathTo } from "./world";

const FUNCTIONS = {
  abilityBonus, armorClass, enemyInitiative, heroInitiative, heroModifier, hpBonus, mainBonus, statScore, statScores, ambushMax, applyItem, enemySave, enemySpellDc, heroSave, areaOf, scenarioOf, arrival, directionOf, attackBonus, attacksPerAction, bossIn, bossNear, buy, canCampIn, canUseItem, checkBonus,
  checkChance, checkFoe, checkLevel, checkTarget, enemyCheck, hasCheck, classSkills, classSpells, createCharacter, createEnemy, createGame, createItem,
  createPotion, createWeapon, critRoll, damageBonus, deserialize, explore, exploreThresholds, featureChecks, featureHere, featureHurtDice, featureHurtMax, fight, gainXp,
  genderOf, groupsIn, guessVisited, heal, isCaster, isRoomKey, maxHp, maxMp, move, isQuestAvailable, isQuestReady, nameFor, newGame, npcName, npcsIn, objectivesOf, questGiver, questsOf, standingOffer, pathTo, proficiency, raceOf, rest, restoreMp, rollCheck, rollEvent, sell,
  sellPrice, shopHere, shopOffers, skillAims, skillDice, sparOpponent, sparRules, skillError, skillsOf, skillUses, skillUsesLeft, sneak, spellAttack, spellAims, spellCost, spellDc, spellDice, spellError, spellHits,
  spellsOf, step, subracesOf, heroRacesOf, isPlayable, playableSubracesOf, raceChoicesOf, tryFeature, titlesOf, weaponCrit, xpToNextLevel,
};

/** The engine of one game: the public functions without their `game` parameter. */
export const createEngine = (game: GameData) => bindGame(game, FUNCTIONS);

export type Engine = ReturnType<typeof createEngine>;
