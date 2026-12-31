import { stats } from "./stats";
import { attacks } from "./attacks";
import { EFFECTS, type TableName } from "@terminal-void/engine";
import type { Obj } from "../data";
import type { Rule } from "../report";
import type { OptionalTable } from "./types";
import { classes } from "./classes";
import { conditions } from "./conditions";
import { damage } from "./damage";
import { items } from "./items";
import { levels } from "./levels";
import { map } from "./map";
import { moves } from "./moves";
import { names } from "./names";
import { npcs } from "./npcs";
import { numbers } from "./numbers";
import { quests } from "./quests";
import { references } from "./references";
import { tables } from "./tables";
import { unused } from "./unused";

export const GAME_RULES: readonly Rule<Obj>[] = [
  { topic: "tables", find: tables },
  { topic: "references", find: references },
  { topic: "items", find: items },
  { topic: "classes", find: classes },
  { topic: "damage types", find: damage },
  { topic: "attacks", find: attacks },
  { topic: "conditions", find: conditions },
  { topic: "stats", find: stats },
  { topic: "names", find: names },
  { topic: "NPCs", find: npcs },
  { topic: "quests", find: quests },
  { topic: "skills and spells", find: moves },
  { topic: "map", find: map },
  { topic: "level tables", find: levels },
  { topic: "numbers", find: numbers },
  { topic: "unused content", find: unused },
];

/** What a row of each table is, and whether it names itself with an `id`. */
export const TABLES: Readonly<Record<TableName | OptionalTable, { noun: string; row: "object" | "string" | "number"; hasId?: boolean; optional?: boolean }>> = {
  classes: { noun: "class", row: "object", hasId: true },
  races: { noun: "race", row: "object", hasId: true, optional: true },
  genders: { noun: "gender", row: "object", hasId: true, optional: true },
  stats: { noun: "stat", row: "object", optional: true },
  damageTypes: { noun: "damage type", row: "object", optional: true },
  enemyTypes: { noun: "enemy type", row: "object", optional: true },
  conditions: { noun: "condition", row: "object", hasId: true, optional: true },
  npcs: { noun: "NPC", row: "object", optional: true },
  quests: { noun: "quest", row: "object", optional: true },
  starterWeapons: { noun: "starter weapon", row: "string" },
  spells: { noun: "spell", row: "object", hasId: true },
  skills: { noun: "skill", row: "object", hasId: true },
  items: { noun: "item", row: "object", hasId: true },
  enemies: { noun: "enemy", row: "object" },
  titles: { noun: "title", row: "string" },
  shopItems: { noun: "shop price", row: "number" },
  sellValues: { noun: "sell value", row: "number" },
  areas: { noun: "area", row: "object" },
  scenarios: { noun: "scenario", row: "object" },
  rooms: { noun: "room", row: "object" },
  features: { noun: "room feature", row: "object" },
  checks: { noun: "check", row: "object" },
};

/** What an item can be. */
export const ITEM_TYPES = ["potion", "weapon", "throwable"];
/** The lists of damage types that make something weak, resistant, immune or absorbent. */
export const DEFENSES = ["weak", "resists", "immune", "absorbs"];
/** What a race can add. */
export const RACE_BONUSES = ["stats", "hpPerLevel", "mpPerLevel", "initiative", "armor", "attackBonus", "spellSaves"];
export const EFFECT_KINDS: readonly string[] = Object.keys(EFFECTS);
export const SKILL_COSTS = ["action", "bonus", "free", "passive", "reaction"];
/** The effects there were before the ones that did the same were joined, and how each is written now. */
export const OLD_KINDS: Readonly<Record<string, string | undefined>> = {
  extraDamage: `{ "do": "damage", "when": "hit", "dice": … }, and what was its "when" is its "if"`,
  missDamage: `{ "do": "damage", "when": "miss", "stat": … }`,
  spellBonus: `{ "do": "damage", "when": "hit", "spell": …, "stat": … }`,
  healOnKill: `{ "do": "heal", "when": "kill" } with "dice" (its "hp"), "perLevel" or "stat"`,
  gainCondition: `{ "do": "condition", "to": "self", "condition": … }`,
  shove: `{ "do": "condition", "condition": …, "save": [ … ], "dcStat": … }`,
  markEnemy: `{ "do": "mark" }`,
  conceal: `{ "do": "hide", "check": … }`,
  unarmored: `{ "do": "armor", "base": …, "stats": [ … ] }`,
  softenHit: `{ "do": "lessDamage", "takes": … }`,
  reduceHit: `{ "do": "lessDamage", "dice": … }`,
  aim: `{ "do": "roll", "gives": "advantage" }`,
  inspire: `{ "do": "roll", "dice": … }`,
  cutRoll: `{ "do": "roll", "when": "hurt", "dice": … }`,
  guardAfterHit: `{ "do": "roll", "when": "hurt", "gives": "disadvantage" }`,
  critFrom: `{ "do": "roll", "when": "always", "critFrom": … }`,
  minimumRoll: `{ "do": "roll", "when": "always", "atLeast": … }`,
  packTactics: `{ "do": "roll", "when": "always", "gives": "advantage", "if": "pack" }`,
  attacks: `{ "do": "moreAttacks", "when": "always", "perAction": … }`,
  secondTarget: `{ "do": "moreAttacks", "when": "hit" }`,
  extraActions: `{ "do": "moreActions", "count": … }`,
  quicken: `{ "do": "moreActions", "spell": "bonus" }`,
};
/** When damage on a hit comes: its "if". */
export const DAMAGE_CONDITIONS = ["marked", "advantage", "wounded"];
export const REWARDS = ["loot", "mana", "xp"];
export const EVENTS = ["surprise", "battle", "nothing", "treasure"];


