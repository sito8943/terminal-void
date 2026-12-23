// The one place that says which game this app plays. Everything that needs the game's content comes bound from here.

import { createEngine, lookup, type TableName, type Tables } from "@terminal-void/engine";
import { TERMINAL_VOID } from "@terminal-void/game";

export const {
  ambushMax, areaOf, attackBonus, attacksPerAction, bossNear, canUseItem, checkChance, classSkills, classSpells,
  createCharacter, createEnemy, createGame, createWeapon, deserialize, featureHere, featureHurtMax, isCaster, maxHp, maxMp, sellPrice,
  shopOffers, skillError, skillsOf, skillUsesLeft, spellDice, spellError, spellsOf, step, titlesOf, xpToNextLevel,
} = createEngine(TERMINAL_VOID);

/** The game's data for an id the engine gave out. */
export const dataOf = <K extends TableName>(table: K, id: string): Tables[K] => lookup(TERMINAL_VOID, table, id);
