// The rules of skills, spells and effects: every field, what it takes and what it does. The checker, the JSON schema and the guide all
// read them from here (and `EFFECTS` of the engine says who each effect can be for), so a new field is described only here.

import type { FieldRule, FormRules, MoveRules, MoveTable } from "./types";

export const MOVE_TABLES: readonly MoveTable[] = ["skills", "spells"];

const dice: FieldRule = { type: "dice", about: "The dice it rolls" };
const byLevel: FieldRule = { type: "diceByLevel", about: "Other dice from a level on, in place of `dice`", needs: ["dice"] };
const perLevel: FieldRule = { type: "whole", about: "This much more for each level of its user" };
const stat: FieldRule = { type: "stat", about: "Adds the modifier of this stat" };
const damageType: FieldRule = { type: "damageType", about: "Its damage type. Without it, nothing is weak to it or resists it" };
const hitType: FieldRule = { type: "damageType", about: "Its damage type; the one of the hit without it" };
const spells: FieldRule = { type: "flag", about: "It counts for spells that roll to attack too, not only weapons" };
const maxTargets: FieldRule = { type: "count", about: "This many at most", to: ["enemies"] };
const becomes: FieldRule = { type: "condition", about: "The condition is the first of two: at the start of its next turn its creature saves again, and it is free or has this one instead, with no more saves (Sleep: incapacitated, then asleep). Being hurt ends the first one if it ends this one, and who never gets this one gets none", needs: ["save"] };
const dcStat: FieldRule = { type: "stat", about: "The save is against 8 + the modifier of this stat + proficiency. Without it, against the save DC of its user's spells", needs: ["save"] };

const harm = {
  dice, byLevel, perLevel, stat, damageType,
  roll: { type: { oneOf: ["attack"] }, about: "It rolls a d20 against their armor. Without `roll` or `save` it always lands", not: ["save"], to: ["enemy", "enemies"] },
  save: { type: "save", about: "They save for half of the damage" },
  dcStat,
  onSave: { type: { oneOf: ["none"] }, about: "A save leaves nothing of it, not half", needs: ["save"] },
  hits: { type: "count", about: "It hits this many times; with one enemy to pick, the player picks one for each hit", not: ["save"] },
  maxTargets,
  extraDamage: { type: "extraDamage", about: "More damage of other types with each hit. `against`: only on these types of enemy" },
} as const satisfies Record<string, FieldRule>;

export const FORMS: FormRules = {
  "damage.use": {
    about: "Hurts. How much: `dice`, `perLevel`, `stat`, or several of them.",
    example: { do: "damage", dice: "8d6", to: "enemies", damageType: "fire", save: "dex" },
    any: ["dice", "perLevel", "stat"],
    fields: harm,
  },
  "damage.turnEnd": {
    about: "Hurts each enemy at the end of its own turn, not all of them each time, while the hero keeps the spell up. The spell needs `concentration`.",
    example: { do: "damage", when: "turnEnd", to: "enemies", dice: "3d8", damageType: "radiant", save: "wis" },
    any: ["dice", "perLevel", "stat"],
    fields: harm,
  },
  "damage.hit": {
    about: "More damage on each weapon hit.",
    example: { do: "damage", when: "hit", if: "advantage", dice: "1d6", oncePerTurn: true, moreDieEvery: 2 },
    any: ["dice", "perLevel", "stat"],
    fields: {
      dice, byLevel, perLevel, stat, spells,
      damageType: hitType,
      if: { type: { oneOf: ["marked", "advantage", "wounded"] }, about: "Only on the marked enemy, when the attack has advantage, or on one already wounded" },
      while: { type: "condition", about: "Only while its user has this condition" },
      oncePerTurn: { type: "flag", about: "Once per turn. All the effects that say so share it" },
      moreDieEvery: { type: "count", about: "One more die every this many levels (`2`: at levels 3, 5, 7…)" },
      spell: { type: "spell", about: "Only as a part of each hit of this spell: `perLevel` and `stat`, no dice", not: ["dice", "byLevel", "damageType", "if", "while", "oncePerTurn", "moreDieEvery", "spells"] },
    },
  },
  "damage.miss": {
    about: "A weapon attack that misses still does this, of the weapon's type.",
    example: { do: "damage", when: "miss", stat: "str" },
    any: ["dice", "perLevel", "stat"],
    fields: { dice, byLevel, perLevel, stat },
  },
  "heal.use": {
    about: "HP back. How much: `dice`, `perLevel`, `stat`, or several of them; or `points`, a pool.",
    example: { do: "heal", dice: "1d10", perLevel: 1 },
    any: ["dice", "perLevel", "stat", "points"],
    fields: {
      dice, perLevel, stat,
      upTo: { type: "share", about: "Never above this share of the max HP" },
      points: { type: { oneOf: [true] }, about: "The `uses` of the skill are HP: it gives back what is missing while some are left. An enemy takes the whole pool at once", not: ["dice", "perLevel", "stat"] },
      temporary: { type: "flag", about: "As temporary HP: they go before the hero's own and end with the battle" },
    },
  },
  "heal.hit": {
    about: "A part of what the `damage` of the same skill or spell does to an enemy, back to its user.",
    example: { do: "heal", when: "hit", share: 0.5 },
    needed: ["share"],
    fields: { share: { type: "share", about: "The part of the damage" } },
  },
  "heal.kill": {
    about: "HP back each time an enemy falls.",
    example: { do: "heal", when: "kill", stat: "cha", perLevel: 1, temporary: true },
    any: ["dice", "perLevel", "stat"],
    fields: {
      dice, perLevel, stat,
      upTo: { type: "share", about: "Never above this share of the max HP" },
      temporary: { type: "flag", about: "As temporary HP" },
      points: null,
    },
  },
  "condition.use": {
    about: 'Leaves a condition: on enemies, or with `to: "self"` on its user (with no save).',
    example: { do: "condition", condition: "prone", save: ["str", "dex"], dcStat: "str" },
    needed: ["condition"],
    fields: {
      condition: { type: "condition", about: "Which one" },
      save: { type: "saves", about: "They don't get it if they save, and the same save ends it. With a list, the best one they have. Without it, they always get it", to: ["enemy", "enemies", "all"] },
      becomes, dcStat, maxTargets,
    },
  },
  "condition.hit": {
    about: "Leaves a condition on whoever the `damage` of the same skill or spell lands on. One that saved from the damage doesn't get it.",
    example: { do: "condition", when: "hit", condition: "prone" },
    needed: ["condition"],
    fields: {
      condition: { type: "condition", about: "Which one" },
      save: { type: "saves", about: "A save of its own, besides the one of the damage. With a list, the best one they have" },
      becomes,
      dcStat,
      maxTargets: null,
    },
  },
  "runAway.use": {
    about: "Makes an enemy run from its user for a moment. It takes its reaction, and its user strikes at it as it goes: one attack with a melee weapon, by itself, if their own reaction is free. One that can't move or react (asleep, grappled) stays.",
    example: { do: "runAway", save: "wis" },
    fields: {
      save: { type: "saves", about: "It stays if it saves. With a list, the best one it has. Without it, it always runs" },
      dcStat, maxTargets,
    },
  },
  "runAway.hit": {
    about: "The same, for whoever the `damage` of the same skill or spell lands on. One that saved from the damage stays.",
    example: { do: "runAway", when: "hit" },
    fields: {
      save: { type: "saves", about: "A save of its own, besides the one of the damage. With a list, the best one it has" },
      dcStat,
      maxTargets: null,
    },
  },
  "mark.use": {
    about: "Marks an enemy: each weapon hit of the hero on it does more. In a spell it needs `concentration` and `dice`, and lasts while the hero keeps it up; in a skill, until the enemy falls.",
    example: { do: "mark", dice: "1d6" },
    fields: { dice: { type: "dice", about: 'What each hit does more. Without it, the mark is only for `damage` with `if: "marked"`' }, damageType: hitType, spells },
  },
  "hide.use": {
    about: "A check to hide: advantage on the next attack, and disadvantage for the ones who attack its user, until they find them: before it attacks, each one rolls its `spot` check against that roll.",
    example: { do: "hide", check: "sneak", target: 15 },
    needed: ["check"],
    fields: { check: { type: "check", about: "The check it rolls" }, target: { type: "count", about: "A fixed difficulty, in place of the check's" } },
  },
  "armor.always": {
    about: "Armor of the hero's own.",
    example: { do: "armor", base: 10, stats: ["dex", "wis"] },
    any: ["base", "ac"],
    fields: {
      base: { type: "count", about: "This, plus the modifiers of `stats`, is their armor when it is better than the one of their class" },
      stats: { type: "stats", about: "The stats whose modifiers go on top of `base`", needs: ["base"] },
      ac: { type: "count", about: "This much more, on top of any armor" },
    },
  },
  "armor.hurt": {
    about: "Raised by itself when it turns a hit into a miss, of a weapon or of a spell with `roll`, until the hero's next turn. The spell needs `reaction`.",
    example: { do: "armor", when: "hurt", ac: 5 },
    needed: ["ac"],
    fields: {
      ac: { type: "count", about: "This much more armor" },
      stops: { type: "spells", about: "Spells that do nothing to the hero while it is up, even the ones that always land; it is raised against them too" },
    },
  },
  "lessDamage.hurt": {
    about: 'The hero takes less of a hit: a share of it (`takes`), or some points less (`dice`, `perLevel`, `stat`). The skill needs `cost: "reaction"`.',
    example: { do: "lessDamage", takes: 0.5 },
    any: ["takes", "dice", "perLevel", "stat"],
    fields: {
      takes: { type: "share", about: "The share of the hit they take", not: ["dice", "perLevel", "stat"] },
      dice, byLevel, perLevel, stat,
      types: { type: "damageTypes", about: "Only of these damage types or groups" },
      sendsBack: { type: "sendsBack", about: "When nothing of the hit is left, its attacker saves or takes `dice` plus the modifier of `stat`, of the type of the hit. `spends`: the skill that pays for it with one use" },
    },
  },
  "roll.use": {
    about: "Helps the hero's next roll: `gives` on the next attack of this turn, or `dice`, kept for the next attack or save that fails by little enough.",
    example: { do: "roll", dice: "1d6", byLevel: { "5": "1d8" } },
    one: ["gives", "dice"],
    fields: { gives: { type: { oneOf: ["advantage"] }, about: "Advantage on the next attack" }, dice: { type: "dice", about: "The die they keep" }, byLevel },
  },
  "roll.always": {
    about: "Better rolls all the time: one of the three.",
    example: { do: "roll", when: "always", critFrom: 19 },
    one: ["critFrom", "atLeast", "gives"],
    fields: {
      critFrom: { type: "d20", about: "Attacks are critical hits from this d20 on" },
      atLeast: { type: "d20", about: "A lower d20 counts as this, in the checks the hero's class is best at. Not for enemies" },
      gives: { type: { oneOf: ["advantage"] }, about: "Advantage on its attacks. Only for enemies", needs: ["if"] },
      if: { type: { oneOf: ["pack"] }, about: "Only while another enemy of the battle stands and can act", needs: ["gives"] },
    },
  },
  "roll.hurt": {
    about: 'Against an enemy that hits the hero: `dice` that come off its attack roll, when that could make it miss (the skill needs `cost: "reaction"`), or `gives` on the rest of its attacks that turn.',
    example: { do: "roll", when: "hurt", dice: "1d6" },
    one: ["dice", "gives"],
    fields: { dice, byLevel, gives: { type: { oneOf: ["disadvantage"] }, about: "Disadvantage on the rest of its attacks" } },
  },
  "moreAttacks.use": {
    about: "More attacks this turn: with the weapon, or with `damage`, unarmed strikes.",
    example: { do: "moreAttacks", count: 1, damage: "1d6", byLevel: { "5": "1d8" } },
    needed: ["count"],
    fields: {
      count: { type: "count", about: "How many" },
      damage: { type: "dice", about: "The dice of each unarmed strike" },
      byLevel: { type: "diceByLevel", about: "Other dice from a level on, in place of `damage`", needs: ["damage"] },
      damageType: { type: "damageType", about: "The damage type of the unarmed strikes", needs: ["damage"] },
    },
  },
  "moreAttacks.always": {
    about: "Attacks in each attack action.",
    example: { do: "moreAttacks", when: "always", perAction: 2 },
    needed: ["perAction"],
    fields: { perAction: { type: "count", about: "How many in all" } },
  },
  "moreAttacks.hit": {
    about: "Once per turn, after a weapon attack, one more at another enemy standing.",
    example: { do: "moreAttacks", when: "hit" },
    fields: {},
  },
  "moreActions.use": {
    about: "More of the turn: `count` actions, or a spell that takes the bonus action.",
    example: { do: "moreActions", count: 1 },
    one: ["count", "spell"],
    fields: {
      count: { type: "count", about: "How many more actions this turn" },
      spell: { type: { oneOf: ["bonus"] }, about: "The next spell this turn takes the bonus action, not the action. Not for enemies" },
    },
  },
  "shapeshift.use": {
    about: "The hero takes the armor and the attack of an enemy, and casts nothing. Used again, they leave the form for free.",
    example: { do: "shapeshift", forms: { "2": "wolf", "5": "bear" }, perLevel: 3 },
    needed: ["forms"],
    fields: { forms: { type: "forms", about: "The enemy, by the level it comes at" }, perLevel: { type: "whole", about: "Temporary HP for each level" } },
  },
  "summon.use": {
    about: "These enemies join the battle and act from the next round.",
    example: { do: "summon", enemies: ["rat", "rat"] },
    needed: ["enemies"],
    enemiesOnly: true,
    fields: { enemies: { type: "enemies", about: "Who comes, one id for each" } },
  },
};

const classes: FieldRule = { type: "learners", about: "The classes that learn it, each with its level. Without it, only the enemies that list it know it" };
const hp: FieldRule = { type: "count", about: "HP its user pays. It can't be used with that much or less" };
const effects: FieldRule = { type: "effects", about: "What it does, in order" };

export const MOVE_FIELDS: MoveRules = {
  skills: {
    needed: ["cost", "effects"],
    fields: {
      classes,
      cost: { type: { oneOf: ["action", "bonus", "free", "passive", "reaction"] }, about: "What it takes. `passive` and `reaction` work by themselves, and need an effect with a `when` other than `use`" },
      uses: { type: "uses", about: "Times per battle: a number, or `perLevel` for each level plus the modifier of `stat`. No limit without it" },
      sharesUses: { type: "skill", about: "It spends the uses of this other skill, not its own", not: ["uses"] },
      spends: { type: "count", about: "How many uses it takes each time; 1 without it" },
      below: { type: "share", about: "Only at this share of its user's HP or less" },
      hp, effects,
    },
  },
  spells: {
    needed: ["cost", "effects"],
    fields: {
      classes,
      cost: { type: "whole", about: "MP. `0` is free" },
      hp,
      cantrip: { type: { oneOf: [true, "hits"] }, about: 'It grows with the level: `true`, one more die; `"hits"`, one more hit' },
      bonusAction: { type: "flag", about: "It takes the bonus action, not the action", not: ["reaction"] },
      reaction: { type: "flag", about: 'Cast by itself: with `armor`, when that turns a hit into a miss; with an effect for an enemy, at the one that has just hurt the hero' },
      concentration: { type: "flag", about: "The hero keeps it up, one at a time, until they cast another, lose a turn, or are hurt and fail a save. What it left goes with it" },
      repeats: { type: "flag", about: "While it is up, casting it again costs no MP", needs: ["concentration"] },
      afterHit: { type: { oneOf: ["melee", "any"] }, about: "Cast right after a weapon hit of this turn, at the enemy it hit; twice the dice after a critical. `melee`: not after a ranged one", not: ["reaction"] },
      effects,
    },
  },
};
