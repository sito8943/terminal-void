import { stats } from "./stats";
import { attacks } from "./attacks";
import type { TableName } from "@terminal-void/engine";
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
export const SKILL_BLOCKS = ["summon", "heal", "extraActions", "moreAttacks", "markEnemy", "conceal", "aim", "damage", "gainCondition", "critFrom", "attacks", "extraDamage", "missDamage", "healOnKill", "inspire", "shapeshift", "quicken", "spellBonus", "unarmored", "reduceHit", "guardAfterHit", "secondTarget", "minimumRoll", "softenHit", "cutRoll", "shove", "packTactics"];
export const SKILL_COSTS = ["action", "bonus", "free", "passive", "reaction"];
/** The blocks an enemy can use for now; `extraDamage` only with `when: "wounded"`. The rest are for heroes until the engine learns them. */
export const ENEMY_BLOCKS = ["summon", "heal", "extraActions", "attacks", "critFrom", "extraDamage", "packTactics", "conceal", "gainCondition"];
export const REWARDS = ["loot", "mana", "xp"];
/** What a spell rolls besides a save. */
export const SPELL_ROLLS = ["attack", "none"];
export const EVENTS = ["surprise", "battle", "nothing", "treasure"];


