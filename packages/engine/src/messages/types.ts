import type { CheckRoll } from "../checks/types";
import type { Condition } from "../battle/types";
import type { Defended } from "../damage/defenses";

/** Content that the UI translates by id. */
export type RefKind = "enemy" | "spell" | "skill" | "item" | "class" | "race" | "gender" | "area" | "scenario" | "room" | "feature" | "npc" | "quest" | "fighter" | "damageType" | "enemyType" | "attack";

export interface Ref {
  ref: RefKind;
  id: string;
  /** Position among enemies of the same type in a group ("Goblin 2"). */
  number?: number;
  /** Of the hero whose class it is: in some languages its name changes ("Mago", "Maga"). */
  gender?: string;
  /** `fighter` only: its race, so it reads "Elf Wizard" (`id` is its class). */
  race?: string;
}

/** A name in a message: the player's own name (string) or translatable content (Ref). */
export type Name = string | Ref;

/**
 * How the target's defenses changed a hit, said on the hit itself: `damage` is then what it really took (0 if it absorbed it, and
 * `healed` is what it got back), and the dice still show what was rolled.
 */
export interface Defense {
  defense?: Defended;
  damageType?: Name;
  healed?: number;
}

/** One name, or several for a group of enemies. */
export type Names = Name | Name[];

type None = Record<string, never>;

/**
 * Every roll travels with the numbers that decide it (thresholds), so the UI can explain it —
 * or hide it, per category, in settings.
 */
/**
 * A d20 that may have advantage (1: the best of several counts) or disadvantage (-1: the worst). `other` is the one that didn't count (0
 * if only one was rolled), `others` all of them when they are more than one ("8, 3"), and `flat` what was added in games where it is a number.
 */
interface AdvantageRoll {
  roll: number;
  other: number;
  others?: string;
  flat?: number;
  advantage: number;
}
/**
 * Attack d20 (+ `bonus`) against the target's `ac`; `crit` or more is a critical hit. `bonus` already has `flat` in it.
 */
interface AttackRoll extends AdvantageRoll {
  bonus: number;
  ac: number;
  crit: number;
}
/** A save: d20 + `bonus` at `dc` or more resists. */
export interface SaveRoll {
  roll: number;
  bonus: number;
  dc: number;
  /** With advantage (a race's Magic Resistance): the d20s that didn't count, as in AdvantageRoll. */
  other?: number;
  others?: string;
  flat?: number;
  advantage?: number;
}
/** A dice expression ("1d8+1") and what it rolled. */
interface DiceRoll {
  dice: string;
  diceRoll: number;
}

/** MP given back by an item and what its dice rolled. */
interface ManaRestored {
  mp: number;
  mpDice: string;
  mpRoll: number;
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
  "error.unknownRace": { race: string };
  /** A race with subraces: the hero is of one of them. */
  "error.pickSubrace": { race: Name };
  /** A condition keeps the hero from attacking (Charmed), or from fleeing (Grappled). */
  "error.cantAttack": { condition: Condition };
  "error.cantFlee": { condition: Condition };
  "error.notPlayable": { race: Name };
  "error.unknownGender": { gender: string };
  "error.nameEmpty": None;
  "error.nameShort": { min: number };
  "error.nameLetters": None;
  "error.noSuchItem": None;
  "error.inCamp": None;
  "error.noCampHere": None;
  "error.inEncounter": None;
  "error.noSneak": None;
  "error.notCamping": None;
  "error.noSuchWeapon": None;
  "error.notForSale": None;
  "error.noShopHere": None;
  "error.sellEquipped": None;
  "error.notSellable": None;
  "error.notEnoughGold": { price: number };
  "error.noExit": None;
  "error.noFeature": None;
  "error.noNpc": None;
  "error.noOffer": None;
  "error.noSparHere": None;
  /** `hp`: what a failed try could cost. */
  "error.tooHurt": { hp: number };
  "error.noTarget": None;
  "error.unknownSpell": None;
  /** Reactions work by themselves on the enemies' turns. */
  "error.reaction": None;
  "error.noAction": None;
  "error.noBonus": None;
  "error.alreadyHas": { enemy: Name; condition: Condition };
  "error.conditionImmune": { enemy: Name };
  /** It can't move, or has no reaction left. */
  "error.cantRun": { enemy: Name };
  "error.unknownSkill": None;
  "error.skillSpent": { skill: Name };
  "error.skillPassive": { skill: Name };
  "error.alreadyHidden": None;
  "error.alreadyMarked": None;
  /** Aiming with no attack left to use it. */
  "error.nothingToAim": None;
  "error.noAttackLeft": None;
  /** A spell cast right after a hit, without one. */
  "error.noHit": None;
  /** A beast casts nothing. */
  "error.inForm": { form: Name };
  /** Healing that stops at a share of the max HP: `hp` is where. */
  "error.notHurtEnough": { hp: number };
  "error.alreadyInspired": None;
  "error.alreadyQuick": None;
  "error.notEnoughMana": { cost: number };
  /** A skill or spell that costs HP needs more than that left. */
  "error.notEnoughHp": { cost: number };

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
  "boss.appears": { enemy: Name };
  "boss.raises": { enemy: Name; skill: Name; enemies: Name[] };
  "boss.loot": { weapon: Name };
  "boss.ending.1": None;
  "boss.ending.2": None;
  "boss.ending.3": { hero: string };
  "boss.title": None;
  "boss.after": None;

  // what there is to try in rooms; the words of each feature are in the content texts
  "feature.success": { feature: Name } & CheckRoll;
  "feature.fail": { feature: Name } & CheckRoll;
  /** A failure that costs HP. */
  "feature.hurt": { feature: Name; damage: number } & CheckRoll & DiceRoll;
  "feature.gold": { feature: Name; gold: number; total: number } & DiceRoll;
  "feature.item": { feature: Name; item: Name };
  "feature.mana": { feature: Name; mp: number } & DiceRoll;
  "feature.xp": { feature: Name; xp: number };
  /** All it gives is MP, and it is already full. */
  "feature.manaFull": { feature: Name };

  // NPCs: `roll` picks one of their lines (the UI knows how many there are)
  "npc.talk": { npc: Name; roll: number };
  /** Said once every quest the NPC gives is done. */
  "npc.after": { npc: Name; roll: number };
  "quest.offer": { npc: Name; quest: Name };
  "quest.start": { quest: Name };
  "quest.declined": { quest: Name };
  /** `index`: of the objective just met. */
  "quest.objective": { quest: Name; index: number };
  /** With objectives left: the ones that can progress now (with `inOrder`, only the next one). */
  "quest.next": { quest: Name; indexes: readonly number[] };
  /** All met, to hand in: to whom, and the room they are in. */
  "quest.ready": { quest: Name; npc: Name; room: Name };
  "quest.done": { quest: Name };
  "quest.reminder": { npc: Name; quest: Name };
  /** The NPC was one of the quest's objectives. */
  "quest.talk": { npc: Name; quest: Name };

  // sparring: a fight against another hero, made up for it
  "spar.start": { enemy: Name };
  /** `xp`: what the win gave (0 at the last level). */
  "spar.won": { enemy: Names; xp: number };
  /** The hero keeps everything and stands up in the same room with 1 HP. */
  "spar.lost": { enemy: Names };

  // battle
  /** One per fighter, in the order of their turns. */
  "battle.initiative": AdvantageRoll & { name: Name; bonus: number };
  "battle.order": { names: Name[] };
  /** The enemies are done and the menu opens again. */
  "battle.turn": { hero: string };
  /** `dice`/`diceRoll`: weapon damage roll; `plus`: the attacker's fixed damage on top of it. */
  /** `weapon`: the named attack an enemy hits with (its Bite, its Scimitar). */
  "battle.hit": { attacker: Name; target: Name; damage: number; plus: number; weapon?: Name } & AttackRoll & DiceRoll & Defense;
  "battle.crit": { attacker: Name; target: Name; damage: number; plus: number; weapon?: Name } & AttackRoll & DiceRoll & Defense;
  "battle.miss": { attacker: Name; target: Name; weapon?: Name } & AttackRoll;
  /** `hp`: actually healed (capped at max HP), `diceRoll`: what the potion rolled. */
  "battle.potion": { hero: string; item: Name; hp: number } & DiceRoll;
  "battle.potion.mp": { hero: string; item: Name } & ManaRestored;
  /** A potion of both: `dice`/`diceRoll` are the HP's. */
  "battle.potion.both": { hero: string; item: Name; hp: number } & DiceRoll & ManaRestored;
  /** What a fallen enemy leaves. */
  "battle.drop": { enemy: Name; item: Name };
  "battle.noPotions": None;
  /** Spells that need no roll. One message per hit. */
  "battle.spell.hit": { attacker: Name; target: Name; spell: Name; damage: number } & DiceRoll & Defense;
  "battle.spell.strike": { attacker: Name; target: Name; spell: Name; damage: number } & AttackRoll & DiceRoll & Defense;
  "battle.spell.miss": { attacker: Name; target: Name; spell: Name } & AttackRoll;
  /** Announces a spell whose saves follow. */
  "battle.spell.cast": { hero: Name; spell: Name };
  "battle.spell.burst": { target: Name; damage: number } & SaveRoll & DiceRoll & Defense;
  /** The save works: half of the damage. */
  "battle.spell.half": { target: Name; damage: number } & SaveRoll & DiceRoll & Defense;
  /** Follows the hit of a spell that heals the caster with part of the damage. */
  "battle.spell.drain": { hero: Name; hp: number };
  /** A spell that heals its caster instead of doing damage. */
  "battle.spell.heal": { hero: string; spell: Name; hp: number } & DiceRoll;
  /** A shield spell, by itself: `ac` is what it adds. */
  "battle.spell.shield": { hero: string; spell: Name; ac: number; cost: number };
  /** The shield of `target` stops a spell: it does nothing to them. */
  "battle.spell.stopped": { attacker: Name; target: string; spell: Name; shield: Name };
  /** A reaction spell answers an enemy that hurt the hero; its hit or the enemy's save follows. */
  "battle.spell.answer": { hero: string; spell: Name; cost: number };
  /** The save works, and the spell does nothing on one. */
  "battle.spell.saved": { target: Name } & SaveRoll;
  /** Somebody runs from who used a skill or a spell, after failing a save if there was one; a strike of who they leave behind may follow. */
  "battle.runAway": { target: Name; from: Name } & Partial<SaveRoll>;
  "battle.runAway.saved": { target: Name } & SaveRoll;
  "battle.runAway.strike": { attacker: Name; target: Name };
  /** A spell marks an enemy (Hex). */
  "battle.spell.mark": { hero: string; target: Name; spell: Name };
  /** A spell that stays hurts again; the save follows. */
  "battle.spell.lingers": { spell: Name };
  /** Hurt, the hero keeps a spell up, or loses it (no roll: they lost a turn, or cast another). */
  "battle.concentration.stays": { hero: string; spell: Name } & SaveRoll;
  "battle.concentration.end": { hero: string; spell: Name } & Partial<SaveRoll>;
  "battle.spell.condition": { hero: Name; target: Name; condition: Condition } & SaveRoll;
  "battle.spell.resist": { target: Name; condition: Condition } & SaveRoll;
  /** The enemy skips its turn. */
  /** A condition stays (it failed its save) or not; `bonus` is its save, `dc` what it had to reach. */
  "battle.condition.gain": { target: Name; condition: Condition } & SaveRoll;
  /** Someone gave it to themselves (Rage). */
  "battle.condition.start": { target: Name; condition: Condition };
  "battle.condition.resist": { target: Name; condition: Condition } & SaveRoll;
  /** It ends: at the start of its turn (a prone one stands up), by its save (`roll`, `bonus`, `dc`), when hurt, or its turns ran out. */
  "battle.condition.end": { target: Name; condition: Condition } & Partial<SaveRoll>;
  /** It fails the save at the start of its turn. */
  "battle.condition.stays": { target: Name; condition: Condition } & SaveRoll;
  /** A condition that hurts (Burning) at the start of its creature's turn. */
  "battle.condition.hurts": { target: Name; condition: Condition; damage: number } & DiceRoll;
  /** `enemy`: an enemy, or the hero whose race regenerates (`regeneratesHp`). */
  "battle.regenerates": { enemy: Name; hp: number };
  /** MP an enemy, or the hero, got back at the start of its turn (`regeneratesMp`). */
  "battle.regeneratesMp": { enemy: Name; mp: number };
  /** A damage type in its `stoppedBy` kept it from regenerating this turn. */
  "battle.burned": { enemy: Name };
  /** After a hit with a damage type, what the enemy really took: more, less, none, or HP back. */
  "battle.weak": { enemy: Name; damageType: Name; damage: number };
  "battle.resists": { enemy: Name; damageType: Name; damage: number };
  "battle.immune": { enemy: Name; damageType: Name; damage: number };
  "battle.absorbs": { enemy: Name; damageType: Name; damage: number };
  "battle.spell.learned": { spell: Name };
  /** A hero or an enemy pays a skill or a spell with its HP. */
  "battle.paysHp": { hero: Name; hp: number };
  "battle.throw": { hero: Name; item: Name; target: Name; damage: number } & DiceRoll & Defense;
  "battle.skill.heal": { hero: Name; skill: Name; hp: number } & DiceRoll;
  "battle.skill.surge": { hero: Name };
  /** A skill gives `count` more attacks this turn. */
  "battle.skill.attacks": { hero: string; skill: Name; count: number };
  "battle.skill.hide": { hero: Name } & CheckRoll;
  "battle.skill.hideFail": { hero: Name } & CheckRoll;
  /** The hero finds a hidden enemy. */
  "battle.foundEnemy": { enemy: Name } & CheckRoll;
  /** An enemy (`hero`) finds the hidden hero. */
  "battle.found": { hero: Name } & CheckRoll;
  "battle.skill.aim": { hero: string };
  /** A die for a d20 that fails, and the moment it is rolled: `more` is added to the roll that follows. */
  "battle.skill.inspire": { hero: string; skill: Name; dice: string };
  "battle.skill.inspired": { hero: string; skill: Name; more: number };
  /** The hero becomes a beast, or themselves again. */
  "battle.skill.shape": { hero: string; form: Name };
  "battle.skill.unshape": { hero: string };
  "battle.skill.quicken": { hero: string; skill: Name };
  "battle.skill.tempHp": { hero: string; skill: Name; hp: number };
  /** A skill that hurts enemies: their saves follow. */
  "battle.skill.harm": { hero: Name; skill: Name; target: Names };
  "battle.skill.mark": { hero: string; target: Name };
  /** A reaction skill, by itself: the hero takes only this `share` of the hit that follows. */
  "battle.skill.dodge": { hero: string; attacker: Name; share: number };
  /** A reaction skill, by itself: the hero takes `less` off an attack roll that hit; the miss or the hit follows. `left`: its uses left, if it has a limit. */
  "battle.skill.cut": { hero: string; skill: Name; attacker: Name; less: number; left?: number };
  /** A reaction skill, by itself: `less` off the damage of the hit that follows. */
  "battle.skill.deflect": { hero: string; skill: Name; attacker: Name; less: number };
  /** Nothing was left of that hit, and it goes back: the save of its attacker follows. `left`: the uses left of the skill that paid for it (`spent`). */
  "battle.skill.sendBack": { hero: string; skill: Name; target: Name; left?: number; spent?: Name };
  "battle.reactions.on": None;
  "battle.reactions.off": None;
  "battle.skill.learned": { skill: Name };
  /** A skill that makes one more attack, at another enemy (Horde Breaker). */
  "battle.skill.second": { skill: Name; hero: string; target: Name };
  /** Damage a skill adds to a strike that landed. */
  "battle.skill.extra": { skill: Name; target: Name; damage: number } & DiceRoll & Defense;
  /** Damage a skill does with a strike that missed (Graze). */
  "battle.skill.graze": { skill: Name; hero: string; target: Name; damage: number } & Defense;
  /** HP a skill gives the hero because an enemy fell (Dark One's Blessing). */
  "battle.skill.feed": { hero: string; skill: Name; hp: number };
  /** More damage of another type, on top of a hit (a weapon's, a spell's, an attack's `extraDamage`). */
  "battle.extra": { target: Name; damage: number; damageType: Name } & DiceRoll & Defense;
  /** d20 escapes at `target` or more. */
  "battle.fleeFailed": { roll: number; target: number };
  "battle.flee.1": { roll: number; target: number };
  "battle.flee.2": None;
  /** Shown for each enemy as it falls. */
  "battle.victory": { enemy: Name };
  "battle.rewards": { xp: number; gold: number };
  "battle.levelUp": { level: number; hp: number; mp: number };
  "battle.defeat.1": { enemy: Name };
  "battle.defeat.group": None;
  /** `room`: where the hero wakes up (respawn point). */
  "battle.defeat.2": { room: Name };
  "battle.goldLost": { gold: number; total: number };

  // battle log only
  "log.started": { hero: string; enemy: Names };
  "log.fleeFailed": { hero: string; enemy: Names };
  "log.fled": { hero: string; enemy: Names };
  "log.victory": { hero: string; enemy: Names; xp: number; gold: number };
  "log.defeat": { hero: string; enemy: Names; gold: number };
  "log.sparWon": { hero: string; enemy: Names; xp: number };
  "log.sparLost": { hero: string; enemy: Names };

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
  /** A throwable is used in battle, at an enemy. */
  "inventory.onlyInBattle": None;
  "inventory.mpFull": None;
  "inventory.hpMpFull": None;
  "inventory.used": { item: Name; hp: number } & DiceRoll;
  "inventory.used.mp": { item: Name } & ManaRestored;
  "inventory.used.both": { item: Name; hp: number } & DiceRoll & ManaRestored;
  "inventory.equipped": { weapon: Name; old: Name };
  "shop.bought": { item: Name; price: number };
  "shop.sold": { item: Name; price: number };
}

export type Tone = "info" | "story" | "good" | "bad" | "warn" | "error";

export type MessageKey = keyof MessageParams;

export type Message = {
  [K in MessageKey]: { key: K; params: MessageParams[K]; tone: Tone };
}[MessageKey];
