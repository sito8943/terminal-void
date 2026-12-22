import type { CheckRoll } from "../checks/types";
import type { Tone } from "../types";

/** Content that the UI translates by id. */
export type RefKind = "enemy" | "weapon" | "spell" | "skill" | "item" | "class" | "area" | "scenario" | "room";

export interface Ref {
  ref: RefKind;
  id: string;
  /** Position among enemies of the same type in a group ("Goblin 2"). */
  number?: number;
}

/** A name in a message: the player's own name (string) or translatable content (Ref). */
export type Name = string | Ref;

/** One name, or several for a group of enemies. */
export type Names = Name | Name[];

type None = Record<string, never>;

/**
 * Every roll travels with the numbers that decide it (thresholds), so the UI can explain it —
 * or hide it, per category, in settings.
 */
/** Attack d20 and its thresholds: `fumble` always misses, `crit` is a critical hit. */
interface AttackRoll {
  roll: number;
  fumble: number;
  crit: number;
}
/** Defender's d20 + DEF against `dodgeTarget`. */
interface DodgeRoll {
  dodgeRoll: number;
  defense: number;
  dodgeTarget: number;
}
/** A dice expression ("1d8+1") and what it rolled. */
interface DiceRoll {
  dice: string;
  diceRoll: number;
}

/** Every message the engine can emit, with its params. The UI must translate all of them. */
export interface MessageParams {
  // new game
  "game.welcome": { hero: string; class: Name };
  "game.waiting": None;
  "game.carry": { weapon: Name; potions: number };
  "game.begins": None;

  // rejected actions
  "error.noCharacter": None;
  "error.inBattle": None;
  "error.notInBattle": None;
  "error.unknownClass": { class: string };
  "error.nameEmpty": None;
  "error.nameShort": { min: number };
  "error.nameLetters": None;
  "error.noSuchItem": None;
  "error.inCamp": None;
  "error.inEncounter": None;
  "error.notCamping": None;
  "error.noSuchWeapon": None;
  "error.notForSale": None;
  "error.sellEquipped": None;
  "error.notSellable": None;
  "error.notEnoughGold": { price: number };
  "error.noExit": None;
  "error.noChest": None;
  "error.noInscription": None;
  /** `hp`: what a failed try could cost. */
  "error.tooHurt": { hp: number };
  "error.noTarget": None;
  "error.unknownSpell": None;
  "error.alreadyShielded": None;
  "error.alreadyAsleep": None;
  "error.unshakable": { enemy: Name };
  "error.unknownSkill": None;
  "error.skillSpent": { skill: Name };
  "error.sneakNotReady": None;
  "error.skillPassive": { skill: Name };
  "error.needsTwo": None;
  "error.targetUnhurt": None;
  "error.alreadyEvading": None;
  "error.notEnoughMana": { cost: number };

  // moving between rooms (a new area/scenario gets a heading first)
  "move.area": { area: Name };
  "move.scenario": { scenario: Name };
  "move.room": { room: Name };

  // explore
  /** d20 against the explore table: 1–surpriseMax ambush, …battleMax battle, …nothingMax nothing, rest treasure. */
  "explore.roll": { roll: number; surpriseMax: number; battleMax: number; nothingMax: number };
  "explore.surprise.1": None;
  "explore.surprise.appears": { enemy: Name };
  "explore.surprise.group": { enemies: Name[] };
  "explore.battle.1": None;
  "explore.battle.2": None;
  "explore.battle.appears": { enemy: Name };
  "explore.battle.group": { enemies: Name[] };
  "explore.treasure.1": None;
  "explore.treasure.2": None;
  "explore.treasure.found": { gold: number; total: number } & DiceRoll;
  "explore.nothing.1": None;
  "explore.nothing.2": None;
  "explore.nothing.3": None;

  // skill checks
  "check.sneak.success": CheckRoll;
  "check.sneak.fail": CheckRoll;
  /** The hero notices an ambush, so nobody gets the free strike. */
  "check.spot.success": CheckRoll;
  "check.spot.fail": CheckRoll;

  // boss
  "boss.intro.1": None;
  "boss.intro.2": None;
  "boss.appears": { enemy: Name; level: number };
  /** It only gathers power this turn; its next attack is stronger. */
  "boss.charges": { enemy: Name };
  "boss.powerWord": { enemy: Name };
  "boss.raises": { enemy: Name; enemies: Name[] };
  /** A daze that doesn't work on it. */
  "boss.unshaken": { enemy: Name };
  "boss.loot": { weapon: Name };
  "boss.ending.1": None;
  "boss.ending.2": None;
  "boss.ending.3": { hero: string };
  "boss.title": None;
  "boss.after": None;

  // chests and inscriptions
  "chest.opened": CheckRoll;
  "chest.gold": { gold: number; total: number } & DiceRoll;
  "chest.potion": { item: Name };
  "chest.fail": { damage: number } & CheckRoll & DiceRoll;
  "inscription.read": CheckRoll;
  "inscription.mana": { mp: number } & DiceRoll;
  "inscription.xp": { xp: number };
  "inscription.fail": CheckRoll;
  "inscription.manaFull": None;

  // battle
  "battle.initiative": { hero: string; heroRoll: number; enemy: Names; enemyRoll: number };
  "battle.first": { name: Name };
  "battle.first.group": None;
  /** `dice`/`diceRoll`: weapon damage roll. A hit also carries the failed dodge attempt. */
  "battle.hit": { attacker: Name; target: Name; damage: number } & AttackRoll & DodgeRoll & DiceRoll;
  "battle.crit": { attacker: Name; target: Name; damage: number } & AttackRoll & DiceRoll;
  "battle.miss": { attacker: Name } & AttackRoll;
  "battle.dodge": { attacker: Name; target: Name } & AttackRoll & DodgeRoll;
  /** `hp`: actually healed (capped at max HP), `diceRoll`: what the potion rolled. */
  "battle.potion": { hero: string; item: Name; hp: number } & DiceRoll;
  "battle.noPotions": None;
  /** Spells always land, so there is no attack or dodge roll. One message per enemy hit. */
  "battle.spell.hit": { attacker: Name; target: Name; spell: Name; damage: number } & DiceRoll;
  /** Follows the hit of a spell that heals the caster with part of the damage. */
  "battle.spell.drain": { hero: string; hp: number };
  "battle.spell.heal": { hero: string; spell: Name; hp: number } & DiceRoll;
  "battle.spell.shield": { hero: string; defense: number };
  /** d20 at `needed` or more puts the enemy to sleep. */
  "battle.spell.sleep": { hero: string; target: Name; roll: number; needed: number };
  "battle.spell.resist": { target: Name; roll: number; needed: number };
  /** The enemy skips its turn. */
  "battle.asleep": { enemy: Name };
  "battle.wakes": { enemy: Name };
  "battle.regenerates": { enemy: Name; hp: number };
  /** Fire kept it from regenerating this turn. */
  "battle.burned": { enemy: Name };
  "battle.spell.learned": { spell: Name };
  /** Announces a skill whose strikes follow. */
  "battle.skill.use": { hero: string; skill: Name };
  "battle.skill.heal": { hero: string; skill: Name; hp: number } & DiceRoll;
  "battle.skill.hide": { hero: string };
  "battle.skill.mark": { hero: string; target: Name };
  "battle.skill.guard": { hero: string };
  "battle.skill.evade": { hero: string };
  /** An enemy's attack during Evasion: no roll. */
  "battle.skill.evaded": { hero: string; attacker: Name };
  /** d20 at `needed` or more makes the enemy lose its next turn. */
  "battle.skill.stun": { target: Name; roll: number; needed: number };
  "battle.skill.stunFail": { target: Name; roll: number; needed: number };
  "battle.stunned": { enemy: Name };
  /** Indomitable: a blow that should have been the last one. */
  "battle.skill.endure": { hero: string };
  "battle.skill.learned": { skill: Name };
  /** Damage a skill adds to a strike that landed. */
  "battle.skill.extra": { skill: Name; target: Name; damage: number } & DiceRoll;
  /** d20 escapes at `target` or more. */
  "battle.fleeFailed": { roll: number; target: number };
  "battle.flee.1": { roll: number; target: number };
  "battle.flee.2": None;
  /** Shown for each enemy as it falls. */
  "battle.victory": { enemy: Name };
  "battle.rewards": { xp: number; gold: number };
  "battle.levelUp": { level: number };
  "battle.defeat.1": { enemy: Name };
  "battle.defeat.group": None;
  /** `room`: where the hero wakes up (respawn point). */
  "battle.defeat.2": { room: Name };
  "battle.goldLost": { gold: number; total: number };

  // battle log only
  "log.started": { hero: string; enemy: Names; level: number };
  "log.fleeFailed": { hero: string; enemy: Names };
  "log.fled": { hero: string; enemy: Names };
  "log.victory": { hero: string; enemy: Names; xp: number; gold: number };
  "log.defeat": { hero: string; enemy: Names; gold: number };

  // camp & rest
  "camp.made": None;
  "camp.broken": { turns: number };
  "rest.start": { turn: number };
  /** `ambushMax`: the watch roll at or below which the camp is ambushed this turn. */
  "rest.watch": { roll: number; ambushMax: number; perfect: number };
  "rest.ambush.1": None;
  "rest.ambush.appears": { enemy: Name };
  "rest.ambush.group": { enemies: Name[] };
  "rest.heal": { hp: number } & DiceRoll;
  "rest.perfect": { hp: number };
  /** Casters only. */
  "rest.mana": { mp: number } & DiceRoll;
  "rest.manaFull": { mp: number };
  "rest.notNeeded": None;

  // inventory & shop
  "inventory.hpFull": None;
  "inventory.used": { item: Name; hp: number } & DiceRoll;
  "inventory.equipped": { weapon: Name; old: Name };
  "shop.bought": { item: Name; price: number };
  "shop.sold": { item: Name; price: number };
}

export type MessageKey = keyof MessageParams;

export type Message = {
  [K in MessageKey]: { key: K; params: MessageParams[K]; tone: Tone };
}[MessageKey];
