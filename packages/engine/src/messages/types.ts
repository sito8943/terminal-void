import type { Tone } from "../types";

/** Content that the UI translates by id. */
export type RefKind = "enemy" | "weapon" | "item" | "class";

export interface Ref {
  ref: RefKind;
  id: string;
}

/** A name in a message: the player's own name (string) or translatable content (Ref). */
export type Name = string | Ref;

type None = Record<string, never>;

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
  "error.notCamping": None;
  "error.notForSale": None;
  "error.notEnoughGold": { price: number };

  // explore
  "explore.roll": { roll: number };
  "explore.surprise.1": None;
  "explore.surprise.appears": { enemy: Name };
  "explore.battle.1": None;
  "explore.battle.2": None;
  "explore.battle.appears": { enemy: Name };
  "explore.treasure.1": None;
  "explore.treasure.2": None;
  "explore.treasure.found": { gold: number; total: number };
  "explore.nothing.1": None;
  "explore.nothing.2": None;
  "explore.nothing.3": None;

  // battle
  "battle.initiative": { hero: string; heroRoll: number; enemy: Name; enemyRoll: number };
  "battle.first": { name: Name };
  /** `dice`: weapon notation ("1d8+1"), `diceRoll`: what it rolled. */
  "battle.hit": { attacker: Name; target: Name; damage: number; roll: number; dice: string; diceRoll: number };
  "battle.crit": { attacker: Name; target: Name; damage: number; roll: number; dice: string; diceRoll: number };
  "battle.miss": { attacker: Name; roll: number };
  "battle.dodge": { attacker: Name; target: Name; roll: number };
  /** `hp`: actually healed (capped at max HP), `diceRoll`: what the potion rolled. */
  "battle.potion": { hero: string; item: Name; hp: number; dice: string; diceRoll: number };
  "battle.noPotions": None;
  "battle.fleeFailed": { roll: number };
  "battle.flee.1": { roll: number };
  "battle.flee.2": None;
  "battle.victory": { enemy: Name };
  "battle.rewards": { xp: number; gold: number };
  "battle.levelUp": { level: number };
  "battle.defeat.1": { enemy: Name };
  "battle.defeat.2": None;

  // battle log only
  "log.started": { hero: string; enemy: Name; level: number };
  "log.fleeFailed": { hero: string; enemy: Name };
  "log.fled": { hero: string; enemy: Name };
  "log.victory": { hero: string; enemy: Name; xp: number; gold: number };
  "log.defeat": { hero: string; enemy: Name };

  // camp & rest
  "camp.made": None;
  "camp.broken": { turns: number };
  "rest.start": { turn: number };
  /** `ambushMax`: the watch roll at or below which the camp is ambushed this turn. */
  "rest.watch": { roll: number; ambushMax: number };
  "rest.ambush.1": None;
  "rest.ambush.appears": { enemy: Name };
  "rest.heal": { hp: number; dice: string; diceRoll: number };
  "rest.perfect": { hp: number };
  "rest.notNeeded": None;

  // inventory & shop
  "inventory.hpFull": None;
  "inventory.used": { item: Name; hp: number; dice: string; diceRoll: number };
  "shop.bought": { item: Name; price: number };
}

export type MessageKey = keyof MessageParams;

export type Message = {
  [K in MessageKey]: { key: K; params: MessageParams[K]; tone: Tone };
}[MessageKey];
